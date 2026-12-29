import type { Server } from "socket.io";
import { prisma } from "./db.js";
import { verifyAuthToken } from "./auth/tokens.js";
import { canReadDirectMessages, canReadLounge } from "./engine/connections.js";
import { isBlockedEitherWay } from "./privacy/blocks.js";
import { saveConnectionMessage, saveLoungeMessage } from "./chat/messages.js";
import { notifyMany } from "./notify.js";
import { allowSocketMessage } from "./security/socketLimit.js";

async function userIdFromToken(token: string | undefined) {
  if (!token) return null;
  if ((process.env.AUTH_MODE ?? "clerk") === "clerk") {
    const { verifyClerkSession } = await import("./auth/clerk.js");
    const identity = await verifyClerkSession(token);
    const user = await prisma.user.findUnique({ where: { firebaseUid: identity.clerkUserId } });
    return user && !user.suspendedAt ? user.id : null;
  }
  if (process.env.AUTH_MODE === "firebase") {
    const { getFirebaseAuth } = await import("./auth/firebase.js");
    const decoded = await getFirebaseAuth().verifyIdToken(token);
    const user = await prisma.user.findUnique({ where: { firebaseUid: decoded.uid } });
    return user && !user.suspendedAt ? user.id : null;
  }
  const payload = verifyAuthToken(token);
  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  return user && !user.suspendedAt ? user.id : null;
}

async function loungeAccess(loungeId: string, userId: string) {
  const member = await prisma.loungeMember.findUnique({
    where: { loungeId_userId: { loungeId, userId } },
  });
  return canReadLounge(Boolean(member));
}

async function connectionAccess(connectionId: string, userId: string) {
  const connection = await prisma.connection.findUnique({ where: { id: connectionId } });
  if (!connection) {
    return { ok: false as const, message: "Connection not found.", connection: null };
  }
  const decision = canReadDirectMessages({
    status: connection.status,
    requesterAccepted: connection.requesterAccepted,
    recipientAccepted: connection.recipientAccepted,
    blocked: await isBlockedEitherWay(connection.requesterId, connection.recipientId),
    isParticipant: connection.requesterId === userId || connection.recipientId === userId,
  });
  if (!decision.ok) return { ok: false as const, message: decision.message, connection };
  return { ok: true as const, message: "", connection };
}

export function attachSockets(io: Server) {
  io.use(async (socket, next) => {
    try {
      const token =
        (typeof socket.handshake.auth?.token === "string" && socket.handshake.auth.token) ||
        (typeof socket.handshake.headers.authorization === "string"
          ? socket.handshake.headers.authorization.replace(/^Bearer /, "")
          : undefined);
      const userId = await userIdFromToken(token);
      if (!userId) {
        next(new Error("Sign in required."));
        return;
      }
      socket.data.userId = userId;
      next();
    } catch {
      next(new Error("Invalid or expired session."));
    }
  });

  io.on("connection", async (socket) => {
    const userId = socket.data.userId as string;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const handle = user?.displayHandle ?? "member";
    socket.data.handle = handle;

    const memberships = await prisma.loungeMember.findMany({ where: { userId } });
    for (const membership of memberships) {
      socket.join(`lounge:${membership.loungeId}`);
    }

    const connections = await prisma.connection.findMany({
      where: {
        status: "ACCEPTED",
        requesterAccepted: true,
        recipientAccepted: true,
        OR: [{ requesterId: userId }, { recipientId: userId }],
      },
    });
    for (const connection of connections) {
      if (!(await isBlockedEitherWay(connection.requesterId, connection.recipientId))) {
        socket.join(`connection:${connection.id}`);
      }
    }

    socket.emit("ready", { ok: true });

    socket.on("typing", async (payload: { loungeId?: string; connectionId?: string }) => {
      if (payload.loungeId) {
        const access = await loungeAccess(payload.loungeId, userId);
        if (!access.ok) return;
        socket.to(`lounge:${payload.loungeId}`).emit("typing", { handle, loungeId: payload.loungeId });
      }
      if (payload.connectionId) {
        const access = await connectionAccess(payload.connectionId, userId);
        if (!access.ok) return;
        socket.to(`connection:${payload.connectionId}`).emit("typing", {
          handle,
          connectionId: payload.connectionId,
        });
      }
    });

    socket.on("message:send", async (payload: { loungeId?: string; connectionId?: string; body?: string }) => {
      try {
        if (!allowSocketMessage(userId)) {
          socket.emit("error:message", { error: "Too many messages. Please wait a moment and try again." });
          return;
        }
        if (payload.loungeId && payload.body) {
          const access = await loungeAccess(payload.loungeId, userId);
          if (!access.ok) {
            socket.emit("error:message", { error: access.message });
            return;
          }
          const saved = await saveLoungeMessage(payload.loungeId, userId, payload.body);
          if (!saved.ok) {
            socket.emit("error:message", { error: saved.message });
            return;
          }
          io.to(`lounge:${payload.loungeId}`).emit("message:new", saved.message);
          if (saved.warning) socket.emit("message:masked", { reason: saved.warning });
          const others = await prisma.loungeMember.findMany({
            where: { loungeId: payload.loungeId, userId: { not: userId } },
          });
          await notifyMany(
            others.map((item) => item.userId),
            "lounge_message",
            "New message in your group lounge.",
          );
          return;
        }

        if (payload.connectionId && payload.body) {
          const access = await connectionAccess(payload.connectionId, userId);
          if (!access.ok || !access.connection) {
            socket.emit("error:message", { error: access.message });
            return;
          }
          socket.join(`connection:${access.connection.id}`);
          const saved = await saveConnectionMessage(access.connection.id, userId, payload.body);
          if (!saved.ok) {
            socket.emit("error:message", { error: saved.message });
            return;
          }
          io.to(`connection:${access.connection.id}`).emit("message:new", saved.message);
          if (saved.warning) socket.emit("message:masked", { reason: saved.warning });
        }
      } catch {
        socket.emit("error:message", { error: "Could not send that message." });
      }
    });

    socket.on("connection:join", async (connectionId: string) => {
      const access = await connectionAccess(connectionId, userId);
      if (access.ok) socket.join(`connection:${connectionId}`);
    });

    socket.on("lounge:join", async (loungeId: string) => {
      const access = await loungeAccess(loungeId, userId);
      if (access.ok) socket.join(`lounge:${loungeId}`);
    });
  });
}

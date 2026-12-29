import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth, type AuthedRequest } from "../auth/middleware.js";
import { toPublicUserDto } from "../dto/user.js";
import { canReadDirectMessages, canRequestConnection } from "../engine/connections.js";
import { isBlockedEitherWay } from "../privacy/blocks.js";
import { saveConnectionMessage, serializeMessage } from "../chat/messages.js";
import { notifyUser } from "../notify.js";

export const connectionsRouter = Router();

const requestSchema = z.object({
  handle: z.string().min(3).max(24),
});

const messageSchema = z.object({
  body: z.string().min(1).max(1000),
});

async function sharedFilledLounge(a: string, b: string) {
  const membership = await prisma.loungeMember.findFirst({
    where: {
      userId: a,
      lounge: { members: { some: { userId: b } }, note: { status: "FILLED" } },
    },
  });
  return Boolean(membership);
}

function serializeConnection(
  connection: {
    id: string;
    status: string;
    requesterAccepted: boolean;
    recipientAccepted: boolean;
    requesterId: string;
    recipientId: string;
    requester: Parameters<typeof toPublicUserDto>[0];
    recipient: Parameters<typeof toPublicUserDto>[0];
  },
  viewerId: string,
) {
  const other = connection.requesterId === viewerId ? connection.recipient : connection.requester;
  return {
    id: connection.id,
    status: connection.status,
    requesterAccepted: connection.requesterAccepted,
    recipientAccepted: connection.recipientAccepted,
    incoming: connection.recipientId === viewerId && connection.status === "PENDING",
    other: toPublicUserDto(other),
  };
}

connectionsRouter.get("/connections", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const rows = await prisma.connection.findMany({
    where: {
      status: { not: "ENDED" },
      OR: [{ requesterId: userId }, { recipientId: userId }],
    },
    include: { requester: true, recipient: true },
    orderBy: { updatedAt: "desc" },
  });
  res.json(rows.map((row) => serializeConnection(row, userId)));
});

connectionsRouter.post("/connections", requireAuth, async (req, res) => {
  const parsed = requestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a display handle." });
    return;
  }

  const userId = (req as AuthedRequest).userId;
  const recipient = await prisma.user.findUnique({ where: { displayHandle: parsed.data.handle.toLowerCase() } });
  if (!recipient || recipient.suspendedAt) {
    res.status(404).json({ error: "Member not found." });
    return;
  }

  const existing = await prisma.connection.findFirst({
    where: {
      OR: [
        { requesterId: userId, recipientId: recipient.id },
        { requesterId: recipient.id, recipientId: userId },
      ],
    },
  });

  const decision = canRequestConnection({
    requesterId: userId,
    recipientId: recipient.id,
    sharedFilledLounge: await sharedFilledLounge(userId, recipient.id),
    blocked: await isBlockedEitherWay(userId, recipient.id),
    recipientPolicy: recipient.connectionPolicy,
    existingStatus: existing?.status ?? null,
  });
  if (!decision.ok) {
    res.status(409).json({ error: decision.message, code: decision.code });
    return;
  }

  const created = existing
    ? await prisma.connection.update({
        where: { id: existing.id },
        data: {
          requesterId: userId,
          recipientId: recipient.id,
          requesterAccepted: true,
          recipientAccepted: false,
          status: "PENDING",
        },
        include: { requester: true, recipient: true },
      })
    : await prisma.connection.create({
        data: { requesterId: userId, recipientId: recipient.id },
        include: { requester: true, recipient: true },
      });

  await notifyUser(recipient.id, "connection_request", "Someone from a shared lounge asked to connect.");
  res.status(201).json(serializeConnection(created, userId));
});

connectionsRouter.post("/connections/:id/accept", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const connection = await prisma.connection.findUnique({
    where: { id: req.params.id },
    include: { requester: true, recipient: true },
  });
  if (!connection || (connection.requesterId !== userId && connection.recipientId !== userId)) {
    res.status(404).json({ error: "Connection not found." });
    return;
  }
  if (await isBlockedEitherWay(connection.requesterId, connection.recipientId)) {
    res.status(409).json({ error: "This connection is closed." });
    return;
  }

  const updated = await prisma.connection.update({
    where: { id: connection.id },
    data: {
      requesterAccepted: connection.requesterId === userId ? true : connection.requesterAccepted,
      recipientAccepted: connection.recipientId === userId ? true : connection.recipientAccepted,
      status:
        (connection.requesterId === userId ? true : connection.requesterAccepted) &&
        (connection.recipientId === userId ? true : connection.recipientAccepted)
          ? "ACCEPTED"
          : "PENDING",
    },
    include: { requester: true, recipient: true },
  });
  res.json(serializeConnection(updated, userId));
});

connectionsRouter.post("/connections/:id/end", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const connection = await prisma.connection.findUnique({ where: { id: req.params.id } });
  if (!connection || (connection.requesterId !== userId && connection.recipientId !== userId)) {
    res.status(404).json({ error: "Connection not found." });
    return;
  }
  await prisma.connection.update({ where: { id: connection.id }, data: { status: "ENDED" } });
  res.json({ ok: true });
});

async function loadReadableConnection(connectionId: string, userId: string) {
  const connection = await prisma.connection.findUnique({ where: { id: connectionId } });
  if (!connection) return { ok: false as const, status: 404, message: "Connection not found." };
  const isParticipant = connection.requesterId === userId || connection.recipientId === userId;
  if (!isParticipant) return { ok: false as const, status: 404, message: "Connection not found." };
  const decision = canReadDirectMessages({
    status: connection.status,
    requesterAccepted: connection.requesterAccepted,
    recipientAccepted: connection.recipientAccepted,
    blocked: await isBlockedEitherWay(connection.requesterId, connection.recipientId),
    isParticipant,
  });
  if (!decision.ok) return { ok: false as const, status: 403, message: decision.message };
  return { ok: true as const, connection };
}

connectionsRouter.get("/connections/:id/messages", requireAuth, async (req, res) => {
  const access = await loadReadableConnection(req.params.id, (req as AuthedRequest).userId);
  if (!access.ok) {
    res.status(access.status).json({ error: access.message });
    return;
  }
  const limit = Math.min(Number(req.query.limit ?? 50) || 50, 100);
  const cursor = typeof req.query.cursor === "string" ? req.query.cursor : undefined;
  const messages = await prisma.message.findMany({
    where: { connectionId: req.params.id },
    include: { sender: true },
    orderBy: { createdAt: "desc" },
    take: limit,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });
  res.json({
    messages: messages.reverse().map(serializeMessage),
    nextCursor: messages.length === limit ? messages[0]?.id ?? null : null,
  });
});

connectionsRouter.post("/connections/:id/messages", requireAuth, async (req, res) => {
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Write a message first." });
    return;
  }
  const access = await loadReadableConnection(req.params.id, (req as AuthedRequest).userId);
  if (!access.ok) {
    res.status(access.status).json({ error: access.message });
    return;
  }
  const saved = await saveConnectionMessage(req.params.id, (req as AuthedRequest).userId, parsed.data.body);
  if (!saved.ok) {
    res.status(saved.status).json({ error: saved.message });
    return;
  }
  res.status(201).json(saved);
});

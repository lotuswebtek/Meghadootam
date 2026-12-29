import type { NextFunction, Request, Response } from "express";
import { prisma } from "../db.js";
import { verifyAuthToken } from "./tokens.js";

export type AuthedRequest = Request & {
  userId: string;
};

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  await requireAuth(req, res, async () => {
    const user = await prisma.user.findUnique({ where: { id: (req as AuthedRequest).userId } });
    const handles = (process.env.ADMIN_HANDLES ?? "")
      .split(",")
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean);
    const allowed = user && (user.role === "ADMIN" || handles.includes(user.displayHandle.toLowerCase()));
    if (!allowed) {
      res.status(403).json({ error: "Admin access required." });
      return;
    }
    next();
  });
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.header("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }

  try {
    if ((process.env.AUTH_MODE ?? "clerk") === "clerk") {
      const { verifyClerkSession } = await import("./clerk.js");
      const identity = await verifyClerkSession(token);
      const user = await prisma.user.findUnique({ where: { firebaseUid: identity.clerkUserId } });
      if (!user) {
        res.status(401).json({ error: "Account not found." });
        return;
      }
      if (user.suspendedAt) {
        res.status(403).json({ error: "This account is suspended." });
        return;
      }
      (req as AuthedRequest).userId = user.id;
      next();
      return;
    }

    if (process.env.AUTH_MODE === "firebase") {
      const { getFirebaseAuth } = await import("./firebase.js");
      const decoded = await getFirebaseAuth().verifyIdToken(token);
      const user = await prisma.user.findUnique({ where: { firebaseUid: decoded.uid } });
      if (!user) {
        res.status(401).json({ error: "Account not found." });
        return;
      }
      if (user.suspendedAt) {
        res.status(403).json({ error: "This account is suspended." });
        return;
      }
      (req as AuthedRequest).userId = user.id;
      next();
      return;
    }

    const payload = verifyAuthToken(token);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) {
      res.status(401).json({ error: "Account not found." });
      return;
    }
    if (user.suspendedAt) {
      res.status(403).json({ error: "This account is suspended." });
      return;
    }
    (req as AuthedRequest).userId = user.id;
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired session." });
  }
}

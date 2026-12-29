import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth, type AuthedRequest } from "../auth/middleware.js";

export const notificationsRouter = Router();

notificationsRouter.get("/notifications", requireAuth, async (req, res) => {
  const rows = await prisma.appNotification.findMany({
    where: { userId: (req as AuthedRequest).userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  res.json(rows);
});

notificationsRouter.post("/notifications/:id/read", requireAuth, async (req, res) => {
  await prisma.appNotification.updateMany({
    where: { id: req.params.id, userId: (req as AuthedRequest).userId },
    data: { readAt: new Date() },
  });
  res.json({ ok: true });
});

notificationsRouter.post("/devices", requireAuth, async (req, res) => {
  const parsed = z.object({ token: z.string().min(8).max(4096) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "A device token is required." });
    return;
  }
  await prisma.deviceToken.upsert({
    where: { token: parsed.data.token },
    update: { userId: (req as AuthedRequest).userId },
    create: { userId: (req as AuthedRequest).userId, token: parsed.data.token },
  });
  res.status(201).json({ ok: true });
});

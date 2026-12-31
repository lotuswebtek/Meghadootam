import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { requireAuth, type AuthedRequest } from "../auth/middleware.js";
import { toPublicUserDto } from "../dto/user.js";
import { canReadLounge } from "../engine/connections.js";
import { saveLoungeMessage, serializeMessage } from "../chat/messages.js";
import { blockedUserIds } from "../privacy/blocks.js";

export const loungesRouter = Router();

const messageSchema = z.object({
  body: z.string().min(1).max(1000),
});

loungesRouter.get("/lounges", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const memberships = await prisma.loungeMember.findMany({
    where: { userId },
    include: {
      lounge: {
        include: {
          note: true,
          members: { include: { user: true } },
        },
      },
    },
    orderBy: { lounge: { createdAt: "desc" } },
  });

  const blocked = await blockedUserIds(userId);
  res.json(
    memberships.map(({ lounge }) => ({
      id: lounge.id,
      title: lounge.note.title,
      mode: lounge.note.mode,
      city: lounge.note.city,
      scheduledFor: lounge.note.scheduledFor,
      videoLink: lounge.videoLink,
      videoProvider: lounge.videoProvider,
      createdAt: lounge.createdAt,
      members: lounge.members
        .filter((member) => member.userId === userId || !blocked.has(member.userId))
        .map((member) => toPublicUserDto(member.user)),
    })),
  );
});

loungesRouter.get("/lounges/:id", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const lounge = await prisma.lounge.findUnique({
    where: { id: req.params.id },
    include: { note: true, members: { include: { user: true } } },
  });
  const access = canReadLounge(Boolean(lounge?.members.some((member) => member.userId === userId)));
  if (!lounge || !access.ok) {
    res.status(404).json({ error: "Lounge not found." });
    return;
  }

  const blocked = await blockedUserIds(userId);
  res.json({
    id: lounge.id,
    title: lounge.note.title,
    mode: lounge.note.mode,
    city: lounge.note.city,
    scheduledFor: lounge.note.scheduledFor,
    videoLink: lounge.videoLink,
    videoProvider: lounge.videoProvider,
    createdAt: lounge.createdAt,
    members: lounge.members
      .filter((member) => member.userId === userId || !blocked.has(member.userId))
      .map((member) => toPublicUserDto(member.user)),
  });
});

loungesRouter.get("/lounges/:id/messages", requireAuth, async (req, res) => {
  const userId = (req as AuthedRequest).userId;
  const member = await prisma.loungeMember.findUnique({
    where: { loungeId_userId: { loungeId: req.params.id, userId } },
  });
  const access = canReadLounge(Boolean(member));
  if (!access.ok) {
    res.status(404).json({ error: "Lounge not found." });
    return;
  }

  const limit = Math.min(Number(req.query.limit ?? 50) || 50, 100);
  const cursor = typeof req.query.cursor === "string" ? req.query.cursor : undefined;
  const blocked = await blockedUserIds(userId);
  const messages = await prisma.message.findMany({
    where: { loungeId: req.params.id, senderId: { notIn: [...blocked] } },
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

loungesRouter.post("/lounges/:id/messages", requireAuth, async (req, res) => {
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Write a message first." });
    return;
  }
  const userId = (req as AuthedRequest).userId;
  const member = await prisma.loungeMember.findUnique({
    where: { loungeId_userId: { loungeId: req.params.id, userId } },
  });
  if (!member) {
    res.status(404).json({ error: "Lounge not found." });
    return;
  }

  const saved = await saveLoungeMessage(req.params.id, userId, parsed.data.body);
  if (!saved.ok) {
    res.status(saved.status).json({ error: saved.message });
    return;
  }
  res.status(201).json(saved);
});

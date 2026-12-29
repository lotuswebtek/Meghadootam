import { Router } from "express";
import { prisma } from "../db.js";
import { requireAuth, type AuthedRequest } from "../auth/middleware.js";
import { serializeNote } from "../notes/serialize.js";
import { blockedUserIds } from "../privacy/blocks.js";
import { isVerifiedMember } from "../auth/verification.js";

export const eventsRouter = Router();

const noteInclude = {
  author: true,
  joins: { include: { user: true } },
  lounge: true,
} as const;

eventsRouter.get("/events", requireAuth, async (req, res) => {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: (req as AuthedRequest).userId } });
  if (!isVerifiedMember(user.verificationStatus)) {
    res.status(403).json({ error: "Verify your identity to see community events." });
    return;
  }
  const blocked = await blockedUserIds(user.id);
  const mode = req.query.mode === "ONLINE" || req.query.mode === "IN_PERSON" ? req.query.mode : undefined;
  const tag = typeof req.query.tag === "string" ? req.query.tag : undefined;
  const date = typeof req.query.date === "string" ? req.query.date : undefined;

  const notes = await prisma.cloudNote.findMany({
    where: {
      isHostedEvent: true,
      status: { in: ["OPEN", "FILLED"] },
      expiresAt: { gt: new Date() },
      authorId: { notIn: [...blocked] },
      ...(mode ? { mode } : {}),
      ...(tag ? { interestTags: { has: tag } } : {}),
      OR: [{ mode: "ONLINE" }, { mode: "IN_PERSON", city: user.city ?? "__none__" }],
      ...(date
        ? {
            scheduledFor: {
              gte: new Date(`${date}T00:00:00.000Z`),
              lt: new Date(`${date}T23:59:59.999Z`),
            },
          }
        : {}),
    },
    include: noteInclude,
    orderBy: [{ scheduledFor: "asc" }, { createdAt: "desc" }],
  });

  res.json(
    notes
      .filter((note) => !note.joins.some((join) => blocked.has(join.userId)))
      .map((note) => serializeNote(note, user.id)),
  );
});

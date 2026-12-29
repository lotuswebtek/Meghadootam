import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { loadInstanceConfig } from "../config.js";
import { requireAuth, type AuthedRequest } from "../auth/middleware.js";
import { serializeNote } from "../notes/serialize.js";
import { joinNote, leaveNote } from "../engine/joinNote.js";
import { blockedUserIds } from "../privacy/blocks.js";
import { getIo } from "../realtime.js";
import { isVerifiedMember } from "../auth/verification.js";

export const notesRouter = Router();

const createSchema = z.object({
  title: z.string().min(3).max(80),
  description: z.string().min(8).max(280),
  interestTags: z.array(z.string()).min(1).max(6),
  mode: z.enum(["ONLINE", "IN_PERSON"]),
  city: z.string().optional(),
  scheduledFor: z.string().min(1).optional(),
  isHostedEvent: z.boolean().optional(),
  hostLabel: z.string().max(40).optional(),
  venueArea: z.string().max(80).optional(),
  exactVenue: z.string().max(120).optional(),
});

const noteInclude = {
  author: true,
  joins: { include: { user: true } },
  lounge: true,
} as const;

notesRouter.get("/notes/feed", requireAuth, async (req, res) => {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: (req as AuthedRequest).userId } });

  if (!isVerifiedMember(user.verificationStatus)) {
    res.status(403).json({ error: "Verify your identity to see Cloud Notes." });
    return;
  }

  const blocked = await blockedUserIds(user.id);
  const notes = await prisma.cloudNote.findMany({
    where: {
      status: "OPEN",
      expiresAt: { gt: new Date() },
      authorId: { notIn: [...blocked] },
      OR: [{ mode: "ONLINE" }, { mode: "IN_PERSON", city: user.city ?? "__none__" }],
      ...(user.interestTags.length
        ? { interestTags: { hasSome: user.interestTags } }
        : {}),
    },
    include: noteInclude,
    orderBy: { createdAt: "desc" },
  });

  res.json(
    notes
      .filter((note) => !note.joins.some((join) => blocked.has(join.userId)))
      .map((note) => serializeNote(note, user.id)),
  );
});

notesRouter.get("/notes/:id", requireAuth, async (req, res) => {
  const note = await prisma.cloudNote.findUnique({
    where: { id: req.params.id },
    include: noteInclude,
  });
  if (!note || note.status === "DISSOLVED") {
    res.status(404).json({ error: "Cloud Note not found." });
    return;
  }
  const viewerId = (req as AuthedRequest).userId;
  const viewer = await prisma.user.findUniqueOrThrow({ where: { id: viewerId } });
  if (!isVerifiedMember(viewer.verificationStatus)) {
    res.status(403).json({ error: "Verify your identity to see Cloud Notes." });
    return;
  }
  const blocked = await blockedUserIds(viewerId);
  if (blocked.has(note.authorId) || note.joins.some((join) => blocked.has(join.userId))) {
    res.status(404).json({ error: "Cloud Note not found." });
    return;
  }
  res.json(serializeNote(note, viewerId));
});

notesRouter.post("/notes", requireAuth, async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Add a title, invitation, and at least one interest tag." });
    return;
  }

  const instance = loadInstanceConfig();
  if (parsed.data.interestTags.some((tag) => !instance.interestTags.includes(tag))) {
    res.status(400).json({ error: "Choose interest tags from the Meghadootam list." });
    return;
  }

  const user = await prisma.user.findUniqueOrThrow({ where: { id: (req as AuthedRequest).userId } });
  if (!isVerifiedMember(user.verificationStatus)) {
    res.status(403).json({ error: "Verify your identity to drop a Cloud Note." });
    return;
  }
  if (parsed.data.mode === "IN_PERSON") {
    const city = parsed.data.city ?? user.city;
    if (!city || !instance.launchCities.includes(city)) {
      res.status(400).json({ error: "In-person notes need a launch city." });
      return;
    }
    parsed.data.city = city;
  }

  const createdAt = new Date();
  const note = await prisma.cloudNote.create({
    data: {
      authorId: user.id,
      title: parsed.data.title,
      description: parsed.data.description,
      interestTags: parsed.data.interestTags,
      mode: parsed.data.mode,
      city: parsed.data.mode === "IN_PERSON" ? parsed.data.city : null,
      scheduledFor: parsed.data.scheduledFor ? new Date(parsed.data.scheduledFor) : null,
      isHostedEvent: parsed.data.isHostedEvent ?? false,
      hostLabel: parsed.data.hostLabel ?? user.displayHandle,
      venueArea: parsed.data.venueArea ?? (parsed.data.mode === "IN_PERSON" ? parsed.data.city : "Worldwide"),
      exactVenue: parsed.data.exactVenue ?? null,
      expiresAt: new Date(
        createdAt.getTime() +
          (parsed.data.isHostedEvent ? 14 * 24 : instance.noteLifetimeHours) * 60 * 60 * 1000,
      ),
      joins: { create: { userId: user.id } },
    },
    include: noteInclude,
  });

  res.status(201).json(serializeNote(note, user.id));
});

notesRouter.post("/notes/:id/join", requireAuth, async (req, res) => {
  const result = await joinNote(req.params.id, (req as AuthedRequest).userId);
  if (!result.ok) {
    res.status(result.status).json({ error: result.message, code: result.code });
    return;
  }
  const note = await prisma.cloudNote.findUniqueOrThrow({
    where: { id: req.params.id },
    include: noteInclude,
  });
  const io = getIo();
  if (io && result.filled && result.loungeId) {
    io.to(`lounge:${result.loungeId}`).emit("lounge:ready", {
      loungeId: result.loungeId,
      noteId: note.id,
      title: note.title,
    });
    for (const memberId of result.memberIds ?? []) {
      io.sockets.sockets.forEach((socket) => {
        if (socket.data.userId === memberId) socket.join(`lounge:${result.loungeId}`);
      });
    }
  }
  res.json({ ...serializeNote(note, (req as AuthedRequest).userId), filled: result.filled });
});

notesRouter.post("/notes/:id/leave", requireAuth, async (req, res) => {
  const result = await leaveNote(req.params.id, (req as AuthedRequest).userId);
  if (!result.ok) {
    res.status(result.status).json({ error: result.message });
    return;
  }
  res.json({ ok: true });
});

import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { loadInstanceConfig } from "../config.js";
import { requireAuth, type AuthedRequest } from "../auth/middleware.js";
import { serializeNote } from "../notes/serialize.js";
import { joinNote, leaveNote } from "../engine/joinNote.js";

export const notesRouter = Router();

const createSchema = z.object({
  title: z.string().min(3).max(80),
  description: z.string().min(8).max(280),
  interestTags: z.array(z.string()).min(1).max(6),
  mode: z.enum(["ONLINE", "IN_PERSON"]),
  city: z.string().optional(),
  scheduledFor: z.string().datetime().optional(),
});

const noteInclude = {
  author: true,
  joins: { include: { user: true } },
  lounge: true,
} as const;

notesRouter.get("/notes/feed", requireAuth, async (req, res) => {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: (req as AuthedRequest).userId } });
  const bypass = process.env.DEV_BYPASS_VERIFICATION === "true";

  if (!bypass && user.verificationStatus !== "VERIFIED") {
    res.status(403).json({ error: "Verify your identity to see Cloud Notes." });
    return;
  }

  const notes = await prisma.cloudNote.findMany({
    where: {
      status: "OPEN",
      expiresAt: { gt: new Date() },
      OR: [{ mode: "ONLINE" }, { mode: "IN_PERSON", city: user.city ?? "__none__" }],
      ...(user.interestTags.length
        ? { interestTags: { hasSome: user.interestTags } }
        : {}),
    },
    include: noteInclude,
    orderBy: { createdAt: "desc" },
  });

  res.json(notes.map((note) => serializeNote(note, user.id)));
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
  res.json(serializeNote(note, (req as AuthedRequest).userId));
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
      expiresAt: new Date(createdAt.getTime() + instance.noteLifetimeHours * 60 * 60 * 1000),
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

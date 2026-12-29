import { prisma } from "../db.js";
import { loadInstanceConfig } from "../config.js";
import { evaluateJoin, quotaReached } from "./rules.js";
import { createVideoProvider } from "../video/StubVideoProvider.js";
import { blockedUserIds } from "../privacy/blocks.js";
import { notifyMany, notifyUser } from "../notify.js";
import { verificationBypassed } from "../auth/verification.js";

export async function joinNote(noteId: string, userId: string) {
  const instance = loadInstanceConfig();
  const bypass = verificationBypassed();

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "CloudNote" WHERE id = ${noteId} FOR UPDATE`;

    const note = await tx.cloudNote.findUnique({
      where: { id: noteId },
      include: { joins: { include: { user: true } } },
    });
    const user = await tx.user.findUnique({ where: { id: userId } });

    if (!note || !user) {
      return { ok: false as const, status: 404, message: "Cloud Note not found." };
    }

    const blocked = await blockedUserIds(userId);
    if (blocked.has(note.authorId) || note.joins.some((join) => blocked.has(join.userId))) {
      return { ok: false as const, status: 409, message: "You cannot join this cloud.", code: "BLOCKED" };
    }

    const decision = evaluateJoin({
      user,
      note,
      joins: note.joins.map((join) => ({ userId: join.userId, gender: join.user.gender })),
      quota: instance.quota,
      bypassVerification: bypass,
    });

    if (!decision.ok) {
      return { ok: false as const, status: 409, message: decision.message, code: decision.code };
    }

    await tx.noteJoin.create({ data: { noteId, userId } });

    const joins = await tx.noteJoin.findMany({
      where: { noteId },
      include: { user: true },
    });
    const snapshot = joins.map((join) => ({ userId: join.userId, gender: join.user.gender }));

    if (!quotaReached(snapshot, instance.quota)) {
      return { ok: true as const, filled: false, loungeId: null as string | null };
    }

    const lounge = await tx.lounge.create({
      data: {
        noteId,
        videoLink: "pending",
        members: {
          create: joins.map((join) => ({ userId: join.userId })),
        },
      },
    });

    const meeting = await createVideoProvider().createMeeting({
      title: note.title,
      startTime: note.scheduledFor ?? new Date(),
      durationMinutes: 90,
      loungeId: lounge.id,
    });

    await tx.lounge.update({
      where: { id: lounge.id },
      data: {
        videoLink: meeting.joinUrl,
        videoProvider: meeting.provider,
        videoExternalId: meeting.externalId,
      },
    });
    await tx.cloudNote.update({
      where: { id: noteId },
      data: { status: "FILLED" },
    });

    return {
      ok: true as const,
      filled: true,
      loungeId: lounge.id,
      videoLink: meeting.joinUrl,
      memberIds: joins.map((join) => join.userId),
    };
  }).then(async (result) => {
    if (result.ok && result.filled && result.memberIds) {
      await notifyMany(
        result.memberIds,
        "lounge_ready",
        "Your group is full. The lounge and video room are ready.",
      );
    }
    if (result.ok && !result.filled) {
      const note = await prisma.cloudNote.findUnique({ where: { id: noteId } });
      if (note && note.authorId !== userId) {
        await notifyUser(note.authorId, "note_join", "Someone joined your Cloud Note.");
      }
    }
    return result;
  });
}

export async function leaveNote(noteId: string, userId: string) {
  const note = await prisma.cloudNote.findUnique({ where: { id: noteId } });
  if (!note) {
    return { ok: false as const, status: 404, message: "Cloud Note not found." };
  }
  if (note.status !== "OPEN") {
    return { ok: false as const, status: 409, message: "You can only leave an open cloud." };
  }

  await prisma.noteJoin.deleteMany({ where: { noteId, userId } });
  return { ok: true as const };
}

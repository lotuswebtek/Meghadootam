import { prisma } from "../db.js";
import { notifyMany } from "../notify.js";

const DISSOLVE_MESSAGE = "This cloud drifted away — try dropping another";

export async function dissolveExpiredNotes(now = new Date()) {
  const expired = await prisma.cloudNote.findMany({
    where: { status: "OPEN", expiresAt: { lte: now } },
    include: { joins: true },
  });

  let dissolved = 0;
  for (const note of expired) {
    const updated = await prisma.cloudNote.updateMany({
      where: { id: note.id, status: "OPEN" },
      data: { status: "DISSOLVED" },
    });
    if (updated.count === 0) continue;

    const participantIds = [...new Set(note.joins.map((join) => join.userId))];
    await prisma.noteJoin.deleteMany({ where: { noteId: note.id } });
    await notifyMany(participantIds, "note_dissolved", DISSOLVE_MESSAGE);
    dissolved += 1;
  }

  const summary = {
    job: "dissolve-notes",
    scanned: expired.length,
    dissolved,
    at: now.toISOString(),
  };
  console.log(JSON.stringify(summary));
  return summary;
}

export async function remindUpcomingMeetups(now = new Date()) {
  const windowEnd = new Date(now.getTime() + 60 * 60 * 1000);
  const lounges = await prisma.lounge.findMany({
    where: {
      reminderSentAt: null,
      note: { status: "FILLED", scheduledFor: { gt: now, lte: windowEnd } },
    },
    include: { members: true },
  });

  for (const lounge of lounges) {
    await notifyMany(
      lounge.members.map((member) => member.userId),
      "meetup_reminder",
      "Your group meetup starts in about an hour.",
    );
    await prisma.lounge.update({
      where: { id: lounge.id },
      data: { reminderSentAt: now },
    });
  }

  return { job: "meetup-reminders", reminded: lounges.length, at: now.toISOString() };
}

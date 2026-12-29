import type { CloudNote, NoteJoin, User } from "../generated/prisma/client.js";
import { genderBalance } from "../engine/rules.js";
import { loadInstanceConfig } from "../config.js";
import { toPublicUserDto } from "../dto/user.js";

type NoteWithJoins = CloudNote & {
  author: User;
  joins: Array<NoteJoin & { user: User }>;
  lounge?: { id: string; videoLink: string } | null;
};

export function serializeNote(note: NoteWithJoins, viewerId?: string) {
  const quota = loadInstanceConfig().quota;
  const joins = note.joins.map((join) => ({ userId: join.userId, gender: join.user.gender }));
  const isMember = viewerId ? note.joins.some((join) => join.userId === viewerId) : false;
  const showExactVenue = Boolean(isMember && note.status === "FILLED" && note.exactVenue);

  return {
    id: note.id,
    title: note.title,
    description: note.description,
    interestTags: note.interestTags,
    mode: note.mode,
    city: note.city,
    scheduledFor: note.scheduledFor,
    status: note.status,
    isHostedEvent: note.isHostedEvent,
    hostLabel: note.hostLabel ?? note.author.displayHandle,
    venueArea: note.venueArea ?? note.city,
    exactVenue: showExactVenue ? note.exactVenue : null,
    createdAt: note.createdAt,
    expiresAt: note.expiresAt,
    author: toPublicUserDto(note.author),
    balance: genderBalance(joins, quota),
    joined: isMember,
    members: note.joins.map((join) => toPublicUserDto(join.user)),
    lounge: note.lounge
      ? { id: note.lounge.id, videoLink: note.status === "FILLED" && isMember ? note.lounge.videoLink : null }
      : null,
  };
}

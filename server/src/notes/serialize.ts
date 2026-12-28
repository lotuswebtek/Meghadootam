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

  return {
    id: note.id,
    title: note.title,
    description: note.description,
    interestTags: note.interestTags,
    mode: note.mode,
    city: note.city,
    scheduledFor: note.scheduledFor,
    status: note.status,
    createdAt: note.createdAt,
    expiresAt: note.expiresAt,
    author: toPublicUserDto(note.author),
    balance: genderBalance(joins, quota),
    joined: viewerId ? note.joins.some((join) => join.userId === viewerId) : false,
    members: note.joins.map((join) => toPublicUserDto(join.user)),
    lounge: note.lounge
      ? { id: note.lounge.id, videoLink: note.status === "FILLED" ? note.lounge.videoLink : null }
      : null,
  };
}

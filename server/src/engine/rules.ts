import type { Gender, NoteMode, VerificationStatus } from "../generated/prisma/client.js";

export type Quota = { men: number; women: number; minTotal: number };

export type JoinCandidate = {
  id: string;
  gender: Gender | null;
  city: string | null;
  verificationStatus: VerificationStatus;
};

export type JoinNote = {
  mode: NoteMode;
  city: string | null;
  status: "OPEN" | "FILLED" | "DISSOLVED";
  expiresAt: Date;
};

export type ExistingJoin = {
  userId: string;
  gender: Gender | null;
};

export type RuleFailure = {
  ok: false;
  code:
    | "NOTE_CLOSED"
    | "NOTE_EXPIRED"
    | "NOT_VERIFIED"
    | "GENDER_REQUIRED"
    | "CITY_MISMATCH"
    | "ALREADY_JOINED"
    | "GENDER_FULL"
    | "QUOTA_FULL";
  message: string;
};

export type RuleSuccess = { ok: true };

export function evaluateJoin(input: {
  user: JoinCandidate;
  note: JoinNote;
  joins: ExistingJoin[];
  quota: Quota;
  bypassVerification: boolean;
  now?: Date;
}): RuleSuccess | RuleFailure {
  const now = input.now ?? new Date();

  if (input.note.status !== "OPEN") {
    return { ok: false, code: "NOTE_CLOSED", message: "This cloud is no longer open." };
  }

  if (input.note.expiresAt.getTime() <= now.getTime()) {
    return { ok: false, code: "NOTE_EXPIRED", message: "This cloud has drifted away." };
  }

  if (!input.bypassVerification && input.user.verificationStatus !== "VERIFIED") {
    return { ok: false, code: "NOT_VERIFIED", message: "Only verified members can join Cloud Notes." };
  }

  if (!input.user.gender) {
    return { ok: false, code: "GENDER_REQUIRED", message: "Gender is required for the 3 + 3 rule." };
  }

  if (input.note.mode === "IN_PERSON") {
    if (!input.user.city || !input.note.city || input.user.city !== input.note.city) {
      return {
        ok: false,
        code: "CITY_MISMATCH",
        message: "In-person clouds are only open to verified members in the same city.",
      };
    }
  }

  if (input.joins.some((join) => join.userId === input.user.id)) {
    return { ok: false, code: "ALREADY_JOINED", message: "You already joined this cloud." };
  }

  const men = input.joins.filter((join) => join.gender === "MAN").length;
  const women = input.joins.filter((join) => join.gender === "WOMAN").length;

  if (men >= input.quota.men && women >= input.quota.women) {
    return { ok: false, code: "QUOTA_FULL", message: "This cloud already has a full group." };
  }

  if (input.user.gender === "MAN" && men >= input.quota.men) {
    return { ok: false, code: "GENDER_FULL", message: "The places for men on this cloud are filled." };
  }

  if (input.user.gender === "WOMAN" && women >= input.quota.women) {
    return { ok: false, code: "GENDER_FULL", message: "The places for women on this cloud are filled." };
  }

  return { ok: true };
}

export function quotaReached(joins: ExistingJoin[], quota: Quota): boolean {
  const men = joins.filter((join) => join.gender === "MAN").length;
  const women = joins.filter((join) => join.gender === "WOMAN").length;
  return men >= quota.men && women >= quota.women && men + women >= quota.minTotal;
}

export function genderBalance(joins: ExistingJoin[], quota: Quota) {
  return {
    men: joins.filter((join) => join.gender === "MAN").length,
    women: joins.filter((join) => join.gender === "WOMAN").length,
    menQuota: quota.men,
    womenQuota: quota.women,
  };
}

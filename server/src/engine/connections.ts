export type ConnectionDecision =
  | { ok: true }
  | { ok: false; code: string; message: string };

export function canRequestConnection(input: {
  requesterId: string;
  recipientId: string;
  sharedFilledLounge: boolean;
  blocked: boolean;
  recipientPolicy: "SHARED_LOUNGE" | "NOBODY";
  existingStatus?: "PENDING" | "ACCEPTED" | "ENDED" | null;
}): ConnectionDecision {
  if (input.requesterId === input.recipientId) {
    return { ok: false, code: "SELF", message: "You cannot connect with yourself." };
  }
  if (input.blocked) {
    return { ok: false, code: "BLOCKED", message: "This connection is not available." };
  }
  if (!input.sharedFilledLounge) {
    return {
      ok: false,
      code: "NO_SHARED_LOUNGE",
      message: "Direct connections open only after you share a filled group lounge.",
    };
  }
  if (input.recipientPolicy === "NOBODY") {
    return { ok: false, code: "POLICY", message: "This member is not accepting connection requests." };
  }
  if (input.existingStatus === "PENDING" || input.existingStatus === "ACCEPTED") {
    return { ok: false, code: "EXISTS", message: "A connection request already exists." };
  }
  return { ok: true };
}

export function canReadDirectMessages(input: {
  status: "PENDING" | "ACCEPTED" | "ENDED";
  requesterAccepted: boolean;
  recipientAccepted: boolean;
  blocked: boolean;
  isParticipant: boolean;
}): ConnectionDecision {
  if (!input.isParticipant) {
    return { ok: false, code: "FORBIDDEN", message: "You cannot read this conversation." };
  }
  if (input.blocked) {
    return { ok: false, code: "BLOCKED", message: "This conversation is closed." };
  }
  if (input.status !== "ACCEPTED" || !input.requesterAccepted || !input.recipientAccepted) {
    return { ok: false, code: "NOT_MUTUAL", message: "Both people must opt in before direct messages open." };
  }
  return { ok: true };
}

export function canReadLounge(isMember: boolean): ConnectionDecision {
  if (!isMember) {
    return { ok: false, code: "FORBIDDEN", message: "You can only open your own lounges." };
  }
  return { ok: true };
}

import { prisma } from "../db.js";
import { maskPrivateDetails } from "../privacy/mask.js";
import { normalizeMessageBody } from "./messageBody.js";
import { serializeMessage } from "./serializeMessage.js";

export { serializeMessage };

export async function saveLoungeMessage(loungeId: string, senderId: string, rawBody: string) {
  const normalized = normalizeMessageBody(rawBody);
  if (!normalized.ok) {
    return { ok: false as const, status: 400, message: normalized.message };
  }
  const masked = maskPrivateDetails(normalized.body);
  if (!masked.body) {
    return { ok: false as const, status: 400, message: "Write a message first." };
  }

  const message = await prisma.message.create({
    data: { loungeId, senderId, body: masked.body, masked: masked.masked },
    include: { sender: true },
  });

  return {
    ok: true as const,
    message: serializeMessage(message),
    warning: masked.reason,
  };
}

export async function saveConnectionMessage(connectionId: string, senderId: string, rawBody: string) {
  const normalized = normalizeMessageBody(rawBody);
  if (!normalized.ok) {
    return { ok: false as const, status: 400, message: normalized.message };
  }
  const masked = maskPrivateDetails(normalized.body);
  if (!masked.body) {
    return { ok: false as const, status: 400, message: "Write a message first." };
  }

  const message = await prisma.message.create({
    data: { connectionId, senderId, body: masked.body, masked: masked.masked },
    include: { sender: true },
  });

  return {
    ok: true as const,
    message: serializeMessage(message),
    warning: masked.reason,
  };
}

import { prisma } from "../db.js";
import { toPublicUserDto } from "../dto/user.js";
import { maskPrivateDetails } from "../privacy/mask.js";

export async function saveLoungeMessage(loungeId: string, senderId: string, rawBody: string) {
  const masked = maskPrivateDetails(rawBody);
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
  const masked = maskPrivateDetails(rawBody);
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

export function serializeMessage(message: {
  id: string;
  body: string;
  masked: boolean;
  createdAt: Date;
  loungeId?: string | null;
  connectionId?: string | null;
  sender: Parameters<typeof toPublicUserDto>[0];
}) {
  return {
    id: message.id,
    body: message.body,
    masked: message.masked,
    createdAt: message.createdAt,
    loungeId: message.loungeId ?? null,
    connectionId: message.connectionId ?? null,
    sender: toPublicUserDto(message.sender),
  };
}

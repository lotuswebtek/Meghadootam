import { toPublicUserDto } from "../dto/user.js";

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

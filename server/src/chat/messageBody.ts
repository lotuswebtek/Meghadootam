export const MAX_MESSAGE_LENGTH = 1000;

export function normalizeMessageBody(rawBody: string) {
  const body = rawBody.trim();
  if (!body) {
    return { ok: false as const, message: "Write a message first." };
  }
  if (body.length > MAX_MESSAGE_LENGTH) {
    return { ok: false as const, message: "Keep messages under 1000 characters." };
  }
  return { ok: true as const, body };
}

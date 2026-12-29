import { createHmac, timingSafeEqual } from "node:crypto";

export function signatureMatches(rawBody: Buffer, header: string | undefined, secret: string) {
  if (!header) return false;
  const body = rawBody.toString("utf8");
  return header
    .trim()
    .split(/\s+/)
    .some((pair) => {
      const parts = pair.split(",");
      const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2);
      const signature = parts.find((part) => part.startsWith("v1="))?.slice(3);
      if (!timestamp || !signature) return false;
      const digest = createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
      try {
        const a = Buffer.from(signature, "hex");
        const b = Buffer.from(digest, "hex");
        return a.length === b.length && timingSafeEqual(a, b);
      } catch {
        return false;
      }
    });
}

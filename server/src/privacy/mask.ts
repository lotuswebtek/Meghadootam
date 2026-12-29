const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE = /(?:\+?\d[\d\s().-]{7,}\d)/g;
const SOCIAL =
  /(?:^|\s)(@[a-z0-9._]{2,}|instagram\.com\/[a-z0-9._]+|facebook\.com\/[a-z0-9._]+|twitter\.com\/[a-z0-9._]+|x\.com\/[a-z0-9._]+|t\.me\/[a-z0-9._]+|wa\.me\/\d+|whatsapp)/gi;

export type MaskResult = {
  body: string;
  masked: boolean;
  reason: string | null;
};

export function maskPrivateDetails(input: string): MaskResult {
  let body = input;
  let masked = false;

  const replace = (pattern: RegExp) => {
    body = body.replace(pattern, (match) => {
      masked = true;
      return match.startsWith(" ") ? " [hidden]" : "[hidden]";
    });
  };

  replace(EMAIL);
  replace(PHONE);
  replace(SOCIAL);

  return {
    body: body.replace(/\s+/g, " ").trim(),
    masked,
    reason: masked
      ? "Phone numbers, emails, and social handles stay hidden so members only appear by display handle."
      : null,
  };
}

import { rateLimit, type Options } from "express-rate-limit";

function limiter(options: Partial<Options>) {
  return rateLimit({
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => process.env.NODE_ENV === "test",
    message: { error: "Too many requests. Please wait a moment and try again." },
    ...options,
  });
}

export const globalLimiter = limiter({
  windowMs: 60 * 1000,
  max: 180,
});

export const authLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  max: 30,
});

export const contactLimiter = limiter({
  windowMs: 15 * 60 * 1000,
  max: 8,
});

export const writeLimiter = limiter({
  windowMs: 60 * 1000,
  max: 40,
});

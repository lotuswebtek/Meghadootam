import express from "express";
import { createServer } from "node:http";
import { describe, expect, it } from "vitest";
import { rateLimit } from "express-rate-limit";

async function withServer(run: (url: string) => Promise<void>) {
  const app = express();
  app.use(
    rateLimit({
      windowMs: 60_000,
      max: 2,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: "Too many requests. Please wait a moment and try again." },
    }),
  );
  app.post("/contact", (_req, res) => {
    res.json({ ok: true });
  });

  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Could not bind test server.");

  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
  }
}

describe("rate limiting", () => {
  it("rejects requests after the configured limit", async () => {
    await withServer(async (url) => {
      const first = await fetch(`${url}/contact`, { method: "POST" });
      const second = await fetch(`${url}/contact`, { method: "POST" });
      const third = await fetch(`${url}/contact`, { method: "POST" });

      expect(first.status).toBe(200);
      expect(second.status).toBe(200);
      expect(third.status).toBe(429);
      expect(await third.json()).toEqual({
        error: "Too many requests. Please wait a moment and try again.",
      });
    });
  });
});

import { describe, expect, it } from "vitest";
import { initSentry } from "./sentry.js";

describe("sentry", () => {
  it("stays idle when no DSN is configured", () => {
    const previous = process.env.SENTRY_DSN;
    delete process.env.SENTRY_DSN;
    expect(() => initSentry()).not.toThrow();
    if (previous) process.env.SENTRY_DSN = previous;
  });
});

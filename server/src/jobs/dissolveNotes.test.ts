import { describe, expect, it } from "vitest";

export function shouldDissolve(status: string, expiresAt: Date, now: Date) {
  return status === "OPEN" && expiresAt.getTime() <= now.getTime();
}

describe("cloud dissolution", () => {
  it("dissolves only open notes whose 24-hour window has ended", () => {
    const now = new Date("2026-12-29T00:00:00.000Z");
    expect(shouldDissolve("OPEN", new Date("2026-12-28T23:00:00.000Z"), now)).toBe(true);
    expect(shouldDissolve("OPEN", new Date("2026-12-29T01:00:00.000Z"), now)).toBe(false);
    expect(shouldDissolve("FILLED", new Date("2026-12-28T23:00:00.000Z"), now)).toBe(false);
    expect(shouldDissolve("DISSOLVED", new Date("2026-12-28T23:00:00.000Z"), now)).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { allowSocketMessage, resetSocketLimits } from "./socketLimit.js";

describe("socket message rate limit", () => {
  it("blocks a burst of messages from the same member", () => {
    resetSocketLimits();
    const now = 1_000_000;
    for (let i = 0; i < 20; i += 1) {
      expect(allowSocketMessage("user_1", now + i)).toBe(true);
    }
    expect(allowSocketMessage("user_1", now + 21)).toBe(false);
    expect(allowSocketMessage("user_2", now + 21)).toBe(true);
  });
});

import { describe, expect, it } from "vitest";
import { isVerifiedMember, verificationBypassed } from "./verification.js";

describe("verification bypass", () => {
  it("allows the local bypass outside production", () => {
    expect(verificationBypassed({ DEV_BYPASS_VERIFICATION: "true", NODE_ENV: "test" })).toBe(true);
    expect(isVerifiedMember("UNVERIFIED", { DEV_BYPASS_VERIFICATION: "true", NODE_ENV: "development" })).toBe(true);
  });

  it("ignores the bypass flag in production", () => {
    expect(verificationBypassed({ DEV_BYPASS_VERIFICATION: "true", NODE_ENV: "production" })).toBe(false);
    expect(isVerifiedMember("UNVERIFIED", { DEV_BYPASS_VERIFICATION: "true", NODE_ENV: "production" })).toBe(false);
    expect(isVerifiedMember("VERIFIED", { DEV_BYPASS_VERIFICATION: "true", NODE_ENV: "production" })).toBe(true);
  });
});

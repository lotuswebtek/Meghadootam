import { describe, expect, it } from "vitest";
import { maskPrivateDetails } from "./mask.js";

describe("chat privacy mask", () => {
  it("hides emails, phones, and social handles", () => {
    const result = maskPrivateDetails("Call me at +91 98765 43210 or mail me@example.com @megha.ig");
    expect(result.masked).toBe(true);
    expect(result.body).toContain("[hidden]");
    expect(result.body).not.toContain("98765");
    expect(result.body).not.toContain("me@example.com");
    expect(result.body).not.toContain("@megha.ig");
    expect(result.reason).toMatch(/display handle/i);
  });

  it("leaves ordinary group chat alone", () => {
    const result = maskPrivateDetails("See you at the temple courtyard after aarti.");
    expect(result).toEqual({
      body: "See you at the temple courtyard after aarti.",
      masked: false,
      reason: null,
    });
  });
});

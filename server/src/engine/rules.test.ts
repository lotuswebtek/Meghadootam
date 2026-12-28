import { describe, expect, it } from "vitest";
import { evaluateJoin, quotaReached } from "./rules.js";

const quota = { men: 3, women: 3, minTotal: 6 };
const openNote = {
  mode: "ONLINE" as const,
  city: null,
  status: "OPEN" as const,
  expiresAt: new Date(Date.now() + 60_000),
};

const woman = {
  id: "u1",
  gender: "WOMAN" as const,
  city: "Mumbai",
  verificationStatus: "VERIFIED" as const,
};

describe("Smart Meetup join rules", () => {
  it("rejects unverified members unless bypass is on", () => {
    const result = evaluateJoin({
      user: { ...woman, verificationStatus: "UNVERIFIED" },
      note: openNote,
      joins: [],
      quota,
      bypassVerification: false,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("NOT_VERIFIED");
  });

  it("requires the same city for in-person notes", () => {
    const result = evaluateJoin({
      user: woman,
      note: { ...openNote, mode: "IN_PERSON", city: "Pune" },
      joins: [],
      quota,
      bypassVerification: false,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("CITY_MISMATCH");
  });

  it("blocks a second join by the same member", () => {
    const result = evaluateJoin({
      user: woman,
      note: openNote,
      joins: [{ userId: "u1", gender: "WOMAN" }],
      quota,
      bypassVerification: false,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("ALREADY_JOINED");
  });

  it("blocks a fourth man or woman", () => {
    const result = evaluateJoin({
      user: woman,
      note: openNote,
      joins: [
        { userId: "a", gender: "WOMAN" },
        { userId: "b", gender: "WOMAN" },
        { userId: "c", gender: "WOMAN" },
      ],
      quota,
      bypassVerification: false,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.code).toBe("GENDER_FULL");
  });

  it("fills only at 3 men and 3 women", () => {
    expect(
      quotaReached(
        [
          { userId: "1", gender: "MAN" },
          { userId: "2", gender: "MAN" },
          { userId: "3", gender: "MAN" },
          { userId: "4", gender: "WOMAN" },
          { userId: "5", gender: "WOMAN" },
        ],
        quota,
      ),
    ).toBe(false);

    expect(
      quotaReached(
        [
          { userId: "1", gender: "MAN" },
          { userId: "2", gender: "MAN" },
          { userId: "3", gender: "MAN" },
          { userId: "4", gender: "WOMAN" },
          { userId: "5", gender: "WOMAN" },
          { userId: "6", gender: "WOMAN" },
        ],
        quota,
      ),
    ).toBe(true);
  });
});

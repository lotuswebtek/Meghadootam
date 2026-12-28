import { describe, expect, it } from "vitest";
import { publicDtoHasPrivateFields, toPublicUserDto } from "./user.js";

describe("public user DTO", () => {
  it("never includes legal name, email, phone, or Firebase uid", () => {
    const dto = toPublicUserDto({
      id: "user_1",
      firebaseUid: "firebase-secret",
      displayHandle: "megha.notes",
      gender: "WOMAN",
      city: "Mumbai",
      neighborhood: "Andheri",
      avatarId: "megha",
      interestTags: ["Yoga"],
      verificationStatus: "VERIFIED",
      onboardingComplete: true,
      createdAt: new Date(),
    });

    expect(dto).toEqual({
      handle: "megha.notes",
      avatarId: "megha",
      interestTags: ["Yoga"],
      verified: true,
      city: "Mumbai",
      neighborhood: "Andheri",
    });
    expect(publicDtoHasPrivateFields(dto)).toBe(false);
    expect(JSON.stringify(dto)).not.toContain("firebase-secret");
  });
});

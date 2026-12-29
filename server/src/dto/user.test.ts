import { describe, expect, it } from "vitest";
import { publicDtoHasPrivateFields, toPublicUserDto } from "./user.js";

const baseUser = {
  id: "user_1",
  firebaseUid: "firebase-secret",
  displayHandle: "megha.notes",
  gender: "WOMAN" as const,
  city: "Mumbai",
  neighborhood: "Andheri",
  avatarId: "megha",
  interestTags: ["Yoga"],
  verificationStatus: "VERIFIED" as const,
  onboardingComplete: true,
  role: "MEMBER" as const,
  showNeighborhood: true,
  showPhoto: true,
  connectionPolicy: "SHARED_LOUNGE" as const,
  personaInquiryId: "inq_secret",
  verifiedCity: "Mumbai",
  suspendedAt: null,
  notifyJoins: true,
  notifyLounge: true,
  notifyConnections: true,
  notifyReminders: true,
  createdAt: new Date(),
};

describe("public user DTO", () => {
  it("never includes legal name, email, phone, or Firebase uid", () => {
    const dto = toPublicUserDto(baseUser);

    expect(dto).toEqual({
      handle: "megha.notes",
      avatarId: "megha",
      interestTags: ["Yoga"],
      verified: true,
      city: "Mumbai",
      neighborhood: "Andheri",
      locationLabel: "Andheri, Mumbai",
    });
    expect(publicDtoHasPrivateFields(dto)).toBe(false);
    expect(JSON.stringify(dto)).not.toContain("firebase-secret");
    expect(JSON.stringify(dto)).not.toContain("inq_secret");
  });

  it("hides neighborhood and photo when privacy toggles are off", () => {
    const dto = toPublicUserDto({ ...baseUser, showNeighborhood: false, showPhoto: false });
    expect(dto.neighborhood).toBeNull();
    expect(dto.avatarId).toBeNull();
    expect(dto.locationLabel).toBe("Mumbai · Within 5 km");
  });
});

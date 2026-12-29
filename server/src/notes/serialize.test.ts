import { describe, expect, it } from "vitest";
import { serializeNote } from "./serialize.js";

const author = {
  id: "user_1",
  firebaseUid: "clerk-secret",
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

const note = {
  id: "note_1",
  authorId: "user_1",
  title: "Evening yoga",
  description: "A quiet group sit",
  interestTags: ["Yoga"],
  mode: "IN_PERSON" as const,
  city: "Mumbai",
  scheduledFor: new Date("2026-12-31T12:00:00.000Z"),
  status: "FILLED" as const,
  isHostedEvent: true,
  hostLabel: "megha.notes",
  venueArea: "Andheri, Mumbai",
  exactVenue: "Hidden studio 12",
  createdAt: new Date(),
  expiresAt: new Date(Date.now() + 36e5),
  author,
  joins: [{ noteId: "note_1", userId: "user_1", createdAt: new Date(), user: author }],
  lounge: { id: "lounge_1", videoLink: "https://video.example/secret" },
};

describe("note serialization", () => {
  it("hides the exact venue and video link from non-members", () => {
    const dto = serializeNote(note, "someone-else");
    expect(dto.exactVenue).toBeNull();
    expect(dto.lounge?.videoLink).toBeNull();
    expect(JSON.stringify(dto)).not.toContain("Hidden studio 12");
    expect(JSON.stringify(dto)).not.toContain("https://video.example/secret");
    expect(JSON.stringify(dto)).not.toContain("clerk-secret");
    expect(JSON.stringify(dto)).not.toContain("inq_secret");
  });

  it("shows the exact venue only to a filled-lounge member", () => {
    const dto = serializeNote(note, "user_1");
    expect(dto.exactVenue).toBe("Hidden studio 12");
    expect(dto.lounge?.videoLink).toBe("https://video.example/secret");
  });
});

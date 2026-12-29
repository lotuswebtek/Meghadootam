import { describe, expect, it } from "vitest";
import { normalizeMessageBody } from "./messageBody.js";
import { serializeMessage } from "./serializeMessage.js";

describe("chat message body", () => {
  it("rejects empty and oversized messages", () => {
    expect(normalizeMessageBody("   ").ok).toBe(false);
    expect(normalizeMessageBody("a".repeat(1001)).ok).toBe(false);
    expect(normalizeMessageBody("Hello circle")).toEqual({ ok: true, body: "Hello circle" });
  });
});

describe("serialized chat sender", () => {
  it("returns only the public handle fields", () => {
    const payload = serializeMessage({
      id: "msg_1",
      body: "See you in the lounge",
      masked: false,
      createdAt: new Date("2026-12-30T00:00:00.000Z"),
      loungeId: "lounge_1",
      sender: {
        id: "user_1",
        firebaseUid: "clerk-secret",
        displayHandle: "megha.notes",
        gender: "WOMAN",
        city: "Mumbai",
        neighborhood: "Andheri",
        avatarId: "megha",
        interestTags: ["Yoga"],
        verificationStatus: "VERIFIED",
        onboardingComplete: true,
        role: "MEMBER",
        showNeighborhood: true,
        showPhoto: true,
        connectionPolicy: "SHARED_LOUNGE",
        personaInquiryId: "inq_secret",
        verifiedCity: "Mumbai",
        suspendedAt: null,
        notifyJoins: true,
        notifyLounge: true,
        notifyConnections: true,
        notifyReminders: true,
        createdAt: new Date(),
      },
    });

    const text = JSON.stringify(payload);
    expect(payload.sender.handle).toBe("megha.notes");
    expect(text).not.toContain("clerk-secret");
    expect(text).not.toContain("inq_secret");
    expect(text).not.toContain("legalName");
    expect(text).not.toContain("email");
    expect(text).not.toContain("phone");
  });
});

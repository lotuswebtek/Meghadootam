import { describe, expect, it } from "vitest";
import { canReadDirectMessages, canReadLounge, canRequestConnection } from "./connections.js";

describe("direct connection rules", () => {
  it("refuses a request without a shared filled lounge", () => {
    const decision = canRequestConnection({
      requesterId: "a",
      recipientId: "b",
      sharedFilledLounge: false,
      blocked: false,
      recipientPolicy: "SHARED_LOUNGE",
    });
    expect(decision.ok).toBe(false);
    if (!decision.ok) expect(decision.code).toBe("NO_SHARED_LOUNGE");
  });

  it("refuses a request after a block", () => {
    const decision = canRequestConnection({
      requesterId: "a",
      recipientId: "b",
      sharedFilledLounge: true,
      blocked: true,
      recipientPolicy: "SHARED_LOUNGE",
    });
    expect(decision.ok).toBe(false);
    if (!decision.ok) expect(decision.code).toBe("BLOCKED");
  });

  it("keeps DMs closed until both people opt in", () => {
    const decision = canReadDirectMessages({
      status: "PENDING",
      requesterAccepted: true,
      recipientAccepted: false,
      blocked: false,
      isParticipant: true,
    });
    expect(decision.ok).toBe(false);
    if (!decision.ok) expect(decision.code).toBe("NOT_MUTUAL");
  });

  it("closes DMs after a block", () => {
    const decision = canReadDirectMessages({
      status: "ACCEPTED",
      requesterAccepted: true,
      recipientAccepted: true,
      blocked: true,
      isParticipant: true,
    });
    expect(decision.ok).toBe(false);
    if (!decision.ok) expect(decision.code).toBe("BLOCKED");
  });

  it("hides other people's lounges", () => {
    const decision = canReadLounge(false);
    expect(decision.ok).toBe(false);
    if (!decision.ok) expect(decision.code).toBe("FORBIDDEN");
  });

  it("lets a lounge member read that lounge", () => {
    expect(canReadLounge(true).ok).toBe(true);
  });

  it("opens DMs only after both people accept", () => {
    const decision = canReadDirectMessages({
      status: "ACCEPTED",
      requesterAccepted: true,
      recipientAccepted: true,
      blocked: false,
      isParticipant: true,
    });
    expect(decision.ok).toBe(true);
  });

  it("refuses a stranger reading someone else's direct chat", () => {
    const decision = canReadDirectMessages({
      status: "ACCEPTED",
      requesterAccepted: true,
      recipientAccepted: true,
      blocked: false,
      isParticipant: false,
    });
    expect(decision.ok).toBe(false);
    if (!decision.ok) expect(decision.code).toBe("FORBIDDEN");
  });
});

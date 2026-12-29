import { describe, expect, it } from "vitest";
import { createVideoProvider, StubVideoProvider } from "./StubVideoProvider.js";

describe("video provider stub", () => {
  it("returns a placeholder meeting link", async () => {
    const meeting = await new StubVideoProvider().createMeeting({
      title: "Evening kirtan",
      startTime: new Date("2026-12-29T18:00:00.000Z"),
      durationMinutes: 90,
      loungeId: "lounge_1",
    });

    expect(meeting.provider).toBe("stub");
    expect(meeting.externalId).toBe("stub-lounge_1");
    expect(meeting.joinUrl).toContain("lounge_1");
  });

  it("falls back to the stub when Zoom or Jitsi is selected", () => {
    process.env.VIDEO_PROVIDER = "zoom";
    expect(createVideoProvider()).toBeInstanceOf(StubVideoProvider);
    process.env.VIDEO_PROVIDER = "stub";
  });
});

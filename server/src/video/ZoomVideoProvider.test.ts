import { afterEach, describe, expect, it, vi } from "vitest";
import { createVideoProvider, StubVideoProvider } from "./StubVideoProvider.js";
import { resetZoomTokenCache, ZoomVideoProvider } from "./ZoomVideoProvider.js";

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
  resetZoomTokenCache();
  vi.unstubAllGlobals();
});

describe("Zoom video provider", () => {
  it("creates a Zoom meeting when the account keys are present", async () => {
    process.env.ZOOM_ACCOUNT_ID = "acct";
    process.env.ZOOM_CLIENT_ID = "client";
    process.env.ZOOM_CLIENT_SECRET = "secret";
    process.env.ZOOM_HOST_USER_ID = "host@example.com";

    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes("/oauth/token")) {
        return new Response(JSON.stringify({ access_token: "token-1", expires_in: 3600 }), { status: 200 });
      }
      return new Response(JSON.stringify({ id: 987654321, join_url: "https://zoom.us/j/987654321" }), { status: 201 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const meeting = await new ZoomVideoProvider().createMeeting({
      title: "Evening kirtan",
      startTime: new Date("2026-12-31T18:00:00.000Z"),
      durationMinutes: 90,
      loungeId: "lounge_1",
    });

    expect(meeting).toEqual({
      joinUrl: "https://zoom.us/j/987654321",
      provider: "zoom",
      externalId: "987654321",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("uses Zoom when VIDEO_PROVIDER=zoom and the keys exist", () => {
    process.env.VIDEO_PROVIDER = "zoom";
    process.env.ZOOM_ACCOUNT_ID = "acct";
    process.env.ZOOM_CLIENT_ID = "client";
    process.env.ZOOM_CLIENT_SECRET = "secret";
    process.env.ZOOM_HOST_USER_ID = "host@example.com";
    expect(createVideoProvider()).toBeInstanceOf(ZoomVideoProvider);
  });

  it("falls back to the stub when Zoom is selected without keys", () => {
    process.env.VIDEO_PROVIDER = "zoom";
    delete process.env.ZOOM_ACCOUNT_ID;
    delete process.env.ZOOM_CLIENT_ID;
    delete process.env.ZOOM_CLIENT_SECRET;
    delete process.env.ZOOM_HOST_USER_ID;
    expect(createVideoProvider()).toBeInstanceOf(StubVideoProvider);
  });
});

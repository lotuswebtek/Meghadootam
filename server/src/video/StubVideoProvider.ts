import type { CreateMeetingInput, MeetingResult, VideoProvider } from "./VideoProvider.js";
import { ZoomVideoProvider, zoomConfigured } from "./ZoomVideoProvider.js";

/**
 * Placeholder until Zoom keys are added.
 * Jitsi would need: a hosted domain or self-hosted Jitsi, room naming, and optional JWT.
 */
export class StubVideoProvider implements VideoProvider {
  async createMeeting(input: CreateMeetingInput): Promise<MeetingResult> {
    const externalId = `stub-${input.loungeId}`;
    const joinUrl = `https://meet.meghadootam.local/lounge/${input.loungeId}`;
    console.log("[StubVideoProvider] createMeeting", { ...input, joinUrl });
    return { joinUrl, provider: "stub", externalId };
  }

  async cancelMeeting(externalId: string): Promise<void> {
    console.log("[StubVideoProvider] cancelMeeting", externalId);
  }
}

export function createVideoProvider(): VideoProvider {
  const selected = process.env.VIDEO_PROVIDER ?? "stub";
  if (selected === "zoom") {
    if (zoomConfigured()) return new ZoomVideoProvider();
    console.warn("VIDEO_PROVIDER=zoom, but ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET, or ZOOM_HOST_USER_ID is missing. Using stub.");
    return new StubVideoProvider();
  }
  if (selected === "jitsi") {
    console.warn("VIDEO_PROVIDER=jitsi is not implemented yet. Jitsi needs a domain and room tokens. Using stub.");
  } else if (selected !== "stub") {
    console.warn(`VIDEO_PROVIDER=${selected} is unknown. Using stub.`);
  }
  return new StubVideoProvider();
}

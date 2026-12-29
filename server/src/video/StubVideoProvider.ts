import type { CreateMeetingInput, MeetingResult, VideoProvider } from "./VideoProvider.js";

/**
 * Placeholder until Zoom or Jitsi is chosen.
 * Zoom would need: account JWT/OAuth app, meeting create API, and webhook cleanup.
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
  if (selected === "zoom" || selected === "jitsi") {
    console.warn(
      `VIDEO_PROVIDER=${selected} is not implemented yet. Zoom needs an OAuth app and meeting API; Jitsi needs a domain and room tokens. Using stub.`,
    );
  } else if (selected !== "stub") {
    console.warn(`VIDEO_PROVIDER=${selected} is unknown. Using stub.`);
  }
  return new StubVideoProvider();
}

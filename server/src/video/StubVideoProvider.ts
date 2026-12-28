import type { CreateMeetingInput, MeetingResult, VideoProvider } from "./VideoProvider.js";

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
  if (selected !== "stub") {
    console.warn(`VIDEO_PROVIDER=${selected} is not implemented yet. Using stub.`);
  }
  return new StubVideoProvider();
}

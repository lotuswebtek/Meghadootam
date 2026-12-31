import type { CreateMeetingInput, MeetingResult, VideoProvider } from "./VideoProvider.js";

type ZoomToken = {
  accessToken: string;
  expiresAt: number;
};

type ZoomMeetingResponse = {
  id?: number | string;
  join_url?: string;
  message?: string;
};

let cachedToken: ZoomToken | null = null;

function zoomConfig() {
  return {
    accountId: process.env.ZOOM_ACCOUNT_ID?.trim() ?? "",
    clientId: process.env.ZOOM_CLIENT_ID?.trim() ?? "",
    clientSecret: process.env.ZOOM_CLIENT_SECRET?.trim() ?? "",
    hostUserId: process.env.ZOOM_HOST_USER_ID?.trim() ?? "",
  };
}

export function zoomConfigured() {
  const config = zoomConfig();
  return Boolean(config.accountId && config.clientId && config.clientSecret && config.hostUserId);
}

async function zoomAccessToken() {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 30_000) {
    return cachedToken.accessToken;
  }

  const config = zoomConfig();
  const basic = Buffer.from(`${config.clientId}:${config.clientSecret}`).toString("base64");
  const response = await fetch(
    `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(config.accountId)}`,
    {
      method: "POST",
      headers: { Authorization: `Basic ${basic}` },
    },
  );
  const body = (await response.json()) as { access_token?: string; expires_in?: number; reason?: string };
  if (!response.ok || !body.access_token) {
    throw new Error(body.reason || "Zoom could not issue an access token.");
  }

  cachedToken = {
    accessToken: body.access_token,
    expiresAt: Date.now() + Math.max(60, body.expires_in ?? 3500) * 1000,
  };
  return cachedToken.accessToken;
}

export class ZoomVideoProvider implements VideoProvider {
  async createMeeting(input: CreateMeetingInput): Promise<MeetingResult> {
    if (!zoomConfigured()) {
      throw new Error("Zoom is selected, but the Zoom account keys are missing.");
    }

    const token = await zoomAccessToken();
    const hostUserId = zoomConfig().hostUserId;
    const response = await fetch(`https://api.zoom.us/v2/users/${encodeURIComponent(hostUserId)}/meetings`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        topic: input.title.slice(0, 200),
        type: 2,
        start_time: input.startTime.toISOString(),
        duration: input.durationMinutes,
        timezone: "UTC",
        agenda: `Meghadootam lounge ${input.loungeId}`,
        settings: {
          join_before_host: true,
          waiting_room: false,
          mute_upon_entry: true,
          approval_type: 2,
          meeting_authentication: false,
        },
      }),
    });
    const body = (await response.json()) as ZoomMeetingResponse;
    if (!response.ok || !body.join_url || body.id == null) {
      throw new Error(body.message || "Zoom could not create this meeting.");
    }

    return {
      joinUrl: body.join_url,
      provider: "zoom",
      externalId: String(body.id),
    };
  }

  async cancelMeeting(externalId: string): Promise<void> {
    if (!zoomConfigured() || !externalId) return;
    const token = await zoomAccessToken();
    const response = await fetch(`https://api.zoom.us/v2/meetings/${encodeURIComponent(externalId)}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok && response.status !== 404) {
      throw new Error("Zoom could not cancel this meeting.");
    }
  }
}

export function resetZoomTokenCache() {
  cachedToken = null;
}

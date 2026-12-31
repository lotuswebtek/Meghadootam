const TOKEN_KEY = "meghadootam.token";

export type OwnUser = {
  id: string;
  handle: string;
  avatarId: string | null;
  interestTags: string[];
  verified: boolean;
  city: string | null;
  neighborhood: string | null;
  gender: "MAN" | "WOMAN" | null;
  verificationStatus: string;
  onboardingComplete: boolean;
  email: string | null;
  role?: "MEMBER" | "ADMIN";
  showNeighborhood?: boolean;
  showPhoto?: boolean;
  connectionPolicy?: "SHARED_LOUNGE" | "NOBODY";
  locationLabel?: string | null;
  notifyJoins?: boolean;
  notifyLounge?: boolean;
  notifyConnections?: boolean;
  notifyReminders?: boolean;
};

export type Note = {
  id: string;
  title: string;
  description: string;
  interestTags: string[];
  mode: "ONLINE" | "IN_PERSON";
  city: string | null;
  status: string;
  expiresAt: string;
  scheduledFor?: string | null;
  isHostedEvent?: boolean;
  hostLabel?: string | null;
  venueArea?: string | null;
  exactVenue?: string | null;
  author: { handle: string; verified: boolean; city: string | null };
  balance: { men: number; women: number; menQuota: number; womenQuota: number };
  joined: boolean;
};

export type Badge = {
  id: string;
  title: string;
  mode: "ONLINE" | "IN_PERSON";
  city: string | null;
  filledAt: string;
};

export type AppNotification = {
  id: string;
  kind: string;
  body: string;
  readAt: string | null;
  createdAt: string;
};

export type InstanceConfig = {
  appName: string;
  tagline: string;
  interestTags: string[];
  launchCities: string[];
};

export type PublicMember = {
  handle: string;
  avatarId: string | null;
  interestTags: string[];
  verified: boolean;
  city: string | null;
};

export type Lounge = {
  id: string;
  title: string;
  mode: "ONLINE" | "IN_PERSON";
  city: string | null;
  scheduledFor: string | null;
  videoLink: string;
  videoProvider?: string | null;
  createdAt: string;
  members: PublicMember[];
};

export type ChatMessage = {
  id: string;
  body: string;
  masked: boolean;
  createdAt: string;
  loungeId: string | null;
  connectionId: string | null;
  sender: PublicMember;
};

export type Connection = {
  id: string;
  status: "PENDING" | "ACCEPTED" | "ENDED";
  requesterAccepted: boolean;
  recipientAccepted: boolean;
  incoming: boolean;
  other: PublicMember;
};

let tokenProvider: () => Promise<string | null> = async () => localStorage.getItem(TOKEN_KEY);

export function setTokenProvider(provider: () => Promise<string | null>) {
  tokenProvider = provider;
}

export async function getToken() {
  return tokenProvider();
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");
  const token = await getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const apiBase = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, "") || "/api";
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);
  let response: Response;
  try {
    response = await fetch(`${apiBase}${path}`, { ...options, headers, signal: controller.signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("The community server took too long to answer.");
    }
    throw error;
  } finally {
    window.clearTimeout(timer);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Something went wrong.");
  }
  return data as T;
}

export const api = {
  config: () => request<InstanceConfig>("/config"),
  register: (email: string, password: string) =>
    request<{ token: string; user: OwnUser }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  login: (email: string, password: string) =>
    request<{ token: string; user: OwnUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  session: () => request<{ user: OwnUser }>("/auth/session", { method: "POST", body: "{}" }),
  me: () => request<OwnUser>("/me"),
  updateMe: (body: Record<string, unknown>) =>
    request<OwnUser>("/me", { method: "PATCH", body: JSON.stringify(body) }),
  feed: () => request<Note[]>("/notes/feed"),
  createNote: (body: Record<string, unknown>) =>
    request<Note>("/notes", { method: "POST", body: JSON.stringify(body) }),
  joinNote: (id: string) => request<Note & { filled?: boolean }>(`/notes/${id}/join`, { method: "POST" }),
  leaveNote: (id: string) => request<{ ok: boolean }>(`/notes/${id}/leave`, { method: "POST" }),
  contact: (body: { name: string; email: string; message: string }) =>
    request<{ ok: boolean }>("/contact", { method: "POST", body: JSON.stringify(body) }),
  lounges: () => request<Lounge[]>("/lounges"),
  lounge: (id: string) => request<Lounge>(`/lounges/${id}`),
  loungeMessages: (id: string) => request<{ messages: ChatMessage[]; nextCursor: string | null }>(`/lounges/${id}/messages`),
  sendLoungeMessage: (id: string, body: string) =>
    request<{ message: ChatMessage; warning: string | null }>(`/lounges/${id}/messages`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),
  connections: () => request<Connection[]>("/connections"),
  requestConnection: (handle: string) =>
    request<Connection>("/connections", { method: "POST", body: JSON.stringify({ handle }) }),
  acceptConnection: (id: string) => request<Connection>(`/connections/${id}/accept`, { method: "POST" }),
  endConnection: (id: string) => request<{ ok: boolean }>(`/connections/${id}/end`, { method: "POST" }),
  connectionMessages: (id: string) =>
    request<{ messages: ChatMessage[]; nextCursor: string | null }>(`/connections/${id}/messages`),
  sendConnectionMessage: (id: string, body: string) =>
    request<{ message: ChatMessage; warning: string | null }>(`/connections/${id}/messages`, {
      method: "POST",
      body: JSON.stringify({ body }),
    }),
  verification: () =>
    request<{
      verificationStatus: string;
      verified: boolean;
      city: string | null;
      personaConfigured: boolean;
    }>("/verification"),
  startVerification: () =>
    request<{ mode: "sandbox" | "persona"; message?: string; inquiryId?: string; flowUrl?: string }>(
      "/verification/start",
      { method: "POST", body: "{}" },
    ),
  sandboxVerify: (city: string) =>
    request<{ verificationStatus: string; verified: boolean; city: string | null }>("/verification/sandbox", {
      method: "POST",
      body: JSON.stringify({ city }),
    }),
  blocks: () => request<Array<{ handle: string; userId: string }>>("/blocks"),
  blockHandle: (handle: string) =>
    request<{ ok: boolean }>(`/blocks/handle/${encodeURIComponent(handle)}`, { method: "POST" }),
  report: (body: {
    targetHandle?: string;
    loungeId?: string;
    category: string;
    details?: string;
    emergency?: boolean;
  }) => request<{ id: string; status: string }>("/reports", { method: "POST", body: JSON.stringify(body) }),
  adminReports: () =>
    request<
      Array<{
        id: string;
        category: string;
        details: string | null;
        emergency: boolean;
        status: string;
        reporterHandle: string;
        targetHandle: string | null;
      }>
    >("/admin/reports"),
  suspendHandle: (handle: string) =>
    request<{ ok: boolean; handle: string }>(`/admin/handles/${encodeURIComponent(handle)}/suspend`, {
      method: "POST",
    }),
  events: (query = "") => request<Note[]>(`/events${query}`),
  badges: () => request<Badge[]>("/me/badges"),
  notifications: () => request<AppNotification[]>("/notifications"),
  readNotification: (id: string) => request<{ ok: boolean }>(`/notifications/${id}/read`, { method: "POST" }),
  deleteMe: () => request<{ ok: boolean }>("/me", { method: "DELETE" }),
};

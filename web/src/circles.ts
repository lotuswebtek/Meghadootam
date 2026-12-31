import { api, type ChatMessage, type Connection, type Lounge, type PublicMember } from "./api";
import { reportButton } from "./safety";
import { chatSocket, connectChat } from "./socket";
import { emptyState, escapeHtml, skeletonList } from "./ui";

export type CirclesTab = "lounges" | "connections";

export type CirclesState = {
  tab: CirclesTab;
  lounges: Lounge[];
  connections: Connection[];
  openLoungeId: string | null;
  openConnectionId: string | null;
  messages: ChatMessage[];
  typing: string;
  warning: string;
  handleDraft: string;
  loadingChat: boolean;
};

export function emptyCircles(): CirclesState {
  return {
    tab: "lounges",
    lounges: [],
    connections: [],
    openLoungeId: null,
    openConnectionId: null,
    messages: [],
    typing: "",
    warning: "",
    handleDraft: "",
    loadingChat: false,
  };
}

function avatarGlyph(id: string | null) {
  const glyphs: Record<string, string> = {
    megha: "मे",
    diya: "दी",
    veer: "वी",
    ira: "इ",
    kabir: "क",
    tara: "ता",
    om: "ॐ",
    neel: "नी",
    asha: "आ",
    raga: "रा",
    dev: "दे",
    mira: "मी",
  };
  return glyphs[id ?? ""] ?? "मे";
}

function memberChip(member: PublicMember, loungeId = "", ownHandle = "") {
  return `<span class="member-chip"><span class="avatar sm">${avatarGlyph(member.avatarId)}</span>${escapeHtml(member.handle)}${
    member.verified ? ` <span class="verified">Verified</span>` : ""
  }${member.handle === ownHandle ? "" : reportButton(member.handle, loungeId)}</span>`;
}

function videoLabel(lounge: Lounge) {
  return lounge.videoProvider === "zoom" || lounge.videoLink.includes("zoom.us") ? "Join Zoom" : "Join video";
}

function meetupTimer(lounge: Lounge) {
  const target = lounge.scheduledFor ? new Date(lounge.scheduledFor) : null;
  if (!target) return "Lounge open · video room ready";
  const diff = target.getTime() - Date.now();
  if (diff <= 0) return "Meetup time has arrived";
  const hours = Math.floor(diff / 36e5);
  const minutes = Math.floor((diff % 36e5) / 6e4);
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h until meetup`;
  return `${hours}h ${minutes}m until meetup`;
}

function chatPanel(circles: CirclesState, ownHandle: string) {
  const lounge = circles.lounges.find((item) => item.id === circles.openLoungeId);
  const connection = circles.connections.find((item) => item.id === circles.openConnectionId);
  if (!lounge && !connection) return "";

  const title = lounge?.title ?? connection?.other.handle ?? "Chat";
  return `
    <section class="chat-panel card">
      <div class="card-top">
        <div>
          <p class="eyebrow">${lounge ? "Group lounge" : "Direct connection"}</p>
          <h3>${escapeHtml(title)}</h3>
        </div>
        <button class="ghost-btn" id="closeChat" type="button">Back</button>
      </div>
      ${
        lounge
          ? `<p class="muted">${meetupTimer(lounge)}</p>
             <div class="member-row">${lounge.members.map((member) => memberChip(member, lounge.id, ownHandle)).join("")}</div>
             <a class="note-btn compact" href="${escapeHtml(lounge.videoLink)}" target="_blank" rel="noreferrer">${videoLabel(lounge)}</a>
             <button class="ghost-btn" data-report-handle="" data-report-lounge="${lounge.id}" type="button">Report this lounge</button>`
          : `<p class="muted">Direct messages stay open only while both people opt in.</p>
             ${connection ? reportButton(connection.other.handle) : ""}`
      }
      <div class="chat-log" id="chatLog">
        ${
          circles.loadingChat
            ? skeletonList(2)
            : circles.messages.length
            ? circles.messages
                .map(
                  (message) => `
              <article class="chat-bubble ${message.sender.handle === ownHandle ? "mine" : ""}">
                <strong>${escapeHtml(message.sender.handle)}${message.sender.verified ? ` <span class="verified">Verified</span>` : ""}</strong>
                <p>${escapeHtml(message.body)}</p>
                ${message.sender.handle === ownHandle ? "" : reportButton(message.sender.handle, lounge?.id ?? "")}
              </article>`,
                )
                .join("")
            : emptyState("Lounge chat", "No messages yet. Say hello to the circle.")
        }
      </div>
      ${circles.typing ? `<p class="muted">${escapeHtml(circles.typing)} is typing…</p>` : ""}
      ${circles.warning ? `<p class="notice">${escapeHtml(circles.warning)}</p>` : ""}
      <form id="chatForm" class="chat-form">
        <input name="body" maxlength="1000" placeholder="Write to the circle" autocomplete="off" />
        <button class="note-btn" type="submit">Send</button>
      </form>
    </section>
  `;
}

export function circlesView(circles: CirclesState, ownHandle: string, loading = false) {
  if (circles.openLoungeId || circles.openConnectionId) {
    return chatPanel(circles, ownHandle);
  }

  return `
    <div class="chip-row">
      <button class="chip ${circles.tab === "lounges" ? "active" : ""}" data-circles-tab="lounges" type="button">Group Lounges</button>
      <button class="chip ${circles.tab === "connections" ? "active" : ""}" data-circles-tab="connections" type="button">Direct Connections</button>
    </div>
    ${
      circles.tab === "lounges"
        ? loading
          ? skeletonList()
          : `<div class="feed">
            ${
              circles.lounges.length
                ? circles.lounges
                    .map(
                      (lounge) => `
                  <article class="card drift-card">
                    <div class="card-top">
                      <span class="pill">${lounge.mode === "ONLINE" ? "Online" : escapeHtml(lounge.city ?? "In person")}</span>
                      <span class="muted">${meetupTimer(lounge)}</span>
                    </div>
                    <h3>${escapeHtml(lounge.title)}</h3>
                    <div class="member-row">${lounge.members.map((member) => memberChip(member, lounge.id, ownHandle)).join("")}</div>
                    <div class="row">
                      <button class="note-btn" data-open-lounge="${lounge.id}" type="button">Open lounge</button>
                      <a class="ghost-btn" href="${escapeHtml(lounge.videoLink)}" target="_blank" rel="noreferrer">${videoLabel(lounge)}</a>
                      <button class="ghost-btn" data-report-handle="" data-report-lounge="${lounge.id}" type="button">Report lounge</button>
                    </div>
                  </article>`,
                    )
                    .join("")
                : emptyState("Group lounges", "Group lounges appear here after a cloud reaches 3 men and 3 women.")
            }
          </div>`
        : `<form id="connectForm" class="panel">
            <label>Ask to connect with a handle from a shared lounge
              <input name="handle" minlength="3" maxlength="24" placeholder="megha.notes" value="${escapeHtml(circles.handleDraft)}" />
            </label>
            <button class="note-btn" type="submit">Send request</button>
          </form>
          ${
            loading
              ? skeletonList()
              : `<div class="feed">
            ${
              circles.connections.length
                ? circles.connections
                    .map(
                      (connection) => `
                  <article class="card">
                    <div class="card-top">
                      ${memberChip(connection.other, "", ownHandle)}
                      <span class="pill">${connection.status === "ACCEPTED" ? "Connected" : connection.incoming ? "Wants to connect" : "Waiting"}</span>
                    </div>
                    <div class="row">
                      ${reportButton(connection.other.handle)}
                      ${
                        connection.incoming
                          ? `<button class="note-btn" data-accept="${connection.id}" type="button">Accept</button>`
                          : ""
                      }
                      ${
                        connection.status === "ACCEPTED"
                          ? `<button class="note-btn" data-open-connection="${connection.id}" type="button">Open chat</button>`
                          : ""
                      }
                      <button class="ghost-btn" data-end="${connection.id}" type="button">End</button>
                    </div>
                  </article>`,
                    )
                    .join("")
                : emptyState("Direct connections", "Direct connections stay closed until both people opt in after a shared filled lounge.")
            }
          </div>`
          }`
    }
  `;
}

export async function loadCircles(circles: CirclesState) {
  const [lounges, connections] = await Promise.all([api.lounges(), api.connections()]);
  circles.lounges = lounges;
  circles.connections = connections;
}

export async function openLoungeChat(circles: CirclesState, loungeId: string) {
  circles.openLoungeId = loungeId;
  circles.openConnectionId = null;
  circles.warning = "";
  circles.typing = "";
  circles.loadingChat = true;
  circles.messages = [];
  try {
    const data = await api.loungeMessages(loungeId);
    circles.messages = data.messages;
    const socket = await connectChat();
    socket?.emit("lounge:join", loungeId);
  } finally {
    circles.loadingChat = false;
  }
}

export async function openConnectionChat(circles: CirclesState, connectionId: string) {
  circles.openConnectionId = connectionId;
  circles.openLoungeId = null;
  circles.warning = "";
  circles.typing = "";
  circles.loadingChat = true;
  circles.messages = [];
  try {
    const data = await api.connectionMessages(connectionId);
    circles.messages = data.messages;
    const socket = await connectChat();
    socket?.emit("connection:join", connectionId);
  } finally {
    circles.loadingChat = false;
  }
}

export function bindCircles(
  circles: CirclesState,
  rerender: () => void,
  setError: (message: string) => void,
) {
  document.querySelectorAll<HTMLButtonElement>("[data-circles-tab]").forEach((button) => {
    button.onclick = () => {
      circles.tab = button.dataset.circlesTab as CirclesTab;
      rerender();
    };
  });

  document.querySelectorAll<HTMLButtonElement>("[data-open-lounge]").forEach((button) => {
    button.onclick = async () => {
      try {
        const pending = openLoungeChat(circles, button.dataset.openLounge!);
        rerender();
        await pending;
        rerender();
      } catch (error) {
        setError(error instanceof Error ? error.message : "Could not open this lounge.");
      }
    };
  });

  document.querySelectorAll<HTMLButtonElement>("[data-open-connection]").forEach((button) => {
    button.onclick = async () => {
      try {
        const pending = openConnectionChat(circles, button.dataset.openConnection!);
        rerender();
        await pending;
        rerender();
      } catch (error) {
        setError(error instanceof Error ? error.message : "Could not open this chat.");
      }
    };
  });

  document.querySelectorAll<HTMLButtonElement>("[data-accept]").forEach((button) => {
    button.onclick = async () => {
      try {
        await api.acceptConnection(button.dataset.accept!);
        await loadCircles(circles);
        rerender();
      } catch (error) {
        setError(error instanceof Error ? error.message : "Could not accept that request.");
      }
    };
  });

  document.querySelectorAll<HTMLButtonElement>("[data-end]").forEach((button) => {
    button.onclick = async () => {
      try {
        await api.endConnection(button.dataset.end!);
        await loadCircles(circles);
        rerender();
      } catch (error) {
        setError(error instanceof Error ? error.message : "Could not end that connection.");
      }
    };
  });

  document.querySelector<HTMLFormElement>("#connectForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const handle = String(new FormData(form).get("handle") ?? "").trim();
    circles.handleDraft = handle;
    try {
      await api.requestConnection(handle);
      circles.handleDraft = "";
      await loadCircles(circles);
      rerender();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not send that request.");
    }
  });

  document.querySelector<HTMLButtonElement>("#closeChat")?.addEventListener("click", () => {
    circles.openLoungeId = null;
    circles.openConnectionId = null;
    circles.messages = [];
    circles.typing = "";
    circles.warning = "";
    rerender();
  });

  const chatForm = document.querySelector<HTMLFormElement>("#chatForm");
  const input = chatForm?.querySelector<HTMLInputElement>("input[name=body]");
  input?.addEventListener("input", () => {
    const socket = chatSocket();
    if (circles.openLoungeId) socket?.emit("typing", { loungeId: circles.openLoungeId });
    if (circles.openConnectionId) socket?.emit("typing", { connectionId: circles.openConnectionId });
  });

  chatForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const body = String(new FormData(chatForm).get("body") ?? "").trim();
    if (!body) return;
    const socket = chatSocket();
    try {
      if (socket?.connected) {
        socket.emit("message:send", {
          loungeId: circles.openLoungeId ?? undefined,
          connectionId: circles.openConnectionId ?? undefined,
          body,
        });
      } else if (circles.openLoungeId) {
        const saved = await api.sendLoungeMessage(circles.openLoungeId, body);
        circles.messages.push(saved.message);
        circles.warning = saved.warning ?? "";
      } else if (circles.openConnectionId) {
        const saved = await api.sendConnectionMessage(circles.openConnectionId, body);
        circles.messages.push(saved.message);
        circles.warning = saved.warning ?? "";
      }
      chatForm.reset();
      if (!socket?.connected) rerender();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not send that message.");
    }
  });
}

const boundSockets = new WeakSet<object>();

export function listenForChat(circles: CirclesState, rerender: () => void, onLoungeReady?: () => void) {
  const socket = chatSocket();
  if (!socket || boundSockets.has(socket)) return;
  boundSockets.add(socket);
  socket.on("message:new", (message: ChatMessage) => {
    const inOpenLounge = Boolean(circles.openLoungeId && message.loungeId === circles.openLoungeId);
    const inOpenConnection = Boolean(circles.openConnectionId && message.connectionId === circles.openConnectionId);
    if (!inOpenLounge && !inOpenConnection) return;
    if (circles.messages.some((item) => item.id === message.id)) return;
    circles.messages.push(message);
    circles.typing = "";
    rerender();
  });
  socket.on("typing", (payload: { handle?: string; loungeId?: string; connectionId?: string }) => {
    if (payload.loungeId && payload.loungeId !== circles.openLoungeId) return;
    if (payload.connectionId && payload.connectionId !== circles.openConnectionId) return;
    circles.typing = payload.handle ?? "Someone";
    rerender();
  });
  socket.on("message:masked", (payload: { reason?: string }) => {
    circles.warning = payload.reason ?? "Private details were hidden.";
    rerender();
  });
  socket.on("error:message", (payload: { error?: string }) => {
    circles.warning = payload.error ?? "Could not send that message.";
    rerender();
  });
  socket.on("lounge:ready", async () => {
    await loadCircles(circles);
    onLoungeReady?.();
    rerender();
  });
}

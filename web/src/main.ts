import "./styles.css";
import {
  api,
  setToken,
  setTokenProvider,
  type AppNotification,
  type Badge,
  type InstanceConfig,
  type Note,
  type OwnUser,
} from "./api";
import { clerk, clerkConfigured, clerkIsReady, clerkToken, loadClerk, setClerkAppNavigate } from "./clerk";
import {
  avatarMarkup,
  bindPublicChrome,
  pageFromPath,
  pathForPage,
  publicSiteView,
  type MemberChrome,
  type PublicPage,
} from "./marketing";
import {
  bindCircles,
  circlesView,
  emptyCircles,
  listenForChat,
  loadCircles,
} from "./circles";
import { connectChat, disconnectChat } from "./socket";
import {
  bindReportDialog,
  bindSafety,
  emptySafety,
  loadSafety,
  reportButton,
  reportDialogHtml,
  safetyView as renderSafetyView,
} from "./safety";
import { emptyEvents, eventDialogHtml, eventsView, type EventsState } from "./events";
import { celebrationHtml, emptyState, escapeHtml, skeletonList } from "./ui";
import { initSentry } from "./sentry";

const AVATARS = [
  { id: "megha", glyph: "मे", color: "#3B4A6B" },
  { id: "diya", glyph: "दी", color: "#D96B43" },
  { id: "veer", glyph: "वी", color: "#4A7C59" },
  { id: "ira", glyph: "इ", color: "#6B5B95" },
  { id: "kabir", glyph: "क", color: "#2F6F8F" },
  { id: "tara", glyph: "ता", color: "#B85C38" },
  { id: "om", glyph: "ॐ", color: "#3B4A6B" },
  { id: "neel", glyph: "नी", color: "#4A7C59" },
  { id: "asha", glyph: "आ", color: "#D96B43" },
  { id: "raga", glyph: "रा", color: "#8A5A44" },
  { id: "dev", glyph: "दे", color: "#2F6F8F" },
  { id: "mira", glyph: "मी", color: "#6B5B95" },
];

type Tab = "home" | "community" | "lounges" | "safety" | "profile";

const state = {
  theme: (localStorage.getItem("meghadootam.theme") as "light" | "dark" | null) ?? "light",
  tab: "home" as Tab,
  publicPage: pageFromPath(window.location.pathname),
  authMode: "login" as "login" | "register",
  user: null as OwnUser | null,
  config: null as InstanceConfig | null,
  notes: [] as Note[],
  filter: "All",
  error: "",
  notice: "",
  loading: false,
  circles: emptyCircles(),
  safety: emptySafety(),
  clerkSignedIn: false,
  authChecked: false,
  events: emptyEvents(),
  badges: [] as Badge[],
  notifications: [] as AppNotification[],
  showNotifications: false,
  listLoading: false,
  celebrate: false,
};

const app = document.querySelector<HTMLDivElement>("#app")!;
let clerkListenerBound = false;
let clerkMount: HTMLDivElement | null = null;
let mountedAuthKind: "signin" | "signup" | null = null;
let clerkMountTimer = 0;

function applyTheme() {
  document.documentElement.setAttribute("data-theme", state.theme);
  localStorage.setItem("meghadootam.theme", state.theme);
}

function avatarFor(id: string | null) {
  return AVATARS.find((item) => item.id === id) ?? AVATARS[0];
}

function hoursLeft(expiresAt: string) {
  return Math.max(0, Math.round((new Date(expiresAt).getTime() - Date.now()) / 36e5));
}

function greetingLabel() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function memberPhotoChrome(): MemberChrome {
  const avatar = avatarFor(state.user?.avatarId ?? null);
  return {
    signedIn: true,
    handle: state.user?.handle ?? clerk?.user?.username ?? clerk?.user?.firstName ?? "member",
    photoUrl: clerk?.user?.imageUrl ?? null,
    glyph: avatar.glyph,
    color: avatar.color,
  };
}

function profilePhotoControl() {
  const chrome = memberPhotoChrome();
  return `
    <label class="hub-photo">
      <input class="photo-upload" type="file" accept="image/png,image/jpeg,image/webp,image/gif" />
      ${avatarMarkup(chrome, "lg")}
      <span>${chrome.photoUrl ? "Change photo" : "Add photo"}</span>
    </label>
  `;
}

async function boot() {
  initSentry();
  applyTheme();
  setTokenProvider(clerkToken);
  setClerkAppNavigate((to, replace) => {
    const path = to.split("?")[0]?.split("#")[0] || "/";
    const nextPage = pageFromPath(path);
    const samePage = nextPage === state.publicPage && isMemberPath(path) === isMemberPath();
    state.publicPage = nextPage;
    if (replace) history.replaceState({}, "", to);
    else history.pushState({}, "", to);
    if (!samePage) render();
  });
  window.addEventListener("popstate", () => {
    state.publicPage = pageFromPath(window.location.pathname);
    render();
  });
  render();
  if (!clerkConfigured()) {
    state.error = "Sign-in is not configured on this site.";
  }
  const configPromise = api.config().catch(() => null);
  let client = null;
  try {
    client = await loadClerk();
  } catch (error) {
    state.error = error instanceof Error ? error.message : "Could not load Clerk.";
  }
  state.config = await configPromise;
  state.publicPage = pageFromPath(window.location.pathname);
  state.authChecked = true;
  state.clerkSignedIn = Boolean(client?.user);
  if (client?.user) {
    await openMemberSession();
    if (state.publicPage === "signin" || state.publicPage === "signup") {
      state.tab = "home";
      state.publicPage = "home";
      history.replaceState({}, "", "/hub");
    }
  }
  render();
}

function isMemberPath(pathname = window.location.pathname) {
  const path = pathname.replace(/\/$/, "") || "/";
  return path === "/hub" || path.startsWith("/hub/");
}

function openMemberPath() {
  if (!isMemberPath()) history.pushState({}, "", "/hub");
  state.publicPage = "home";
}

function memberChrome(): MemberChrome | null {
  if (!state.clerkSignedIn && !state.user && !clerk?.user) return null;
  const avatar = avatarFor(state.user?.avatarId ?? null);
  return {
    signedIn: true,
    handle: state.user?.handle ?? clerk?.user?.username ?? clerk?.user?.firstName ?? "member",
    photoUrl: clerk?.user?.imageUrl ?? null,
    glyph: avatar.glyph,
    color: avatar.color,
  };
}

async function openMemberSession() {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    try {
      const token = await clerkToken();
      if (!token) throw new Error("Waiting for your sign-in session.");
      const session = await api.session();
      state.user = session.user;
      state.clerkSignedIn = true;
      state.error = "";
      if (state.user.onboardingComplete) {
        state.listLoading = true;
        await loadFeed();
        await openCommunitySession();
        await loadEvents();
        await loadCircles(state.circles).catch(() => undefined);
        await loadNotifications();
        state.listLoading = false;
        if (state.tab === "safety") {
          await loadSafety(state.safety).catch(() => undefined);
        }
        if (state.tab === "profile") {
          state.badges = await api.badges().catch(() => []);
        }
      }
      return;
    } catch (error) {
      state.listLoading = false;
      state.error = error instanceof Error ? error.message : "Could not open your Clerk session.";
      await new Promise((resolve) => window.setTimeout(resolve, 400));
    }
  }
}

async function loadEvents() {
  const params = new URLSearchParams();
  if (state.events.mode !== "ALL") params.set("mode", state.events.mode);
  if (state.events.tag !== "All") params.set("tag", state.events.tag);
  if (state.events.date) params.set("date", state.events.date);
  const query = params.toString() ? `?${params.toString()}` : "";
  state.events.items = await api.events(query);
}

async function loadNotifications() {
  state.notifications = await api.notifications().catch(() => []);
}

async function enterCommunity(tab: Tab) {
  if (!state.user) await openMemberSession();
  state.tab = tab;
  state.notice = "";
  openMemberPath();
  if (!state.user) {
    render();
    return;
  }
  if (tab === "safety") {
    try {
      state.user = await api.me();
      await loadSafety(state.safety);
    } catch (error) {
      state.error = error instanceof Error ? error.message : "Could not open Safety.";
    }
  }
  if (tab === "lounges") {
    await loadCircles(state.circles).catch(() => undefined);
  }
  if (tab === "community") {
    await loadEvents().catch(() => undefined);
  }
  if (tab === "profile") {
    state.badges = await api.badges().catch(() => []);
  }
  render();
}

async function signOutMember() {
  setToken(null);
  state.user = null;
  state.clerkSignedIn = false;
  disconnectChat();
  state.circles = emptyCircles();
  state.safety = emptySafety();
  await clerk?.signOut();
  state.publicPage = "home";
  history.pushState({}, "", "/");
  render();
}

async function loadFeed() {
  try {
    state.notes = await api.feed();
  } catch (error) {
    state.notes = [];
    state.error = error instanceof Error ? error.message : "Could not load Cloud Notes.";
  }
}

async function openCommunitySession() {
  await connectChat();
  listenForChat(
    state.circles,
    () => {
      if (state.tab === "lounges") render();
    },
    () => {
      state.celebrate = true;
      render();
    },
  );
  try {
    await loadCircles(state.circles);
  } catch {
    // Circles stay empty until the member opens that page again.
  }
}

function signedInNow() {
  return Boolean(state.user || state.clerkSignedIn || clerk?.user);
}

function isAuthPage(page = state.publicPage) {
  return page === "signin" || page === "signup";
}

function goPublic(page: PublicPage) {
  if (signedInNow() && isAuthPage(page)) {
    state.tab = "home";
    state.publicPage = "home";
    state.notice = "";
    state.error = "";
    history.replaceState({}, "", "/hub");
    window.scrollTo({ top: 0, behavior: "smooth" });
    render();
    return;
  }
  state.publicPage = page;
  state.notice = "";
  if (page !== "signin" && page !== "signup") state.error = "";
  history.pushState({}, "", pathForPage(page));
  window.scrollTo({ top: 0, behavior: "smooth" });
  render();
}

function openingCommunityView() {
  const signedIn = signedInNow();
  return `
    <div class="member-frame">
      ${signedIn ? memberHeader() : ""}
      <div class="onboard">
        <p class="eyebrow">${signedIn ? "Signed in" : "Meghadootam"}</p>
        <h1>${signedIn ? "Opening your community…" : "Opening…"}</h1>
        <p class="lede">${
          signedIn
            ? "Cloud Hub, events, lounges, verification, and your profile are inside the member app."
            : "Checking your sign-in, then opening the right page."
        }</p>
        ${state.error ? `<p class="error">${state.error}</p>` : ""}
        ${signedIn ? `<button class="note-btn" id="retrySession" type="button">Open Cloud Hub</button>` : ""}
      </div>
    </div>
  `;
}

function currentAuthKind() {
  if (state.user) return null;
  if (state.publicPage === "signin" || state.publicPage === "signup") return state.publicPage;
  return null;
}

function clerkBoxMounted() {
  return Boolean(
    clerkMount &&
      document.contains(clerkMount) &&
      clerkMount.childElementCount > 0 &&
      mountedAuthKind &&
      mountedAuthKind === currentAuthKind(),
  );
}

function render() {
  applyTheme();
  if (signedInNow() && isAuthPage() && !isMemberPath()) {
    state.tab = "home";
    state.publicPage = "home";
    history.replaceState({}, "", "/hub");
  }
  const keepClerkBox = clerkBoxMounted();
  if (!keepClerkBox) unmountClerkAuth();
  if (!isMemberPath()) {
    if (isAuthPage() && clerkConfigured() && !state.authChecked) {
      app.innerHTML = openingCommunityView();
      return;
    }
    if (!keepClerkBox) {
      app.innerHTML = publicSiteView(
        state.publicPage,
        clerkConfigured() && clerkIsReady(),
        state.notice,
        state.error,
        memberChrome(),
      );
      bindPublic();
    }
    return;
  }
  if (!state.user) {
    if (!state.authChecked || signedInNow()) {
      app.innerHTML = openingCommunityView();
      if (signedInNow()) {
        bindMemberChrome();
        document.querySelector<HTMLButtonElement>("#retrySession")?.addEventListener("click", async () => {
          await openMemberSession();
          render();
        });
      }
      return;
    }
    state.publicPage = "signin";
    history.replaceState({}, "", "/sign-in");
    app.innerHTML = publicSiteView("signin", clerkConfigured() && clerkIsReady(), state.notice, state.error, null);
    bindPublic();
    return;
  }
  if (!state.user.onboardingComplete) {
    app.innerHTML = onboardingView();
    bindMemberChrome();
    bindOnboarding();
    return;
  }
  app.innerHTML = shellView();
  bindShell();
}

function publicMenuLinks() {
  const links: Array<[PublicPage, string]> = [
    ["home", "Home"],
    ["how", "How it works"],
    ["community", "Community"],
    ["safety", "Safety"],
    ["contact", "Contact"],
  ];
  return links
    .map(([id, label]) => `<a href="${pathForPage(id)}" data-page="${id}">${label}</a>`)
    .join("");
}

function memberHeader() {
  return `
    <header class="member-header">
      <button class="brand brand-btn" id="memberHome" type="button">
        <strong>Meghadootam</strong>
        <span>Powered by Smart Meetup</span>
      </button>
      <nav class="site-links member-site-links">${publicMenuLinks()}</nav>
      <div class="header-actions">
        <button class="ghost-btn notice-btn" id="noticeBtn" type="button" aria-label="Notifications">
          Notes${state.notifications.some((item) => !item.readAt) ? `<span class="dot"></span>` : ""}
        </button>
        <button class="avatar-btn" data-tab="profile" type="button" aria-label="Open profile">${avatarMarkup(
          memberChrome() ?? {
            signedIn: true,
            handle: state.user?.handle ?? "member",
            photoUrl: clerk?.user?.imageUrl ?? null,
            glyph: avatarFor(state.user?.avatarId ?? null).glyph,
            color: avatarFor(state.user?.avatarId ?? null).color,
          },
        )}</button>
        <button class="menu-btn hamburger" id="memberMenuBtn" type="button" aria-label="Open menu"><span></span><span></span><span></span></button>
      </div>
      <nav class="member-menu" id="memberMenu">
        ${publicMenuLinks()}
        <button class="note-btn compact" data-tab="safety" type="button">Verify identity</button>
        <button class="ghost-btn" id="themeToggle" type="button">Switch theme</button>
        <button class="ghost-btn" id="signOut" type="button">Sign out</button>
      </nav>
    </header>
  `;
}

function onboardingView() {
  const tags = state.config?.interestTags ?? [];
  const cities = state.config?.launchCities ?? [];
  return `
    <div class="member-frame">
    ${memberHeader()}
    <div class="onboard">
      <p class="eyebrow">First gathering</p>
      <h1>Choose how the community sees you</h1>
      <p class="lede">Your legal name, email, and phone stay private. Other members only see your handle.</p>
      <form id="onboardForm" class="panel">
        <label>Display handle<input name="displayHandle" required minlength="3" placeholder="megha.notes" value="${state.user?.handle ?? ""}" /></label>
        <label>Gender
          <select name="gender" required>
            <option value="">Needed for the 3 + 3 rule</option>
            <option value="MAN">Man</option>
            <option value="WOMAN">Woman</option>
          </select>
        </label>
        <label>City
          <select name="city" required>
            <option value="">Choose your city</option>
            ${cities.map((city) => `<option value="${city}">${city}</option>`).join("")}
          </select>
        </label>
        <fieldset>
          <legend>Vector avatar</legend>
          <div class="avatar-grid">
            ${AVATARS.map(
              (item) => `
              <label class="avatar-pick">
                <input type="radio" name="avatarId" value="${item.id}" ${item.id === "megha" ? "checked" : ""} />
                <span class="avatar" style="background:${item.color}">${item.glyph}</span>
              </label>`,
            ).join("")}
          </div>
        </fieldset>
        <fieldset>
          <legend>Interest tags</legend>
          <div class="chip-row wrap">
            ${tags.map((tag) => `<label class="chip"><input type="checkbox" name="tags" value="${tag}" /> ${tag}</label>`).join("")}
          </div>
        </fieldset>
        ${state.error ? `<p class="error">${state.error}</p>` : ""}
        <button class="primary-btn" type="submit">Enter the community</button>
      </form>
    </div>
    </div>
  `;
}

function shellView() {
  const titles: Record<Tab, [string, string]> = {
    home: ["Cloud Hub", "Notes drifting near you"],
    community: ["Community & Events", "Gather in groups of six"],
    lounges: ["Circles & Lounges", "After the cloud fills"],
    safety: ["Safety & Verification", "Trust, quietly held"],
    profile: ["Profile & Matrix", "Your public handle"],
  };

  return `
    <div class="shell">
      ${memberHeader()}
      <aside class="sidenav">
        <div class="side-brand">
          <span class="logo-cloud" aria-hidden="true"></span>
          <div>
            <strong>Cloud Hub</strong>
            <span>Your circle at a glance</span>
          </div>
        </div>
        ${navButtons()}
        <button class="note-btn" id="dropNoteSide" type="button">+ Drop Cloud Note</button>
        <button class="ghost-btn" id="themeToggleSide" type="button">Switch theme</button>
      </aside>
      <main class="main">
        ${
          state.tab === "home"
            ? ""
            : `<header class="topbar">
          <div>
            <p class="eyebrow">${titles[state.tab][0]}</p>
            <h2>${titles[state.tab][1]}</h2>
          </div>
          <button class="note-btn compact" id="dropNote" type="button">+ Drop Cloud Note</button>
        </header>`
        }
        ${state.notice ? `<p class="notice">${state.notice}</p>` : ""}
        ${state.error ? `<p class="error">${state.error}</p>` : ""}
        ${
          state.showNotifications
            ? `<article class="card">
                <p class="eyebrow">Notifications</p>
                ${
                  state.listLoading
                    ? skeletonList(2)
                    : state.notifications.length
                    ? state.notifications
                        .map(
                          (item) => `
                      <p class="${item.readAt ? "muted" : ""}">${escapeHtml(item.body)}
                        ${item.readAt ? "" : `<button class="ghost-btn" data-read="${item.id}" type="button">Mark read</button>`}
                      </p>`,
                        )
                        .join("")
                    : emptyState("Notifications", "No notes from the community yet.")
                }
              </article>`
            : ""
        }
        ${pageView()}
      </main>
      <nav class="tabbar">${navButtons()}</nav>
    </div>
    ${celebrationHtml(state.celebrate)}
    ${reportDialogHtml()}
    ${eventDialogHtml(state.config)}
    <dialog id="noteDialog">
      <form method="dialog" id="noteForm" class="panel">
        <h3>Drop a Cloud Note</h3>
        <label>Title<input name="title" required maxlength="80" /></label>
        <label>Invitation<textarea name="description" required maxlength="280"></textarea></label>
        <label>Mode
          <select name="mode">
            <option value="ONLINE">Online · worldwide</option>
            <option value="IN_PERSON">In person · same city</option>
          </select>
        </label>
        <fieldset>
          <legend>Interest tags</legend>
          <div class="chip-row wrap">
            ${(state.config?.interestTags ?? [])
              .map((tag) => `<label class="chip"><input type="checkbox" name="tags" value="${tag}" /> ${tag}</label>`)
              .join("")}
          </div>
        </fieldset>
        <div class="row">
          <button class="ghost-btn" value="cancel">Cancel</button>
          <button class="note-btn" value="submit">Release this note</button>
        </div>
      </form>
    </dialog>
  `;
}

function navButtons() {
  const items: Array<[Tab, string, string]> = [
    ["home", "☁", "Hub"],
    ["community", "◎", "Events"],
    ["lounges", "◌", "Circles"],
    ["safety", "⛨", "Safety"],
    ["profile", "☺", "Profile"],
  ];
  return items
    .map(
      ([id, icon, label]) =>
        `<button class="nav-btn ${state.tab === id ? "active" : ""}" data-tab="${id}" type="button"><span>${icon}</span>${label}</button>`,
    )
    .join("");
}

function pageView() {
  if (state.tab === "home") return homeView();
  if (state.tab === "community") return eventsView(state.events, state.config, state.user?.handle ?? "", state.listLoading);
  if (state.tab === "lounges") return loungesView();
  if (state.tab === "safety") return renderSafetyView(state.user, state.safety, state.config?.launchCities ?? [], state.listLoading);
  return profileView();
}

function homeView() {
  const notes = state.notes.filter(
    (note) => state.filter === "All" || note.interestTags.includes(state.filter),
  );
  const joined = state.notes.filter((note) => note.joined);
  const handle = escapeHtml(state.user?.handle ?? "friend");
  const city = escapeHtml(state.user?.city ?? "your city");
  const today = new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  return `
    <section class="hub-dash">
      <article class="hub-banner">
        ${profilePhotoControl()}
        <div class="hub-banner-copy">
          <p class="eyebrow">Cloud Hub</p>
          <h2>${greetingLabel()}, ${handle}</h2>
          <p>${today} · ${city}</p>
          <p class="hub-banner-lede">Drop a note, join a drifting cloud, and meet when 3 men and 3 women are ready.</p>
        </div>
        <button class="note-btn compact" id="dropNote" type="button">+ Drop Cloud Note</button>
      </article>
      <div class="hub-stats">
        <article class="hub-stat"><strong>${state.notes.length}</strong><span>Open clouds</span><small>Drifting near you</small></article>
        <article class="hub-stat"><strong>${joined.length}</strong><span>Joined</span><small>Circles you entered</small></article>
        <article class="hub-stat"><strong>${state.circles.lounges.length}</strong><span>Lounges</span><small>Filled groups</small></article>
        <article class="hub-stat"><strong>${state.user?.verified ? "Yes" : "Soon"}</strong><span>Verified</span><small>${
          state.user?.verified ? "Identity checked" : "Verify when ready"
        }</small></article>
      </div>
      <div class="hub-panels">
        <article class="card hub-panel">
          <div class="card-top">
            <h3>Drifting clouds</h3>
            <button class="ghost-btn compact-action" data-tab="community" type="button">See events</button>
          </div>
          ${
            state.listLoading
              ? skeletonList(2)
              : notes.length
                ? notes
                    .slice(0, 4)
                    .map(
                      (note) => `
                  <div class="hub-row">
                    <div>
                      <strong>${escapeHtml(note.title)}</strong>
                      <p class="muted">${note.mode === "ONLINE" ? "Online" : escapeHtml(note.city ?? "In person")} · ${hoursLeft(note.expiresAt)}h left</p>
                    </div>
                    <span class="pill">${note.balance.men + note.balance.women}/6</span>
                  </div>`,
                    )
                    .join("")
                : emptyState("Cloud Hub", "No clouds drifting yet — drop the first one.")
          }
        </article>
        <article class="card hub-panel">
          <div class="card-top">
            <h3>Circle progress</h3>
            <button class="ghost-btn compact-action" data-tab="lounges" type="button">Open circles</button>
          </div>
          ${
            joined.length
              ? joined
                  .slice(0, 4)
                  .map((note) => {
                    const filled = note.balance.men + note.balance.women;
                    return `
                  <div class="hub-progress">
                    <div class="card-top">
                      <strong>${escapeHtml(note.title)}</strong>
                      <span class="muted">${filled}/6</span>
                    </div>
                    <div class="meter"><span class="men" style="width:${(note.balance.men / 3) * 100}%"></span><span class="women" style="width:${(note.balance.women / 3) * 100}%"></span></div>
                    <p class="muted">${note.balance.men}/3 men · ${note.balance.women}/3 women</p>
                  </div>`;
                  })
                  .join("")
              : emptyState("Circle progress", "Join a cloud to watch the 3 + 3 meter fill.")
          }
        </article>
      </div>
    </section>
    <div class="chip-row">
      ${["All", ...(state.config?.interestTags ?? [])]
        .map((tag) => `<button class="chip ${state.filter === tag ? "active" : ""}" data-filter="${tag}">${tag}</button>`)
        .join("")}
    </div>
    ${
      state.listLoading
        ? skeletonList()
        : `<div class="feed">
      ${
        notes.length
          ? notes.map(noteCard).join("")
          : emptyState("Cloud Hub", "No clouds drifting yet — drop the first one.")
      }
    </div>`
    }
  `;
}

function noteCard(note: Note) {
  const total = note.balance.men + note.balance.women;
  return `
    <article class="card drift-card">
      <div class="card-top">
        <span class="pill">${note.mode === "ONLINE" ? "Online" : "In person"}</span>
        <span class="muted">${hoursLeft(note.expiresAt)}h left</span>
      </div>
      <h3>${escapeHtml(note.title)}</h3>
      <p class="muted">${escapeHtml(note.description)}</p>
      <p class="muted">${escapeHtml(note.city ?? "Worldwide")} · ${escapeHtml(note.author.handle)} ${
        note.author.verified ? `<span class="verified">Verified</span>` : ""
      }</p>
      <div class="chip-row">${note.interestTags.map((tag) => `<span class="chip">${escapeHtml(tag)}</span>`).join("")}</div>
      <div class="meter"><span class="men" style="width:${(note.balance.men / 3) * 100}%"></span><span class="women" style="width:${(note.balance.women / 3) * 100}%"></span></div>
      <p class="muted">${note.balance.men}/3 Men, ${note.balance.women}/3 Women · ${total}/6 joined</p>
      <div class="row">
        <button class="${note.joined ? "ghost-btn" : "note-btn"}" data-join="${note.id}" data-joined="${note.joined}">
          ${note.joined ? "Leave this cloud" : "Join this cloud"}
        </button>
        ${note.author.handle === state.user?.handle ? "" : reportButton(note.author.handle)}
      </div>
    </article>
  `;
}

function loungesView() {
  return circlesView(state.circles, state.user?.handle ?? "", state.listLoading);
}

function profileView() {
  const location = state.user?.locationLabel ?? `${state.user?.city ?? "City hidden"} · Within 5 km`;
  return `
    <article class="card profile-head">
      ${profilePhotoControl()}
      <div>
        <h3>${escapeHtml(state.user?.handle ?? "")}</h3>
        <p class="muted">${escapeHtml(location)}</p>
        ${state.user?.verified ? `<span class="verified">Verified Member</span>` : `<span class="muted">Not verified yet</span>`}
      </div>
    </article>
    <form id="profileForm" class="panel">
      <label>Display handle<input name="displayHandle" minlength="3" maxlength="24" value="${state.user?.handle ?? ""}" /></label>
      <label>City
        <select name="city">
          ${(state.config?.launchCities ?? [])
            .map((city) => `<option value="${city}" ${city === state.user?.city ? "selected" : ""}>${city}</option>`)
            .join("")}
        </select>
      </label>
      <label>Neighborhood<input name="neighborhood" maxlength="60" value="${state.user?.neighborhood ?? ""}" /></label>
      <fieldset>
        <legend>Avatar</legend>
        <div class="avatar-grid">
          ${AVATARS.map(
            (item) => `
            <label class="avatar-pick">
              <input type="radio" name="avatarId" value="${item.id}" ${item.id === state.user?.avatarId ? "checked" : ""} />
              <span class="avatar" style="background:${item.color}">${item.glyph}</span>
            </label>`,
          ).join("")}
        </div>
      </fieldset>
      <fieldset>
        <legend>Interest matrix</legend>
        <div class="chip-row wrap">
          ${(state.config?.interestTags ?? [])
            .map(
              (tag) =>
                `<label class="chip ${state.user?.interestTags.includes(tag) ? "active" : ""}"><input type="checkbox" name="tags" value="${tag}" ${
                  state.user?.interestTags.includes(tag) ? "checked" : ""
                } /> ${tag}</label>`,
            )
            .join("")}
        </div>
      </fieldset>
      <label class="toggle-row"><input type="checkbox" name="notifyJoins" ${state.user?.notifyJoins !== false ? "checked" : ""} /> Joins on my notes</label>
      <label class="toggle-row"><input type="checkbox" name="notifyLounge" ${state.user?.notifyLounge !== false ? "checked" : ""} /> Lounge messages</label>
      <label class="toggle-row"><input type="checkbox" name="notifyConnections" ${state.user?.notifyConnections !== false ? "checked" : ""} /> Connection requests</label>
      <label class="toggle-row"><input type="checkbox" name="notifyReminders" ${state.user?.notifyReminders !== false ? "checked" : ""} /> Meetup reminders</label>
      <button class="primary-btn" type="submit">Save profile</button>
    </form>
    <p class="eyebrow">Badge wall</p>
    ${
      state.listLoading
        ? skeletonList(2)
        : `<div class="badge-wall">
      ${
        state.badges.length
          ? state.badges
              .map(
                (badge) => `
            <article class="card">
              <p class="eyebrow">${badge.mode === "ONLINE" ? "Online" : escapeHtml(badge.city ?? "In person")}</p>
              <h3>${escapeHtml(badge.title)}</h3>
              <p class="muted">Filled lounge</p>
            </article>`,
              )
              .join("")
          : emptyState("Badge wall", "Badges appear here after a lounge fills. Dissolved notes never leave a public record.")
      }
    </div>`
    }
    <article class="card">
      <p class="eyebrow">Privacy</p>
      <p class="muted">Neighborhood ${state.user?.showNeighborhood ? "is visible" : "stays hidden"}. Avatar ${state.user?.showPhoto === false ? "is hidden" : "is visible"}.</p>
      <button class="ghost-btn" data-tab="safety" type="button">Open Safety & Verification</button>
    </article>
    <div class="row">
      <button class="ghost-btn" id="signOut" type="button">Sign out</button>
      <button class="ghost-btn" id="deleteAccount" type="button">Delete account</button>
    </div>
  `;
}

function bindPublic() {
  bindPublicChrome(goPublic, toggleTheme, (tab) => {
    void enterCommunity(tab);
  }, () => {
    void signOutMember();
  });
  document.querySelector<HTMLFormElement>("#contactForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    try {
      await api.contact({
        name: String(data.get("name")),
        email: String(data.get("email")),
        message: String(data.get("message")),
      });
      state.notice = "Thank you. Your message reached the Meghadootam team.";
      state.error = "";
      render();
    } catch (error) {
      state.error = error instanceof Error ? error.message : "Could not send that message.";
      render();
    }
  });

  const mount = document.querySelector<HTMLDivElement>("#clerk-auth");
  if (!clerk || !clerkIsReady() || !mount) return;
  clerkMount = mount;
  mountedAuthKind = state.publicPage === "signup" ? "signup" : "signin";

  if (clerk.user) {
    void openMemberSession().then(() => {
      state.tab = "home";
      openMemberPath();
      render();
    });
    return;
  }

  const mountClerkBox = () => {
    if (!clerk || !clerkMount) return;
    try {
      const appearance = {
        elements: {
          headerTitle: { display: "none" },
          headerSubtitle: { display: "none" },
        },
      };
      if (state.publicPage === "signup") {
        clerk.mountSignUp(clerkMount, {
          routing: "virtual",
          signInUrl: "/sign-in",
          fallbackRedirectUrl: "/",
          appearance,
        } as never);
      } else {
        clerk.mountSignIn(clerkMount, {
          routing: "virtual",
          signUpUrl: "/sign-up",
          fallbackRedirectUrl: "/",
          appearance,
        } as never);
      }
    } catch (error) {
      state.error = error instanceof Error ? error.message : "Could not open Clerk.";
      clerkMount.innerHTML = `<p class="error">${state.error}</p>`;
    }
  };

  mountClerkBox();
  window.clearTimeout(clerkMountTimer);
  clerkMountTimer = window.setTimeout(() => {
    if (!clerkMount || clerkMount.childElementCount > 0) return;
    if (state.publicPage !== "signin" && state.publicPage !== "signup") return;
    mountClerkBox();
  }, 500);
  if (!clerkListenerBound) {
    clerkListenerBound = true;
    clerk.addListener(async ({ user }) => {
      state.clerkSignedIn = Boolean(user);
      if (!user) {
        state.user = null;
        render();
        return;
      }
      if (state.user) return;
      await openMemberSession();
      if (state.publicPage === "signin" || state.publicPage === "signup") {
        state.tab = "home";
        openMemberPath();
      }
      render();
    });
  }
}

function unmountClerkAuth() {
  window.clearTimeout(clerkMountTimer);
  mountedAuthKind = null;
  if (!clerk || !clerkMount) {
    clerkMount = null;
    return;
  }
  try {
    clerk.unmountSignIn(clerkMount);
  } catch {
    // Sign-in was not mounted on this node.
  }
  try {
    clerk.unmountSignUp(clerkMount);
  } catch {
    // Sign-up was not mounted on this node.
  }
  clerkMount = null;
}

function bindMemberChrome() {
  document.querySelectorAll<HTMLAnchorElement>("a[data-page]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const page = (link.dataset.page ?? "home") as PublicPage;
      goPublic(page);
    });
  });
  document.querySelector<HTMLButtonElement>("#memberHome")?.addEventListener("click", () => {
    goPublic("home");
  });
  document.querySelector<HTMLButtonElement>("#themeToggle")?.addEventListener("click", toggleTheme);
  document.querySelector<HTMLButtonElement>("#memberMenuBtn")?.addEventListener("click", () => {
    document.querySelector("#memberMenu")?.classList.toggle("open");
  });
  document.querySelectorAll<HTMLButtonElement>("#signOut").forEach((button) => {
    button.addEventListener("click", async () => {
      await signOutMember();
    });
  });
}

function bindOnboarding() {
  document.querySelector<HTMLFormElement>("#onboardForm")!.onsubmit = async (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    const tags = data.getAll("tags").map(String);
    try {
      state.user = await api.updateMe({
        displayHandle: String(data.get("displayHandle")).toLowerCase(),
        gender: String(data.get("gender")),
        city: String(data.get("city")),
        avatarId: String(data.get("avatarId")),
        interestTags: tags,
      });
      await loadFeed();
      await openCommunitySession();
      openMemberPath();
      render();
    } catch (error) {
      state.error = error instanceof Error ? error.message : "Could not save profile.";
      render();
    }
  };
}

function bindShell() {
  document.querySelectorAll<HTMLButtonElement>("[data-tab]").forEach((button) => {
    button.onclick = async () => {
      state.tab = button.dataset.tab as Tab;
      state.notice = "";
      state.listLoading = true;
      render();
      if (state.tab === "home") {
        await loadFeed();
      }
      if (state.tab === "lounges") {
        try {
          await loadCircles(state.circles);
          await connectChat();
          listenForChat(
            state.circles,
            () => {
              if (state.tab === "lounges") render();
            },
            () => {
              state.celebrate = true;
              render();
            },
          );
        } catch (error) {
          state.error = error instanceof Error ? error.message : "Could not open Circles.";
        }
      }
      if (state.tab === "safety") {
        try {
          state.user = await api.me();
          await loadSafety(state.safety);
        } catch (error) {
          state.error = error instanceof Error ? error.message : "Could not open Safety.";
        }
      }
      if (state.tab === "community") {
        try {
          await loadEvents();
        } catch (error) {
          state.error = error instanceof Error ? error.message : "Could not open Events.";
        }
      }
      if (state.tab === "profile") {
        try {
          state.user = await api.me();
          state.badges = await api.badges();
        } catch (error) {
          state.error = error instanceof Error ? error.message : "Could not open Profile.";
        }
      }
      state.listLoading = false;
      render();
    };
  });
  document.querySelector<HTMLButtonElement>("#dismissCelebrate")?.addEventListener("click", async () => {
    state.celebrate = false;
    state.tab = "lounges";
    state.listLoading = true;
    render();
    await loadCircles(state.circles).catch(() => undefined);
    state.listLoading = false;
    render();
  });
  if (state.tab === "lounges") {
    bindCircles(
      state.circles,
      () => render(),
      (message) => {
        state.error = message;
        render();
      },
    );
  }
  if (state.tab === "safety") {
    bindSafety(
      state.safety,
      () => render(),
      (message) => {
        state.notice = message;
        state.error = "";
      },
      (message) => {
        state.error = message;
        state.notice = "";
      },
      async () => {
        state.user = await api.me();
      },
    );
  }
  bindReportDialog(
    (message) => {
      state.notice = message;
      state.error = "";
      render();
    },
    (message) => {
      state.error = message;
      state.notice = "";
      render();
    },
    async () => {
      await loadFeed();
      await loadCircles(state.circles).catch(() => undefined);
      if (state.tab === "safety") await loadSafety(state.safety).catch(() => undefined);
    },
  );
  document.querySelectorAll<HTMLButtonElement>("[data-filter]").forEach((button) => {
    button.onclick = () => {
      state.filter = button.dataset.filter ?? "All";
      render();
    };
  });
  document.querySelectorAll<HTMLButtonElement>("[data-join]").forEach((button) => {
    button.onclick = async () => {
      try {
        if (button.dataset.joined === "true") await api.leaveNote(button.dataset.join!);
        else {
          const joined = await api.joinNote(button.dataset.join!);
          if (joined && typeof joined === "object" && "filled" in joined && joined.filled) {
            state.notice = "Your group is full. The lounge and video room are ready.";
            state.celebrate = true;
            await loadCircles(state.circles);
          }
        }
        await loadFeed();
        if (state.tab === "community") await loadEvents().catch(() => undefined);
        state.error = "";
        render();
      } catch (error) {
        state.error = error instanceof Error ? error.message : "Could not update this cloud.";
        render();
      }
    };
  });
  bindMemberChrome();
  document.querySelector<HTMLButtonElement>("#themeToggleSide")?.addEventListener("click", toggleTheme);
  document.querySelector<HTMLButtonElement>("#noticeBtn")?.addEventListener("click", async () => {
    state.showNotifications = !state.showNotifications;
    if (state.showNotifications) await loadNotifications();
    render();
  });
  document.querySelectorAll<HTMLButtonElement>("[data-read]").forEach((button) => {
    button.onclick = async () => {
      await api.readNotification(button.dataset.read!);
      await loadNotifications();
      render();
    };
  });
  document.querySelectorAll<HTMLButtonElement>("[data-event-view]").forEach((button) => {
    button.onclick = () => {
      state.events.view = button.dataset.eventView as "list" | "map";
      render();
    };
  });
  document.querySelectorAll<HTMLButtonElement>("[data-event-mode]").forEach((button) => {
    button.onclick = async () => {
      state.events.mode = button.dataset.eventMode as EventsState["mode"];
      await loadEvents().catch(() => undefined);
      render();
    };
  });
  document.querySelectorAll<HTMLButtonElement>("[data-event-tag]").forEach((button) => {
    button.onclick = async () => {
      state.events.tag = button.dataset.eventTag ?? "All";
      await loadEvents().catch(() => undefined);
      render();
    };
  });
  document.querySelector<HTMLInputElement>("#eventDate")?.addEventListener("change", async (event) => {
    state.events.date = (event.currentTarget as HTMLInputElement).value;
    await loadEvents().catch(() => undefined);
    render();
  });
  document.querySelector<HTMLButtonElement>("#hostEvent")?.addEventListener("click", () => {
    document.querySelector<HTMLDialogElement>("#eventDialog")?.showModal();
  });
  document.querySelector<HTMLFormElement>("#eventForm")?.addEventListener("submit", async (event) => {
    const submitter = (event as SubmitEvent).submitter as HTMLButtonElement | null;
    if (submitter?.value !== "submit") return;
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    try {
      await api.createNote({
        title: String(data.get("title")),
        description: String(data.get("description")),
        mode: String(data.get("mode")),
        interestTags: data.getAll("tags").map(String),
        scheduledFor: String(data.get("scheduledFor")),
        venueArea: String(data.get("venueArea") ?? ""),
        exactVenue: String(data.get("exactVenue") ?? ""),
        isHostedEvent: true,
      });
      document.querySelector<HTMLDialogElement>("#eventDialog")?.close();
      await loadEvents();
      await loadFeed();
      state.tab = "community";
      state.notice = "Your event is open. The lounge appears when 3 men and 3 women join.";
      render();
    } catch (error) {
      state.error = error instanceof Error ? error.message : "Could not host that event.";
      render();
    }
  });
  document.querySelector<HTMLFormElement>("#profileForm")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    try {
      state.user = await api.updateMe({
        displayHandle: String(data.get("displayHandle")).toLowerCase(),
        city: String(data.get("city")),
        neighborhood: String(data.get("neighborhood") ?? "").trim() || null,
        avatarId: String(data.get("avatarId") ?? state.user?.avatarId ?? "megha"),
        interestTags: data.getAll("tags").map(String),
        notifyJoins: data.get("notifyJoins") === "on",
        notifyLounge: data.get("notifyLounge") === "on",
        notifyConnections: data.get("notifyConnections") === "on",
        notifyReminders: data.get("notifyReminders") === "on",
      });
      state.notice = "Profile saved.";
      state.error = "";
      render();
    } catch (error) {
      state.error = error instanceof Error ? error.message : "Could not save profile.";
      render();
    }
  });
  document.querySelector<HTMLButtonElement>("#deleteAccount")?.addEventListener("click", async () => {
    if (!window.confirm("Delete your Meghadootam account? Your private details will be removed.")) return;
    try {
      await api.deleteMe();
      await signOutMember();
    } catch (error) {
      state.error = error instanceof Error ? error.message : "Could not delete this account.";
      render();
    }
  });
  const dialog = document.querySelector<HTMLDialogElement>("#noteDialog")!;
  document.querySelectorAll<HTMLButtonElement>("#dropNote, #dropNoteSide").forEach((button) => {
    button.onclick = () => dialog.showModal();
  });
  document.querySelectorAll<HTMLInputElement>(".photo-upload").forEach((input) => {
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        if (!clerk?.user) throw new Error("Sign in to upload a photo.");
        if (!file.type.startsWith("image/")) throw new Error("Please choose an image.");
        if (file.size > 5_000_000) throw new Error("Please choose a photo under 5 MB.");
        state.notice = "Uploading your photo…";
        state.error = "";
        render();
        await clerk.user.setProfileImage({ file });
        await clerk.user.reload();
        state.notice = "Profile picture updated.";
      } catch (error) {
        state.notice = "";
        state.error = error instanceof Error ? error.message : "Could not upload that photo.";
      }
      render();
    };
  });
  document.querySelector<HTMLFormElement>("#noteForm")!.onsubmit = async (event) => {
    const submitter = (event as SubmitEvent).submitter as HTMLButtonElement | null;
    if (submitter?.value !== "submit") return;
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const data = new FormData(form);
    try {
      await api.createNote({
        title: String(data.get("title")),
        description: String(data.get("description")),
        mode: String(data.get("mode")),
        interestTags: data.getAll("tags").map(String),
      });
      dialog.close();
      await loadFeed();
      state.tab = "home";
      render();
    } catch (error) {
      state.error = error instanceof Error ? error.message : "Could not drop this note.";
      dialog.close();
      render();
    }
  };
}

function toggleTheme() {
  state.theme = state.theme === "dark" ? "light" : "dark";
  unmountClerkAuth();
  render();
}

boot();

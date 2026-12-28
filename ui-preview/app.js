const TAGS = [
  "Gita study",
  "Classical music",
  "Yoga",
  "Temple heritage",
  "Sanskrit",
  "Sattvic cooking",
  "Philosophy",
  "Festivals",
  "Nature walks",
  "Community seva",
  "Kathak",
  "Book circle",
];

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

const state = {
  theme: window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
  tab: "home",
  filter: "All",
  communityView: "list",
  loungeTab: "groups",
  selectedAvatar: "megha",
  selectedFormTags: ["Gita study"],
  notes: [
    {
      id: "n1",
      title: "Sunday Gita reflection",
      description: "A calm reading circle. We sit with one chapter and share what stayed with us.",
      tags: ["Gita study", "Philosophy"],
      mode: "ONLINE",
      city: "Worldwide",
      men: 2,
      women: 2,
      hoursLeft: 16,
      host: "ira.notes",
    },
    {
      id: "n2",
      title: "Andheri heritage walk",
      description: "Temple lanes, old libraries, and filter coffee after. Same-city verified members only.",
      tags: ["Temple heritage", "Nature walks"],
      mode: "IN_PERSON",
      city: "Mumbai · Within 5 km",
      men: 3,
      women: 2,
      hoursLeft: 9,
      host: "veer.walks",
    },
    {
      id: "n3",
      title: "Evening raga listening",
      description: "Bring one recording you love. No performance pressure, just shared attention.",
      tags: ["Classical music"],
      mode: "ONLINE",
      city: "Worldwide",
      men: 1,
      women: 3,
      hoursLeft: 21,
      host: "raga.meera",
    },
  ],
  events: [
    {
      title: "Janmashtami kitchen circle",
      host: "asha.cooks",
      when: "Sat · 5:30 PM",
      place: "Pune · Kothrud area",
      mode: "IN_PERSON",
      men: 3,
      women: 3,
      tags: ["Sattvic cooking", "Festivals"],
    },
    {
      title: "Global Sanskrit hour",
      host: "kabir.path",
      when: "Sun · 8:00 PM IST",
      place: "Online lounge",
      mode: "ONLINE",
      men: 2,
      women: 3,
      tags: ["Sanskrit", "Book circle"],
    },
  ],
  privacy: {
    neighborhood: true,
    photo: false,
    connections: true,
  },
};

const titles = {
  home: ["Cloud Hub", "Notes drifting near you"],
  community: ["Community & Events", "Gather in groups of six"],
  lounges: ["Circles & Lounges", "After the cloud fills"],
  safety: ["Safety & Verification", "Trust, quietly held"],
  profile: ["Profile & Matrix", "Your public handle"],
};

const $ = (id) => document.getElementById(id);

function applyTheme() {
  document.documentElement.setAttribute("data-theme", state.theme);
}

function meter(men, women) {
  return `
    <div class="meter" aria-hidden="true">
      <span class="men" style="width:${(men / 3) * 100}%"></span>
      <span class="women" style="width:${(women / 3) * 100}%"></span>
    </div>
    <div class="meter-row muted">
      <span>${men}/3 Men, ${women}/3 Women</span>
      <span>${men + women}/6 joined</span>
    </div>
  `;
}

function chips(active) {
  return ["All", ...TAGS]
    .map(
      (tag) =>
        `<button class="chip ${tag === active ? "active" : ""}" data-filter="${tag}" type="button">${tag}</button>`
    )
    .join("");
}

function renderHome() {
  const notes = state.notes.filter(
    (note) => state.filter === "All" || note.tags.includes(state.filter)
  );

  $("page-home").innerHTML = `
    <div class="chip-row" id="homeFilters">${chips(state.filter)}</div>
    <p class="section-label" style="margin-top:16px">Drifting now</p>
    ${
      notes.length
        ? notes
            .map(
              (note) => `
        <article class="note-card">
          <div class="card-top">
            <span class="mode-pill">${note.mode === "ONLINE" ? "Online" : "In person"}</span>
            <span class="muted">${note.hoursLeft}h left</span>
          </div>
          <h3>${note.title}</h3>
          <p class="muted">${note.description}</p>
          <p class="muted">${note.city} · ${note.host} <span class="verified">Verified</span></p>
          <div class="chip-row">${note.tags.map((tag) => `<span class="chip">${tag}</span>`).join("")}</div>
          ${meter(note.men, note.women)}
          <button class="join-btn" data-join="${note.id}" type="button" ${
            note.men + note.women >= 6 ? "disabled" : ""
          }>${note.men + note.women >= 6 ? "Lounge opening" : "Join this cloud"}</button>
        </article>`
            )
            .join("")
        : `<div class="empty">No clouds drifting yet — drop the first one.</div>`
    }
  `;
}

function renderCommunity() {
  $("page-community").innerHTML = `
    <div class="seg">
      <button class="${state.communityView === "list" ? "active" : ""}" data-view="list" type="button">List</button>
      <button class="${state.communityView === "map" ? "active" : ""}" data-view="map" type="button">Map</button>
    </div>
    ${
      state.communityView === "map"
        ? `<div class="map-board" aria-label="Approximate areas only">
            <span class="pin" style="top:28%;left:18%">Kothrud · Pune</span>
            <span class="pin" style="top:58%;left:52%">Andheri · Mumbai</span>
            <span class="pin" style="top:36%;left:62%">Online</span>
          </div>
          <p class="muted">The map shows neighborhoods only. Exact venues appear after a lounge fills.</p>`
        : ""
    }
    ${state.events
      .map(
        (event) => `
      <article class="event-card">
        <div class="host-row">
          <span class="host-badge">Host · ${event.host}</span>
          <span class="mode-pill">${event.mode === "ONLINE" ? "Online" : "In person"}</span>
        </div>
        <h3>${event.title}</h3>
        <p class="muted">${event.when} · ${event.place}</p>
        ${meter(event.men, event.women)}
      </article>`
      )
      .join("")}
  `;
}

function renderLounges() {
  $("page-lounges").innerHTML = `
    <div class="seg">
      <button class="${state.loungeTab === "groups" ? "active" : ""}" data-lounge="groups" type="button">Group Lounges</button>
      <button class="${state.loungeTab === "direct" ? "active" : ""}" data-lounge="direct" type="button">Direct Connections</button>
    </div>
    ${
      state.loungeTab === "groups"
        ? `<article class="lounge-card">
            <div class="lounge-meta">
              <span class="verified">3 + 3 complete</span>
              <span class="muted">Starts in 2h 10m</span>
            </div>
            <h3>Sunday Gita reflection</h3>
            <p class="muted">6 members · handles only · video link ready</p>
            <div class="chat">
              <div class="bubble"><strong>ira.notes</strong><br>Shall we begin with chapter 2?</div>
              <div class="bubble me"><strong>you</strong><br>Yes. I can bring a short reflection.</div>
              <div class="bubble"><strong>veer.walks</strong><br>Phone numbers stay hidden here, always.</div>
            </div>
            <button class="primary-btn" style="margin-top:12px" type="button">Join video</button>
          </article>`
        : `<div class="empty">Direct connections stay closed until both people opt in after sharing a group meetup.</div>`
    }
  `;
}

function renderSafety() {
  $("page-safety").innerHTML = `
    <article class="status-card">
      <p class="section-label">Verified Member</p>
      <h3>Identity confirmed</h3>
      <p class="muted">Your badge is visible. Raw ID documents are never stored or shown.</p>
      <span class="verified">Forest Sage · Verified</span>
    </article>
    <article class="panel">
      <p class="section-label">Privacy</p>
      ${toggle("neighborhood", "Show neighborhood", "Others see city or “Within 5 km”, never GPS.")}
      ${toggle("photo", "Show photo", "A vector avatar is used while this stays off.")}
      ${toggle("connections", "Allow connection requests", "Only after a shared group lounge.")}
    </article>
    <button class="note-btn" type="button">Emergency block & report</button>
  `;
}

function toggle(key, label, hint) {
  return `
    <div class="toggle-row">
      <div>
        <strong>${label}</strong>
        <div class="muted">${hint}</div>
      </div>
      <button class="switch ${state.privacy[key] ? "on" : ""}" data-toggle="${key}" type="button" aria-pressed="${state.privacy[key]}"></button>
    </div>
  `;
}

function renderProfile() {
  const avatar = AVATARS.find((item) => item.id === state.selectedAvatar);
  $("page-profile").innerHTML = `
    <article class="panel">
      <div class="profile-head">
        <div class="avatar lg" style="background:${avatar.color}">${avatar.glyph}</div>
        <div>
          <h3 style="margin:0">megha.notes</h3>
          <p class="muted" style="margin:4px 0">Mumbai · Within 5 km</p>
          <span class="verified">Verified Member</span>
        </div>
      </div>
    </article>
    <p class="section-label">Vector avatars</p>
    <div class="avatar-grid">
      ${AVATARS.map(
        (item) => `
        <button class="avatar-pick ${item.id === state.selectedAvatar ? "active" : ""}" data-avatar="${item.id}" type="button">
          <span class="avatar" style="background:${item.color}">${item.glyph}</span>
        </button>`
      ).join("")}
    </div>
    <p class="section-label" style="margin-top:16px">Interest matrix</p>
    <div class="matrix">
      ${TAGS.map((tag) => `<span class="chip ${["Gita study", "Yoga", "Book circle"].includes(tag) ? "active" : ""}">${tag}</span>`).join("")}
    </div>
    <p class="section-label" style="margin-top:16px">Past gatherings</p>
    <div class="badge-wall">
      <span class="badge">Gita circle · filled</span>
      <span class="badge">Heritage walk · filled</span>
      <span class="badge">Raga evening · filled</span>
    </div>
    <p class="muted" style="margin-top:16px">Dissolved notes never appear here.</p>
  `;
}

function renderFormTags() {
  $("formTags").innerHTML = TAGS.map(
    (tag) =>
      `<button class="chip ${state.selectedFormTags.includes(tag) ? "active" : ""}" data-form-tag="${tag}" type="button">${tag}</button>`
  ).join("");
}

function render() {
  applyTheme();
  renderHome();
  renderCommunity();
  renderLounges();
  renderSafety();
  renderProfile();
  renderFormTags();
}

function showTab(tab) {
  state.tab = tab;
  document.querySelectorAll(".page").forEach((page) => {
    page.classList.toggle("hidden", page.dataset.page !== tab);
  });
  document.querySelectorAll(".tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === tab);
  });
  $("headerKicker").textContent = titles[tab][0];
  $("headerTitle").textContent = titles[tab][1];
  $("dropFab").classList.toggle("hidden", tab !== "home");
}

function enterApp() {
  $("app").dataset.screen = "app";
  document.querySelector(".welcome-screen").classList.add("hidden");
  $("appHeader").classList.remove("hidden");
  $("appMain").classList.remove("hidden");
  $("tabbar").classList.remove("hidden");
  $("dropFab").classList.remove("hidden");
  showTab("home");
}

function toggleTheme() {
  state.theme = state.theme === "dark" ? "light" : "dark";
  applyTheme();
}

$("enterApp").addEventListener("click", enterApp);
$("themeToggle").addEventListener("click", toggleTheme);
$("headerTheme").addEventListener("click", toggleTheme);
$("closeSheet").addEventListener("click", () => $("noteSheet").classList.add("hidden"));

$("tabbar").addEventListener("click", (event) => {
  const button = event.target.closest("[data-tab]");
  if (button) showTab(button.dataset.tab);
});

$("appMain").addEventListener("click", (event) => {
  const filter = event.target.closest("[data-filter]");
  if (filter) {
    state.filter = filter.dataset.filter;
    renderHome();
  }

  const join = event.target.closest("[data-join]");
  if (join) {
    const note = state.notes.find((item) => item.id === join.dataset.join);
    if (note && note.women < 3) note.women += 1;
    else if (note && note.men < 3) note.men += 1;
    renderHome();
  }

  const view = event.target.closest("[data-view]");
  if (view) {
    state.communityView = view.dataset.view;
    renderCommunity();
  }

  const lounge = event.target.closest("[data-lounge]");
  if (lounge) {
    state.loungeTab = lounge.dataset.lounge;
    renderLounges();
  }

  const privacy = event.target.closest("[data-toggle]");
  if (privacy) {
    const key = privacy.dataset.toggle;
    state.privacy[key] = !state.privacy[key];
    renderSafety();
  }

  const avatar = event.target.closest("[data-avatar]");
  if (avatar) {
    state.selectedAvatar = avatar.dataset.avatar;
    renderProfile();
  }

});

$("dropFab").addEventListener("click", () => {
  $("noteSheet").classList.remove("hidden");
});

$("formTags").addEventListener("click", (event) => {
  const tag = event.target.closest("[data-form-tag]");
  if (!tag) return;
  const value = tag.dataset.formTag;
  state.selectedFormTags = state.selectedFormTags.includes(value)
    ? state.selectedFormTags.filter((item) => item !== value)
    : [...state.selectedFormTags, value];
  renderFormTags();
});

$("noteForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.target);
  state.notes.unshift({
    id: `n${Date.now()}`,
    title: String(data.get("title")),
    description: String(data.get("description")),
    tags: state.selectedFormTags.length ? [...state.selectedFormTags] : ["Book circle"],
    mode: String(data.get("mode")),
    city: data.get("mode") === "ONLINE" ? "Worldwide" : "Mumbai · Within 5 km",
    men: 1,
    women: 0,
    hoursLeft: 24,
    host: "megha.notes",
  });
  event.target.reset();
  $("noteSheet").classList.add("hidden");
  state.filter = "All";
  showTab("home");
  renderHome();
});

render();
applyTheme();

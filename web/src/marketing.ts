export type PublicPage = "home" | "how" | "community" | "safety" | "contact" | "signin" | "signup";

export function pageFromPath(pathname: string): PublicPage {
  const path = pathname.replace(/\/$/, "") || "/";
  if (path === "/how-it-works") return "how";
  if (path === "/community") return "community";
  if (path === "/safety") return "safety";
  if (path === "/contact") return "contact";
  if (path === "/sign-in") return "signin";
  if (path === "/sign-up") return "signup";
  return "home";
}

export function pathForPage(page: PublicPage) {
  if (page === "how") return "/how-it-works";
  if (page === "home") return "/";
  if (page === "signin") return "/sign-in";
  if (page === "signup") return "/sign-up";
  return `/${page}`;
}

function clouds() {
  return `
    <div class="sky" aria-hidden="true">
      <div class="sun"></div>
      <div class="cloud cloud-a"></div>
      <div class="cloud cloud-b"></div>
      <div class="cloud cloud-c"></div>
      <div class="cloud cloud-d"></div>
      <div class="cloud cloud-e"></div>
      <div class="mist"></div>
    </div>
  `;
}

function header(page: PublicPage) {
  const links: Array<[PublicPage, string]> = [
    ["home", "Home"],
    ["how", "How it works"],
    ["community", "Community"],
    ["safety", "Safety"],
    ["contact", "Contact"],
  ];
  return `
    <header class="site-header">
      <a class="logo" href="/" data-page="home">
        <span class="logo-cloud"></span>
        <span>
          <strong>Meghadootam</strong>
          <small>Powered by Smart Meetup</small>
        </span>
      </a>
      <button class="menu-btn" id="menuBtn" type="button" aria-label="Open menu">Menu</button>
      <nav class="site-nav" id="siteNav">
        ${links
          .map(
            ([id, label]) =>
              `<a href="${pathForPage(id)}" data-page="${id}" class="${page === id ? "active" : ""}">${label}</a>`,
          )
          .join("")}
        <a href="/sign-in" data-page="signin" class="nav-signin ${page === "signin" ? "active" : ""}">Sign in</a>
        <a href="/sign-up" data-page="signup" class="nav-signup ${page === "signup" ? "active" : ""}">Sign up</a>
        <button class="ghost-btn" id="themeToggle" type="button">Theme</button>
      </nav>
    </header>
  `;
}

function footer() {
  return `
    <footer class="site-footer">
      <div>
        <strong>Meghadootam</strong>
        <p>Group friendship, culture, and Cloud Notes. Not a dating app.</p>
      </div>
      <div class="footer-links">
        <a href="/how-it-works" data-page="how">How it works</a>
        <a href="/safety" data-page="safety">Safety</a>
        <a href="/contact" data-page="contact">Contact</a>
        <a href="/sign-up" data-page="signup">Sign up</a>
      </div>
    </footer>
  `;
}

function homePage() {
  return `
    <section class="hero-stage reveal">
      <div class="hero-copy">
        <p class="eyebrow">Megha-Patra · Cloud Notes</p>
        <h1>Drop a note.<br />Watch a circle form.</h1>
        <p class="lede">Meghadootam is a community home for friendship, culture, and group gatherings. Cloud Notes drift for 24 hours. When 3 men and 3 women join, a lounge opens.</p>
        <div class="hero-actions">
          <a class="note-btn compact" href="/sign-up" data-page="signup">Sign up free</a>
          <a class="ghost-btn" href="/how-it-works" data-page="how">See how clouds work</a>
        </div>
        <div class="hero-points">
          <span>Handles only</span>
          <span>Groups of six</span>
          <span>No open 1-on-1 chat</span>
        </div>
      </div>
      <div class="hero-visual">
        <article class="float-note n1">
          <span>Online · Yoga</span>
          <strong>Sunrise stretch circle</strong>
          <small>2/3 men · 3/3 women</small>
        </article>
        <article class="float-note n2">
          <span>Mumbai · Within 5 km</span>
          <strong>Temple courtyard walk</strong>
          <small>Cloud fills at 3 + 3</small>
        </article>
        <article class="float-note n3">
          <span>24 hours</span>
          <strong>If the cloud stays open</strong>
          <small>It drifts away quietly</small>
        </article>
      </div>
    </section>
    <section class="band reveal">
      <p class="eyebrow">What we do</p>
      <h2>A softer way to meet in real groups</h2>
      <div class="feature-grid">
        <article class="glass-card"><h3>Cloud Notes</h3><p>Share an interest. Verified members with matching tags can join. The note stays public only while it is open.</p></article>
        <article class="glass-card"><h3>Balanced circles</h3><p>Every gathering needs at least 3 men and 3 women. The lounge and video room appear only when the group is complete.</p></article>
        <article class="glass-card"><h3>Private by default</h3><p>People see your display handle. Legal name, phone, email, and live location stay hidden.</p></article>
      </div>
    </section>
  `;
}

function howPage() {
  return `
    <section class="page-hero reveal">
      <p class="eyebrow">How it works</p>
      <h1>Four gentle steps from a note to a gathering</h1>
    </section>
    <section class="steps reveal">
      <article class="glass-card"><span>01</span><h3>Sign up and choose a handle</h3><p>Create an account, pick a display name, city, avatar, and interests. Other members never see your legal identity.</p></article>
      <article class="glass-card"><span>02</span><h3>Drop or join a Cloud Note</h3><p>Online notes are worldwide. In-person notes stay in the same city. Each open cloud lasts 24 hours.</p></article>
      <article class="glass-card"><span>03</span><h3>Wait for 3 + 3</h3><p>The meter fills as members join. When the group is complete, a private lounge opens for those six people.</p></article>
      <article class="glass-card"><span>04</span><h3>Meet, then decide</h3><p>Direct messages stay closed until both people opt in after sharing a filled lounge. A cloud that never fills simply drifts away.</p></article>
    </section>
  `;
}

function communityPage() {
  return `
    <section class="page-hero reveal">
      <p class="eyebrow">Community</p>
      <h1>Friendship, culture, and shared practice</h1>
      <p class="lede">Meghadootam is for young people who want company around yoga, kirtan, study, walks, food, and conversation. Gatherings stay group-only.</p>
    </section>
    <section class="feature-grid reveal">
      <article class="glass-card"><h3>Online worldwide</h3><p>Join a circle from anywhere when the note is online. The lounge is for the people who filled that cloud.</p></article>
      <article class="glass-card"><h3>In person, same city</h3><p>Local notes show a coarse area such as “Andheri, Mumbai” or “Within 5 km”. Exact venues stay private until the group is ready.</p></article>
      <article class="glass-card"><h3>Hosted events</h3><p>Community hosts can open a gathering on the same Cloud Note rules, with a gender balance meter and a clear start time.</p></article>
    </section>
  `;
}

function safetyPage() {
  return `
    <section class="page-hero reveal">
      <p class="eyebrow">Safety</p>
      <h1>Trust, held quietly</h1>
      <p class="lede">Verification, privacy, and group-only meetings are part of the product, not an extra setting.</p>
    </section>
    <section class="feature-grid reveal">
      <article class="glass-card"><h3>Verified Member</h3><p>Identity checks confirm a member without storing ID photos or document numbers on Meghadootam.</p></article>
      <article class="glass-card"><h3>Handles only</h3><p>Chat hides phone numbers, emails, and social handles. Profiles never show legal name or contact details.</p></article>
      <article class="glass-card"><h3>Block and report</h3><p>Members can block someone, report harm, and keep direct messages closed until both people agree.</p></article>
    </section>
  `;
}

function contactPage(notice: string, error: string) {
  return `
    <section class="page-hero reveal">
      <p class="eyebrow">Contact</p>
      <h1>Write to the Meghadootam team</h1>
      <p class="lede">Questions about the community, safety, or a partnership are welcome. We read every note.</p>
    </section>
    <section class="contact-wrap reveal">
      <form id="contactForm" class="glass-card contact-form">
        <label>Name<input name="name" required minlength="2" maxlength="80" /></label>
        <label>Email<input name="email" type="email" required maxlength="120" /></label>
        <label>Message<textarea name="message" required minlength="8" maxlength="1000"></textarea></label>
        ${notice ? `<p class="notice">${notice}</p>` : ""}
        ${error ? `<p class="error">${error}</p>` : ""}
        <button class="note-btn" type="submit">Send message</button>
      </form>
      <aside class="glass-card">
        <h3>Before you write</h3>
        <p>Meghadootam is a friendship and culture community. It is not a matchmaking or marriage service.</p>
        <p>For account access, use Sign in. For urgent safety issues inside a lounge, use block and report after you join.</p>
      </aside>
    </section>
  `;
}

function authPage(kind: "signin" | "signup", clerkReady: boolean, error: string) {
  return `
    <section class="auth-stage reveal">
      <div class="glass-card auth-panel">
        <p class="eyebrow">${kind === "signup" ? "Join the community" : "Welcome back"}</p>
        <h1>${kind === "signup" ? "Create your Meghadootam account" : "Sign in to Meghadootam"}</h1>
        <p class="lede">${kind === "signup" ? "Sign up to drop Cloud Notes, join circles, and keep your legal identity private." : "Use the same account to return to your clouds and lounges."}</p>
        ${clerkReady ? `<div id="clerk-auth"></div>` : `<p class="lede">Sign-in is being configured for this site.</p>`}
        ${error ? `<p class="error">${error}</p>` : ""}
        <p class="muted">${
          kind === "signup"
            ? `Already a member? <a href="/sign-in" data-page="signin">Sign in</a>`
            : `New here? <a href="/sign-up" data-page="signup">Sign up</a>`
        }</p>
      </div>
    </section>
  `;
}

export function publicSiteView(page: PublicPage, clerkReady: boolean, notice: string, error: string) {
  const body =
    page === "how"
      ? howPage()
      : page === "community"
        ? communityPage()
        : page === "safety"
          ? safetyPage()
          : page === "contact"
            ? contactPage(notice, error)
            : page === "signin"
              ? authPage("signin", clerkReady, error)
              : page === "signup"
                ? authPage("signup", clerkReady, error)
                : homePage();

  return `
    <div class="public-site">
      ${clouds()}
      ${header(page)}
      <main class="public-main">${body}</main>
      ${footer()}
    </div>
  `;
}

export function bindPublicChrome(onNavigate: (page: PublicPage) => void, onTheme: () => void) {
  document.querySelectorAll<HTMLAnchorElement>("[data-page]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      onNavigate(link.dataset.page as PublicPage);
    });
  });
  document.querySelector<HTMLButtonElement>("#themeToggle")?.addEventListener("click", onTheme);
  document.querySelector<HTMLButtonElement>("#menuBtn")?.addEventListener("click", () => {
    document.querySelector("#siteNav")?.classList.toggle("open");
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("visible");
      });
    },
    { threshold: 0.16 },
  );
  document.querySelectorAll(".reveal").forEach((node) => observer.observe(node));
}

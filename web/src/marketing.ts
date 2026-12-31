export type PublicPage = "home" | "how" | "community" | "safety" | "contact" | "privacy" | "terms" | "signin" | "signup";

export type MemberChrome = {
  signedIn: boolean;
  handle: string;
  photoUrl: string | null;
  glyph: string;
  color: string;
};

const INTERESTS = ["Yoga", "Kirtan", "Temple walks", "Study circles", "Cooking", "Poetry", "Seva", "Music"];

export function pageFromPath(pathname: string): PublicPage {
  const path = pathname.replace(/\/$/, "") || "/";
  if (path === "/how-it-works") return "how";
  if (path === "/community") return "community";
  if (path === "/safety") return "safety";
  if (path === "/contact") return "contact";
  if (path === "/privacy") return "privacy";
  if (path === "/terms") return "terms";
  if (path === "/sign-in" || path.startsWith("/sign-in/")) return "signin";
  if (path === "/sign-up" || path.startsWith("/sign-up/")) return "signup";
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
    <div class="sky">
      <div class="sun" aria-hidden="true"></div>
      <button class="cloud cloud-a" type="button" aria-label="Puff this cloud"></button>
      <button class="cloud cloud-b" type="button" aria-label="Puff this cloud"></button>
      <button class="cloud cloud-c" type="button" aria-label="Puff this cloud"></button>
      <button class="cloud cloud-d" type="button" aria-label="Puff this cloud"></button>
      <button class="cloud cloud-e" type="button" aria-label="Puff this cloud"></button>
      <button class="cloud cloud-f" type="button" aria-label="Puff this cloud"></button>
      <div class="spark s1" aria-hidden="true"></div>
      <div class="spark s2" aria-hidden="true"></div>
      <div class="spark s3" aria-hidden="true"></div>
      <div class="mist" aria-hidden="true"></div>
    </div>
  `;
}

export function avatarMarkup(member: MemberChrome, size: "sm" | "md" | "lg" = "md") {
  const photo = member.photoUrl
    ? `<img src="${member.photoUrl}" alt="${member.handle}" />`
    : `<span>${member.glyph}</span>`;
  return `<span class="dp ${size}" style="background:${member.color}">${photo}</span>`;
}

function hamburgerButton() {
  return `
    <button class="menu-btn hamburger" id="menuBtn" type="button" aria-label="Open menu">
      <span></span><span></span><span></span>
    </button>
  `;
}

function header(page: PublicPage, member: MemberChrome | null) {
  const links: Array<[PublicPage, string]> = [
    ["home", "Home"],
    ["how", "How it works"],
    ["community", "Community"],
    ["safety", "Safety"],
    ["contact", "Contact"],
  ];
  const signedIn = Boolean(member?.signedIn);
  const pageLinks = links
    .map(
      ([id, label]) =>
        `<a href="${pathForPage(id)}" data-page="${id}" class="${page === id ? "active" : ""}">${label}</a>`,
    )
    .join("");
  return `
    <header class="site-header ${signedIn ? "signed-in" : ""}">
      <a class="logo" href="/" data-page="home">
        <span class="logo-cloud"></span>
        <span>
          <strong>Meghadootam</strong>
          <small>Powered by Smart Meetup</small>
        </span>
      </a>
      ${signedIn ? `<nav class="site-links">${pageLinks}</nav>` : ""}
      <div class="header-actions">
        ${
          signedIn
            ? `<button class="ghost-btn desktop-hub" data-community="home" type="button">Cloud Hub</button>`
            : ""
        }
        ${
          signedIn && member
            ? `<button class="avatar-btn" id="memberAvatar" type="button" aria-label="Open profile">${avatarMarkup(member)}</button>`
            : ""
        }
        ${hamburgerButton()}
      </div>
      <nav class="site-nav" id="siteNav">
        ${pageLinks}
        ${
          signedIn
            ? `<button class="ghost-btn" data-community="home" type="button">Cloud Hub</button>
               <button class="note-btn compact" data-community="safety" type="button">Verify identity</button>
               <button class="ghost-btn" data-community="profile" type="button">Profile</button>
               <button class="ghost-btn" id="headerSignOut" type="button">Sign out</button>`
            : `<a href="/sign-in" data-page="signin" class="nav-signin ${page === "signin" ? "active" : ""}">Sign in</a>
               <a href="/sign-up" data-page="signup" class="nav-signup ${page === "signup" ? "active" : ""}">Sign up</a>`
        }
        <button class="ghost-btn" id="themeToggle" type="button">Theme</button>
      </nav>
    </header>
  `;
}

function footer(member: MemberChrome | null) {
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
        <a href="/privacy" data-page="privacy">Privacy</a>
        <a href="/terms" data-page="terms">Terms</a>
        ${
          member?.signedIn
            ? `<button class="ghost-btn" data-community="safety" type="button">Verify identity</button>`
            : `<a href="/sign-in" data-page="signin">Sign in</a>
               <a href="/sign-up" data-page="signup">Sign up</a>`
        }
      </div>
    </footer>
  `;
}

function homePage() {
  return `
    <section class="hero-stage reveal">
      <div class="hero-copy">
        <p class="eyebrow">A warm hello from the clouds</p>
        <h1>Come sit with us.<br />A circle can start here.</h1>
        <p class="lede">A friendly community for friendship, culture, and group gatherings. Pick an interest, join a drifting cloud, and meet when 3 men and 3 women are ready.</p>
        <div class="chip-row interest-pick" id="heroInterests">
          ${INTERESTS.map((tag, index) => `<button class="chip ${index === 0 ? "active" : ""}" data-hero-tag="${tag}" type="button">${tag}</button>`).join("")}
        </div>
        <div class="hero-actions">
          <a class="note-btn compact" href="/sign-up" data-page="signup">Become a member</a>
          <a class="ghost-btn" href="#try-cloud">Try a cloud</a>
          <a class="ghost-btn" href="/sign-in" data-page="signin">Sign in</a>
        </div>
        <div class="hero-points">
          <span>Handles only</span>
          <span>Groups of six</span>
          <span>No open 1-on-1 chat</span>
        </div>
      </div>
      <div class="hero-visual" id="heroVisual">
        <article class="float-note n1">
          <span id="heroNoteMeta">Online · Yoga</span>
          <strong id="heroNoteTitle">Sunrise stretch circle</strong>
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

    <div class="marquee reveal" aria-hidden="true">
      <div class="marquee-track">
        ${["Yoga at dawn", "Kirtan evenings", "Study circles", "Temple walks", "Shared kitchens", "Poetry under clouds", "Music rooms", "City seva"]
          .concat(["Yoga at dawn", "Kirtan evenings", "Study circles", "Temple walks", "Shared kitchens", "Poetry under clouds", "Music rooms", "City seva"])
          .map((item) => `<span>${item}</span>`)
          .join("")}
      </div>
    </div>

    <section class="band reveal" id="try-cloud">
      <p class="eyebrow">Try it</p>
      <h2>Fill a cloud and feel the circle open</h2>
      <p class="lede">This is a playground, not a real meetup. Tap to join as a man or a woman and watch the lounge appear at 3 + 3.</p>
      <div class="playground glass-card">
        <div class="playground-top">
          <div>
            <p class="eyebrow">Cloud Note</p>
            <h3 id="playTitle">Evening kirtan circle</h3>
            <p class="muted" id="playMeta">Online · worldwide · 24 hours</p>
          </div>
          <div class="chip-row" id="playTags">
            ${INTERESTS.map((tag, index) => `<button class="chip ${index === 1 ? "active" : ""}" data-play-tag="${tag}" type="button">${tag}</button>`).join("")}
          </div>
        </div>
        <div class="meter lg"><span class="men" id="playMenBar"></span><span class="women" id="playWomenBar"></span></div>
        <p class="muted" id="playCount">0/3 Men, 0/3 Women · 0/6 joined</p>
        <div class="hero-actions">
          <button class="ghost-btn" id="joinMan" type="button">Join as a man</button>
          <button class="ghost-btn" id="joinWoman" type="button">Join as a woman</button>
          <button class="note-btn compact" id="resetPlay" type="button">Reset cloud</button>
        </div>
        <p class="notice" id="playNotice">The lounge stays closed until the circle is complete.</p>
      </div>
    </section>

    <section class="band reveal">
      <p class="eyebrow">What we do</p>
      <h2>A softer way to meet in real groups</h2>
      <div class="feature-grid">
        <article class="glass-card lift"><div class="icon-cloud"></div><h3>Cloud Notes</h3><p>Share an interest. Verified members with matching tags can join. The note stays public only while it is open.</p></article>
        <article class="glass-card lift"><div class="icon-cloud"></div><h3>Balanced circles</h3><p>Every gathering needs at least 3 men and 3 women. The lounge and video room appear only when the group is complete.</p></article>
        <article class="glass-card lift"><div class="icon-cloud"></div><h3>Private by default</h3><p>People see your display handle. Legal name, phone, email, and live location stay hidden.</p></article>
      </div>
    </section>

    <section class="band reveal">
      <p class="eyebrow">Why members stay</p>
      <h2>Come for the gathering. Stay for the people.</h2>
      <div class="story-grid">
        <article class="glass-card lift"><span class="story-kicker">01</span><h3>Friendship first</h3><p>Meghadootam is for company, culture, and shared practice. It is not a matchmaking or marriage service.</p></article>
        <article class="glass-card lift"><span class="story-kicker">02</span><h3>Online or nearby</h3><p>Online clouds are worldwide. In-person clouds stay in the same city, with only a coarse area such as “Within 5 km”.</p></article>
        <article class="glass-card lift"><span class="story-kicker">03</span><h3>Quiet endings</h3><p>If a cloud never fills, it drifts away after 24 hours. There is no public failure record.</p></article>
        <article class="glass-card lift"><span class="story-kicker">04</span><h3>Direct chat waits</h3><p>1-on-1 messages stay closed until both people opt in after sharing a filled lounge.</p></article>
      </div>
    </section>

    <section class="band reveal">
      <p class="eyebrow">A day in the clouds</p>
      <h2>From a small note to a real gathering</h2>
      <div class="timeline">
        <article class="glass-card"><span>Morning</span><h3>Drop a Cloud Note</h3><p>“Sunday temple walk, easy pace, everyone welcome.” The note begins to drift.</p></article>
        <article class="glass-card"><span>Afternoon</span><h3>Members join</h3><p>Handles appear. The meter moves. People can leave while the cloud is still open.</p></article>
        <article class="glass-card"><span>Evening</span><h3>The lounge opens</h3><p>At 3 men and 3 women, the six members get a private lounge and a video room.</p></article>
      </div>
    </section>

    <section class="band reveal">
      <p class="eyebrow">Questions</p>
      <h2>A few things people ask before joining</h2>
      <div class="faq">
        <details class="glass-card" open>
          <summary>Is this a dating app?</summary>
          <p>No. Meghadootam is a friendship and culture community. Gatherings stay group-only.</p>
        </details>
        <details class="glass-card">
          <summary>Who can see my real name?</summary>
          <p>Other members see your display handle. Legal name, email, and phone stay private.</p>
        </details>
        <details class="glass-card">
          <summary>What if a cloud does not fill?</summary>
          <p>It dissolves after 24 hours. Participants get a gentle private note, and nothing public remains.</p>
        </details>
        <details class="glass-card">
          <summary>Can I message someone privately?</summary>
          <p>Only after you both opt in, and only after sharing a filled group lounge.</p>
        </details>
      </div>
    </section>

    <section class="cta-band reveal">
      <div>
        <p class="eyebrow">Join the sky</p>
        <h2>Your first cloud can start today</h2>
        <p class="lede">Create a handle, choose your interests, and drop a note. The circle forms when the group is ready.</p>
      </div>
      <div class="hero-actions">
        <a class="note-btn compact" href="/sign-up" data-page="signup">Sign up free</a>
        <a class="ghost-btn" href="/sign-in" data-page="signin">I already have an account</a>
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

function safetyPage(member: MemberChrome | null) {
  return `
    <section class="page-hero reveal">
      <p class="eyebrow">Safety</p>
      <h1>Trust, held quietly</h1>
      <p class="lede">Verification, privacy, and group-only meetings are part of the product, not an extra setting.</p>
      <div class="hero-actions">
        ${
          member?.signedIn
            ? `<button class="note-btn compact" data-community="safety" type="button">Verify my identity</button>`
            : `<a class="note-btn compact" href="/sign-in" data-page="signin">Sign in to verify</a>`
        }
      </div>
    </section>
    <section class="feature-grid reveal">
      <article class="glass-card"><h3>Verified Member</h3><p>Identity checks confirm a member without storing ID photos or document numbers on Meghadootam.</p></article>
      <article class="glass-card"><h3>Handles only</h3><p>Chat hides phone numbers, emails, and social handles. Profiles never show legal name or contact details.</p></article>
      <article class="glass-card"><h3>Block and report</h3><p>Members can block someone, report harm, and keep direct messages closed until both people agree.</p></article>
    </section>
  `;
}

function privacyPage() {
  return `
    <section class="page-hero reveal">
      <p class="eyebrow">Privacy policy · draft</p>
      <h1>How Meghadootam treats your information</h1>
      <p class="lede">This draft is for closed beta and store review. It will be legally reviewed before public launch.</p>
    </section>
    <article class="glass-card legal-page reveal">
      <h2>Who we are</h2>
      <p>Meghadootam is a community app for friendship, culture, and group gatherings. It is not a dating or marriage service. The product is powered by Smart Meetup.</p>
      <h2>What other members can see</h2>
      <p>Other members see your display handle, avatar or optional photo, interest tags, verified badge, and city or neighborhood if you leave that setting on. They never see your legal name, email, phone number, social handles, or identity documents.</p>
      <h2>What we collect</h2>
      <p>We collect account details needed to sign in, onboarding choices, Cloud Notes you drop or join, lounge messages, reports, and device tokens if notifications are enabled. Location is stored as a city or neighborhood name only. Live GPS coordinates are not sent to the server.</p>
      <h2>Identity verification</h2>
      <p>Verified Member checks are handled by Persona when those keys are configured. Meghadootam stores verification status, inquiry ID, and verified city. Raw ID images and document numbers are not stored or shown in the app.</p>
      <h2>Messages and safety</h2>
      <p>Group chat is the default. Direct messages stay closed until two members share a filled lounge and both opt in. Phone numbers, emails, and social handles in chat are hidden. Members can block and report. Reports are reviewed by admins.</p>
      <h2>Cloud Notes</h2>
      <p>A Cloud Note that does not reach 3 men and 3 women dissolves after 24 hours. Dissolved notes leave no public failure record.</p>
      <h2>Deletion</h2>
      <p>You can delete your account from Profile. Deletion removes your private profile, signs you out, and anonymizes messages you sent. Contact the team if you need help with a deletion request.</p>
      <h2>Contact</h2>
      <p>Questions about privacy can be sent from the Contact page.</p>
    </article>
  `;
}

function termsPage() {
  return `
    <section class="page-hero reveal">
      <p class="eyebrow">Terms of use · draft</p>
      <h1>The community rules for Meghadootam</h1>
      <p class="lede">This draft is for closed beta and store review. It will be legally reviewed before public launch.</p>
    </section>
    <article class="glass-card legal-page reveal">
      <h2>A friendship community</h2>
      <p>Meghadootam is for group friendship and culture. Dating, marriage matching, and romantic pressure are not allowed. Meetups need at least 6 people, with 3 men and 3 women.</p>
      <h2>Your account</h2>
      <p>You must be old enough to use the app under the store rating we publish, currently intended for adults 18 and over. Keep your sign-in details private. Use a display handle, not your legal name, in public spaces.</p>
      <h2>Identity masking</h2>
      <p>Do not ask other members for legal names, phone numbers, emails, or social handles. Do not post those details in chat. The app hides them when it can, and you must still respect the rule.</p>
      <h2>Verification</h2>
      <p>Cloud Notes and in-person gatherings require a Verified Member badge. In-person notes are limited to members verified in the same city. Verification does not make Meghadootam responsible for offline conduct, and members should still meet in public group settings.</p>
      <h2>User content</h2>
      <p>You are responsible for notes, messages, and reports you submit. Harassment, hate, sexual content, scams, and fake profiles are not allowed. We may remove content, suspend accounts, and review reports.</p>
      <h2>Safety tools</h2>
      <p>Use block and report when something feels wrong. Direct connections stay closed until both people opt in after a shared filled lounge.</p>
      <h2>Account deletion</h2>
      <p>You may delete your account at any time from Profile. Some safety records may be kept for a limited time when needed to investigate harm.</p>
      <h2>Contact</h2>
      <p>Questions about these terms can be sent from the Contact page.</p>
    </article>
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
    <section class="auth-stage reveal visible">
      <div class="glass-card auth-panel">
        <p class="eyebrow">${kind === "signup" ? "Join the community" : "Welcome back"}</p>
        <h1>${kind === "signup" ? "Create your Meghadootam account" : "Sign in to Meghadootam"}</h1>
        <p class="lede">${kind === "signup" ? "Sign up to drop Cloud Notes, join circles, and keep your legal identity private." : "Use the same account to return to your clouds and lounges."}</p>
        ${
          clerkReady
            ? `<div id="clerk-auth"></div>`
            : error
              ? ""
              : `<p class="lede">Opening sign-in…</p>`
        }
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

export function publicSiteView(
  page: PublicPage,
  clerkReady: boolean,
  notice: string,
  error: string,
  member: MemberChrome | null = null,
) {
  const body =
    page === "how"
      ? howPage()
      : page === "community"
        ? communityPage()
        : page === "safety"
          ? safetyPage(member)
          : page === "contact"
            ? contactPage(notice, error)
            : page === "privacy"
              ? privacyPage()
              : page === "terms"
                ? termsPage()
            : page === "signin"
              ? authPage("signin", clerkReady, error)
              : page === "signup"
                ? authPage("signup", clerkReady, error)
                : homePage();

  return `
    <div class="public-site">
      ${clouds()}
      ${header(page, member)}
      <main class="public-main">${body}</main>
      ${footer(member)}
    </div>
  `;
}

function pageFromLink(link: HTMLAnchorElement): PublicPage {
  const marked = link.dataset.page as PublicPage | undefined;
  if (marked) return marked;
  return pageFromPath(new URL(link.href, window.location.origin).pathname);
}

export function bindPublicChrome(
  onNavigate: (page: PublicPage) => void,
  onTheme: () => void,
  onCommunity?: (tab: "home" | "safety" | "profile") => void,
  onSignOut?: () => void,
) {
  document.querySelectorAll<HTMLAnchorElement>("a[data-page]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      onNavigate(pageFromLink(link));
    });
  });
  document.querySelectorAll<HTMLButtonElement>("[data-community]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const tab = button.dataset.community;
      if (tab === "home" || tab === "safety" || tab === "profile") onCommunity?.(tab);
    });
  });
  document.querySelector<HTMLButtonElement>("#memberAvatar")?.addEventListener("click", () => {
    onCommunity?.("profile");
  });
  document.querySelector<HTMLButtonElement>("#headerSignOut")?.addEventListener("click", () => {
    onSignOut?.();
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
    { threshold: 0.12 },
  );
  document.querySelectorAll(".reveal").forEach((node) => observer.observe(node));
  bindHomePlay();
  bindHeroInterests();
  bindCloudPuffs();
  bindParallax();
}

function bindHeroInterests() {
  const title = document.querySelector<HTMLElement>("#heroNoteTitle");
  const meta = document.querySelector<HTMLElement>("#heroNoteMeta");
  if (!title || !meta) return;
  document.querySelectorAll<HTMLButtonElement>("[data-hero-tag]").forEach((button) => {
    button.onclick = () => {
      document.querySelectorAll("[data-hero-tag]").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      const tag = button.dataset.heroTag ?? "Yoga";
      title.textContent = `${tag} circle`;
      meta.textContent = `Online · ${tag}`;
    };
  });
}

function bindCloudPuffs() {
  document.querySelectorAll<HTMLButtonElement>(".sky .cloud").forEach((cloud) => {
    cloud.onclick = () => {
      cloud.classList.remove("puff");
      void cloud.offsetWidth;
      cloud.classList.add("puff");
      window.setTimeout(() => cloud.classList.remove("puff"), 560);
    };
  });
}

function bindParallax() {
  const visual = document.querySelector<HTMLElement>("#heroVisual");
  if (!visual || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  visual.addEventListener("pointermove", (event) => {
    const rect = visual.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    visual.style.setProperty("--tilt-x", `${(y * -8).toFixed(2)}deg`);
    visual.style.setProperty("--tilt-y", `${(x * 10).toFixed(2)}deg`);
  });
  visual.addEventListener("pointerleave", () => {
    visual.style.setProperty("--tilt-x", "0deg");
    visual.style.setProperty("--tilt-y", "0deg");
  });
}

function bindHomePlay() {
  const menBar = document.querySelector<HTMLElement>("#playMenBar");
  const womenBar = document.querySelector<HTMLElement>("#playWomenBar");
  const count = document.querySelector<HTMLElement>("#playCount");
  const notice = document.querySelector<HTMLElement>("#playNotice");
  const title = document.querySelector<HTMLElement>("#playTitle");
  if (!menBar || !womenBar || !count || !notice || !title) return;

  let men = 0;
  let women = 0;

  const paint = () => {
    menBar.style.width = `${(men / 3) * 100}%`;
    womenBar.style.width = `${(women / 3) * 100}%`;
    count.textContent = `${men}/3 Men, ${women}/3 Women · ${men + women}/6 joined`;
    notice.textContent =
      men === 3 && women === 3
        ? "The circle is complete. In the real app, a lounge and video room would open now."
        : "The lounge stays closed until the circle is complete.";
  };

  document.querySelectorAll<HTMLButtonElement>("[data-play-tag]").forEach((button) => {
    button.onclick = () => {
      document.querySelectorAll("[data-play-tag]").forEach((item) => item.classList.remove("active"));
      button.classList.add("active");
      title.textContent = `${button.dataset.playTag} circle`;
    };
  });
  document.querySelector<HTMLButtonElement>("#joinMan")!.onclick = () => {
    if (men < 3) men += 1;
    paint();
  };
  document.querySelector<HTMLButtonElement>("#joinWoman")!.onclick = () => {
    if (women < 3) women += 1;
    paint();
  };
  document.querySelector<HTMLButtonElement>("#resetPlay")!.onclick = () => {
    men = 0;
    women = 0;
    paint();
  };
  paint();
}

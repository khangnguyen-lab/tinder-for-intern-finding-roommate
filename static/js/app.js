/* ═══════════════════════════════════════════════════════════════════════════
   InternRoomie SPA — hash router, swipe deck with spring physics, iMessage
   chat over WebSocket, onboarding wizard, admin console.
   Design per .claude/skills/apple-design · apple-motion · apple-copy
   ═══════════════════════════════════════════════════════════════════════════ */

"use strict";

/* ── DOM roots + helpers ───────────────────────────────────────────────────── */

const $app = document.getElementById("app");
const $overlay = document.getElementById("overlay-root");
const $toasts = document.getElementById("toast-root");

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}

function parseISO(iso) {
  if (!iso) return null;
  // Backend stores naive UTC — normalize so local rendering is correct.
  return new Date(/Z$|[+-]\d{2}:?\d{2}$/.test(iso) ? iso : iso + "Z");
}

function timeAgo(iso) {
  const d = parseISO(iso);
  if (!d) return "";
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return "now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 7 * 86400) return d.toLocaleDateString([], { weekday: "short" });
  return d.toLocaleDateString([], { month: "numeric", day: "numeric" });
}

function dayLabel(iso) {
  const d = parseISO(iso);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const that = new Date(d); that.setHours(0, 0, 0, 0);
  const days = Math.round((today - that) / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  return d.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
}

function fmtDateRange(a, b) {
  const opts = { month: "short", day: "numeric" };
  const da = new Date(a + "T00:00:00"), db = new Date(b + "T00:00:00");
  return `${da.toLocaleDateString([], opts)} – ${db.toLocaleDateString([], opts)}`;
}

function money(n) { return "$" + Number(n).toLocaleString(); }

/* Deterministic gradient avatar from a name */
function hue(name) {
  let h = 0;
  for (const c of String(name)) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}
function gradientFor(name) {
  const h = hue(name || "?");
  return `linear-gradient(135deg,hsl(${h},62%,52%),hsl(${(h + 42) % 360},62%,40%))`;
}
function avatarStyle(profile, fallbackName) {
  const name = (profile && profile.name) || fallbackName || "?";
  const url = profile && profile.photo_urls && profile.photo_urls[0];
  // Layer the gradient under the photo — if the image fails, the gradient shows.
  if (url) return `background-image:url('${esc(url)}'), ${gradientFor(name)}`;
  return `background:${gradientFor(name)}`;
}
function initials(name) {
  return String(name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

function toast(message, kind = "info") {
  const icon = kind === "ok" ? ICON.check : kind === "err" ? ICON.alert : ICON.spark;
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.innerHTML = `${icon}<span>${esc(message)}</span>`;
  $toasts.appendChild(el);
  setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 320); }, 3200);
}

function scoreRing(score, size = 46) {
  const r = 19, c = 2 * Math.PI * r;
  const off = c * (1 - Math.min(score, 100) / 100);
  return `
    <div class="score-ring" style="width:${size}px;height:${size}px" title="${score}% compatible">
      <svg viewBox="0 0 46 46" fill="none">
        <circle class="track" cx="23" cy="23" r="${r}" stroke-width="3.5"/>
        <circle class="val" cx="23" cy="23" r="${r}" stroke-width="3.5" stroke-linecap="round"
          stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/>
      </svg>
      <span class="pct tnum">${score}</span>
    </div>`;
}

/* ── Icons — inline SVG, 1.8 stroke, SF-symbol feel ───────────────────────── */

const I = (paths, vb = "0 0 24 24") =>
  `<svg viewBox="${vb}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

const ICON = {
  home: I(`<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>`),
  cards: I(`<rect x="6.5" y="3.5" width="13" height="17" rx="2.5"/><path d="M4.5 7 3 17.5c-.2 1.1.5 2.1 1.6 2.3l1.9.4"/>`),
  chat: I(`<path d="M21 12a8.5 8.5 0 0 1-8.5 8.5c-1.3 0-2.6-.3-3.7-.8L3 21l1.4-5A8.5 8.5 0 1 1 21 12Z"/>`),
  person: I(`<circle cx="12" cy="8" r="3.6"/><path d="M4.8 20c.9-3.5 3.8-5.4 7.2-5.4s6.3 1.9 7.2 5.4"/>`),
  shield: I(`<path d="M12 3 5 5.8v5.4c0 4.4 3 8 7 9.8 4-1.8 7-5.4 7-9.8V5.8L12 3Z"/><path d="m9.2 11.8 2 2 3.6-3.9"/>`),
  heart: I(`<path d="M12 20.3 4.8 13a4.6 4.6 0 0 1 0-6.5 4.5 4.5 0 0 1 6.4 0l.8.8.8-.8a4.5 4.5 0 0 1 6.4 0 4.6 4.6 0 0 1 0 6.5L12 20.3Z"/>`),
  heartFill: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21 4.2 13.2a5.1 5.1 0 0 1 0-7.2 5 5 0 0 1 7.1 0l.7.7.7-.7a5 5 0 0 1 7.1 0 5.1 5.1 0 0 1 0 7.2L12 21Z"/></svg>`,
  x: I(`<path d="M6 6l12 12M18 6 6 18"/>`),
  info: I(`<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 8h.01"/>`),
  check: I(`<path d="m5 12.5 4.5 4.5L19 7.5"/>`),
  alert: I(`<path d="M12 4 2.8 20h18.4L12 4Z"/><path d="M12 10v4.5"/><path d="M12 17.5h.01"/>`),
  spark: I(`<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>`),
  sun: I(`<circle cx="12" cy="12" r="4"/><path d="M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M19.1 4.9l-1.8 1.8M6.7 17.3l-1.8 1.8"/>`),
  moon: I(`<path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z"/>`),
  out: I(`<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="m10 8-4 4 4 4"/><path d="M6 12h10"/>`),
  send: I(`<path d="M4.5 12 20 4.5 15 19.5l-3-6-7.5-1.5Z"/><path d="M12 12l8-7.5"/>`),
  doc: I(`<path d="M7 3.5h7L19 8.5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V5A1.5 1.5 0 0 1 6.5 3.5Z"/><path d="M14 3.5V9h5"/>`),
  upload: I(`<path d="M12 16V5"/><path d="m7 9.5 5-5 5 5"/><path d="M5 19.5h14"/>`),
  clock: I(`<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>`),
  pin: I(`<path d="M12 21s-6.8-5.4-6.8-10.5a6.8 6.8 0 1 1 13.6 0C18.8 15.6 12 21 12 21Z"/><circle cx="12" cy="10.3" r="2.3"/>`),
  cal: I(`<rect x="4" y="5.5" width="16" height="15" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>`),
  cash: I(`<rect x="3" y="6.5" width="18" height="11" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9.5h.01M17.5 14.5h.01"/>`),
  plus: I(`<path d="M12 5.5v13M5.5 12h13"/>`),
  flag: I(`<path d="M6 21V4.5"/><path d="M6 5h11.5l-2 4 2 4H6"/>`),
  ban: I(`<circle cx="12" cy="12" r="8.5"/><path d="m6.3 6.3 11.4 11.4"/>`),
  sparkle: I(`<path d="M12 4.5c.7 3.5 2.5 5.3 6 6-3.5.7-5.3 2.5-6 6-.7-3.5-2.5-5.3-6-6 3.5-.7 5.3-2.5 6-6Z"/>`),
  arrowR: I(`<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>`),
  eye: I(`<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/>`),
};

/* ── Theme ─────────────────────────────────────────────────────────────────── */

const Theme = {
  get() { return document.documentElement.dataset.theme || "light"; },
  set(mode, persist = true) {
    document.documentElement.dataset.theme = mode;
    if (persist) { try { localStorage.setItem("ir-theme", mode); } catch {} }
    const btn = document.getElementById("theme-btn");
    if (btn) btn.innerHTML = mode === "dark" ? ICON.sun : ICON.moon;
  },
  toggle() { this.set(this.get() === "dark" ? "light" : "dark"); },
  boot() {
    // Follow system changes only while the user hasn't chosen explicitly.
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
      try { if (!localStorage.getItem("ir-theme")) this.set(e.matches ? "dark" : "light", false); } catch {}
    });
  },
};

/* ── State + router ────────────────────────────────────────────────────────── */

const state = {
  user: null,
  profile: null,
  matches: [],
  unread: 0,
  candidates: null,
  view: "",
  chatMatchId: null,
  booted: false,
};

const wizard = { step: 0, data: {}, docFile: null };

function nav(hash) { location.hash = hash; }

function homeFor(u) {
  if (!u) return "#/";
  if (u.is_admin) return "#/admin";
  if (!u.has_profile) return "#/onboarding";
  if (!u.is_verified) return "#/pending";
  return "#/swipe";
}

const routes = {
  "": viewLanding,
  login: viewLogin,
  signup: viewSignup,
  onboarding: viewOnboarding,
  pending: viewPending,
  swipe: viewSwipe,
  matches: viewMatches,
  profile: viewProfile,
  admin: viewAdmin,
};
const AUTH_ONLY = ["onboarding", "pending", "swipe", "matches", "profile", "admin"];

function parseHash() {
  const parts = location.hash.replace(/^#\/?/, "").split("/");
  return { name: parts[0] || "", arg: parts[1] || null };
}

async function render() {
  const { name, arg } = parseHash();
  if (AUTH_ONLY.includes(name) && !state.user) return nav("#/login");
  if (["login", "signup"].includes(name) && state.user) return nav(homeFor(state.user));
  state.view = name;
  $overlay.innerHTML = "";
  const view = routes[name] || viewLanding;
  await view(arg);
  window.scrollTo(0, 0);
}

/* ── Shell (glass nav) ─────────────────────────────────────────────────────── */

function shell(contentHtml, { activeKey = "", fullBleed = false } = {}) {
  const u = state.user;
  let links = "";
  if (u && !u.is_admin && u.is_verified) {
    links += navLink("#/swipe", "swipe", ICON.cards, "Discover", activeKey);
    links += navLink("#/matches", "matches", ICON.chat, "Matches", activeKey, state.unread);
  }
  if (u && u.has_profile) links += navLink("#/profile", "profile", ICON.person, "Profile", activeKey);
  if (u && u.is_admin) links += navLink("#/admin", "admin", ICON.shield, "Admin", activeKey);

  const right = u
    ? `${links}
       <button class="icon-btn" id="theme-btn" aria-label="Switch theme">${Theme.get() === "dark" ? ICON.sun : ICON.moon}</button>
       <button class="icon-btn" id="logout-btn" aria-label="Sign out" title="Sign out">${ICON.out}</button>`
    : `<a class="nav-link" href="#/login">Log in</a>
       <button class="icon-btn" id="theme-btn" aria-label="Switch theme">${Theme.get() === "dark" ? ICON.sun : ICON.moon}</button>
       <a class="btn btn-primary btn-sm" href="#/signup">Get started</a>`;

  $app.innerHTML = `
    <header class="nav">
      <div class="nav-inner">
        <a class="nav-logo" href="${u ? esc(homeFor(u)) : "#/"}">${ICON.home}<span>InternRoomie</span></a>
        ${right}
      </div>
    </header>
    <main class="page ${fullBleed ? "" : ""}">${contentHtml}</main>`;

  const themeBtn = document.getElementById("theme-btn");
  if (themeBtn) themeBtn.onclick = () => Theme.toggle();
  const logoutBtn = document.getElementById("logout-btn");
  if (logoutBtn) logoutBtn.onclick = async () => {
    await api.logout().catch(() => {});
    Socket.disconnect();
    state.user = null; state.profile = null; state.matches = []; state.unread = 0; state.candidates = null;
    nav("#/");
  };
}

function navLink(href, key, icon, label, activeKey, badge = 0) {
  return `<a class="nav-link ${key === activeKey ? "on" : ""}" href="${href}">
    ${icon}<span class="txt">${label}</span>
    ${badge > 0 ? `<span class="badge tnum">${badge > 9 ? "9+" : badge}</span>` : ""}
  </a>`;
}

function refreshBadge() {
  const link = document.querySelector('.nav-link[href="#/matches"]');
  if (!link) return;
  let b = link.querySelector(".badge");
  if (state.unread > 0) {
    if (!b) { b = document.createElement("span"); b.className = "badge tnum"; link.appendChild(b); }
    b.textContent = state.unread > 9 ? "9+" : state.unread;
  } else if (b) b.remove();
}

/* Scroll reveals */
function armReveals() {
  const els = document.querySelectorAll(".reveal");
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e, i) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.15 });
  els.forEach((el) => io.observe(el));
}

/* ── View · Landing ────────────────────────────────────────────────────────── */

function mockCard() {
  const h = hue("Maya Patel");
  return `
    <div class="hero-visual reveal">
      <div class="mock-card back-2"></div>
      <div class="mock-card back-1"></div>
      <div class="mock-card front">
        <div class="mock-stamp">LIKE</div>
        <div class="mock-ring">${scoreRing(92)}</div>
        <div class="mock-photo" style="background:linear-gradient(135deg,hsl(${h},62%,52%),hsl(${(h + 42) % 360},62%,40%))">
          <span class="mono">MP</span>
        </div>
        <div class="mock-meta">
          <div class="nm">Maya, Figma</div>
          <div class="co">San Francisco · Jun – Aug</div>
          <div class="mock-chips">
            <span class="chip">${ICON.check} Budgets align</span>
            <span class="chip">${ICON.check} Early birds</span>
          </div>
        </div>
      </div>
    </div>`;
}

function viewLanding() {
  const signals = [
    ["Budget overlap", 30], ["Cleanliness", 20], ["Sleep schedule", 15],
    ["Guests", 15], ["Smoking", 10], ["Drinking", 10],
  ];
  shell(`
    <section class="hero">
      <span class="eyebrow t-caption">${ICON.sparkle} Built for internship season</span>
      <h1 class="t-hero">Your city. Your dates.<br/>Your kind of clean.</h1>
      <p class="sub">Swipe on verified interns headed to the same city, on the same dates, with budgets and habits that actually fit yours.</p>
      <div class="cta-row">
        <a class="btn btn-primary btn-lg" href="#/signup">Get started</a>
        <a class="btn btn-quiet btn-lg" href="#/login">I have an account ${ICON.arrowR}</a>
      </div>
      ${mockCard()}
    </section>

    <section class="section section-alt">
      <div class="section-inner">
        <div class="section-head reveal">
          <span class="t-caption">Why it works</span>
          <h2 class="t-title1">Real interns. Real fit.</h2>
          <p>No randoms, no guesswork. Every profile is checked, every match is scored.</p>
        </div>
        <div class="grid3">
          <div class="feature-card reveal">
            <div class="f-icon">${ICON.shield}</div>
            <h3>Verified, by hand.</h3>
            <p>Every intern uploads a real offer letter. We review each one before they can swipe. No letter, no deck.</p>
          </div>
          <div class="feature-card reveal">
            <div class="f-icon">${ICON.sparkle}</div>
            <h3>Matched on 6 signals.</h3>
            <p>Budget, cleanliness, sleep, guests, smoking, drinking — weighted into one honest score, with the reasons on every card.</p>
          </div>
          <div class="feature-card reveal">
            <div class="f-icon">${ICON.chat}</div>
            <h3>Messages land instantly.</h3>
            <p>Match and start planning in real time — typing indicators, read receipts, and match alerts the moment they happen.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-inner">
        <div class="section-head reveal">
          <span class="t-caption">How it works</span>
          <h2 class="t-title1">Three steps to move-in.</h2>
        </div>
        <div class="steps">
          <div class="step reveal"><div class="num tnum">1</div><h3>Verify</h3><p>Create your profile and upload your offer letter. Review usually takes under a day.</p></div>
          <div class="step reveal"><div class="num tnum">2</div><h3>Swipe</h3><p>See only interns in your city with overlapping dates and budgets — ranked by fit.</p></div>
          <div class="step reveal"><div class="num tnum">3</div><h3>Move in</h3><p>Match, chat, and lock in a place together before the summer rush.</p></div>
        </div>
      </div>
    </section>

    <section class="section section-alt">
      <div class="section-inner">
        <div class="section-head reveal">
          <span class="t-caption">The score</span>
          <h2 class="t-title1">Compatibility, out of 100.</h2>
          <p>Hard filters first — city, dates, budget. Then six lifestyle signals, each weighted.</p>
        </div>
        <div class="signals reveal" id="signals">
          ${signals.map(([n, p]) => `
            <div class="signal">
              <span class="s-name">${n}</span>
              <span class="s-bar"><i data-w="${(p / 30) * 100}"></i></span>
              <span class="s-pts tnum">${p}</span>
            </div>`).join("")}
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-inner landing-cta reveal">
        <h2 class="t-title1">Summer's short.<br/>Find your roommate first.</h2>
        <p>Free for interns. Takes about four minutes.</p>
        <a class="btn btn-primary btn-lg" href="#/signup">Get started</a>
      </div>
    </section>

    <footer class="footer">
      <div class="footer-inner">
        <span>InternRoomie — roommate matching for internship season.</span>
        <span>Python · FastAPI · no trackers, ever.</span>
      </div>
    </footer>
  `);
  armReveals();
  // Animate signal bars when revealed
  const sig = document.getElementById("signals");
  if (sig) {
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        sig.querySelectorAll("i[data-w]").forEach((bar, i) => {
          setTimeout(() => { bar.style.width = bar.dataset.w + "%"; }, 80 * i);
        });
        io.disconnect();
      });
    }, { threshold: 0.4 });
    io.observe(sig);
  }
}

/* ── Views · Auth ──────────────────────────────────────────────────────────── */

function authForm({ title, lede, cta, altHtml, demo = false, onSubmit }) {
  shell(`
    <div class="auth-wrap">
      <div class="auth-card">
        <h2 class="t-title2">${title}</h2>
        <p class="lede">${lede}</p>
        <div id="form-error"></div>
        <form id="auth-form" novalidate>
          <div class="field">
            <label for="f-email">Email</label>
            <input id="f-email" type="email" autocomplete="email" required placeholder="you@school.edu" />
          </div>
          <div class="field">
            <label for="f-pass">Password</label>
            <input id="f-pass" type="password" autocomplete="${demo ? "current-password" : "new-password"}" required placeholder="${demo ? "Your password" : "8+ characters"}" />
          </div>
          <button class="btn btn-primary btn-block" id="auth-submit" type="submit">${cta}</button>
        </form>
        <p class="alt">${altHtml}</p>
        ${demo ? `
        <div class="demo-hint">
          <b>Demo accounts</b> — tap to fill<br/>
          Intern <code data-e="alice@example.com" data-p="Password123!">alice@example.com</code> ·
          Admin <code data-e="admin@internroomie.com" data-p="Admin123!">admin@internroomie.com</code>
        </div>` : ""}
      </div>
    </div>
  `);
  const form = document.getElementById("auth-form");
  const err = document.getElementById("form-error");
  document.querySelectorAll(".demo-hint code").forEach((c) => {
    c.onclick = () => {
      document.getElementById("f-email").value = c.dataset.e;
      document.getElementById("f-pass").value = c.dataset.p;
    };
  });
  form.onsubmit = async (e) => {
    e.preventDefault();
    err.innerHTML = "";
    const btn = document.getElementById("auth-submit");
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span>`;
    try {
      await onSubmit(
        document.getElementById("f-email").value.trim(),
        document.getElementById("f-pass").value
      );
    } catch (ex) {
      err.innerHTML = `<div class="form-error">${esc(ex.message || "Something went wrong. Try again.")}</div>`;
      btn.disabled = false;
      btn.textContent = cta;
    }
  };
}

function viewLogin() {
  authForm({
    title: "Welcome back.",
    lede: "Your matches missed you.",
    cta: "Log in",
    altHtml: `New here? <a href="#/signup">Create an account</a>`,
    demo: true,
    onSubmit: async (email, pass) => {
      state.user = await api.login(email, pass);
      await afterAuth();
      nav(homeFor(state.user));
    },
  });
}

function viewSignup() {
  authForm({
    title: "Create your account.",
    lede: "Verified interns only — offer letter required.",
    cta: "Continue",
    altHtml: `Already a member? <a href="#/login">Log in</a>`,
    onSubmit: async (email, pass) => {
      state.user = await api.register(email, pass);
      await afterAuth();
      wizard.step = 0; wizard.data = {};
      nav("#/onboarding");
    },
  });
}

async function afterAuth() {
  Socket.connect();
  if (state.user && state.user.has_profile) {
    state.profile = await api.getProfile().catch(() => null);
  }
  if (state.user && state.user.is_verified && !state.user.is_admin) {
    await loadUnread();
  }
}

async function loadUnread() {
  try {
    state.matches = await api.matches();
    state.unread = state.matches.reduce((n, m) => n + (m.unread_count || 0), 0);
  } catch { /* not fatal */ }
}

/* ── View · Onboarding wizard ──────────────────────────────────────────────── */

const STEPS = ["About you", "Your internship", "How you live", "Verification"];

function viewOnboarding() {
  const u = state.user;
  if (u.is_verified && u.has_profile) return nav("#/swipe");
  if (u.has_profile && u.document_status === "PENDING") return nav("#/pending");
  if (u.has_profile && wizard.step < 3) wizard.step = 3; // profile done → verify step

  const d = wizard.data;
  const stepHtml = [stepBasics, stepInternship, stepLifestyle, stepVerify][wizard.step](d);

  shell(`
    <div class="wizard">
      <div class="wizard-progress">
        ${STEPS.map((_, i) => `<span class="seg ${i <= wizard.step ? "done" : ""}"><i></i></span>`).join("")}
      </div>
      <span class="step-label t-caption">Step ${wizard.step + 1} of 4 — ${STEPS[wizard.step]}</span>
      ${stepHtml}
    </div>
  `, { activeKey: "" });

  bindWizard();
}

function stepBasics(d) {
  return `
    <h2 class="t-title2">First, the basics.</h2>
    <p class="step-sub">This is what other interns see on your card.</p>
    <div id="form-error"></div>
    <div class="field"><label>Full name</label><input id="w-name" type="text" value="${esc(d.name || "")}" placeholder="Alex Rivera" /></div>
    <div class="field"><label>School <span style="color:var(--text-3)">(optional)</span></label><input id="w-school" type="text" value="${esc(d.school || "")}" placeholder="State University" /></div>
    <div class="field"><label>Bio <span style="color:var(--text-3)">(optional)</span></label>
      <textarea id="w-bio" maxlength="1000" placeholder="What should a future roommate know?">${esc(d.bio || "")}</textarea>
    </div>
    <div class="wizard-nav">
      <span></span>
      <button class="btn btn-primary" id="w-next">Continue</button>
    </div>`;
}

function stepInternship(d) {
  return `
    <h2 class="t-title2">Where's the internship?</h2>
    <p class="step-sub">You'll only see interns in the same city with overlapping dates.</p>
    <div id="form-error"></div>
    <div class="field"><label>Company</label><input id="w-company" type="text" value="${esc(d.company || "")}" placeholder="Acme Corp" /></div>
    <div class="field"><label>City</label><input id="w-city" type="text" value="${esc(d.internship_city || "")}" placeholder="San Francisco, CA" /></div>
    <div class="field-row">
      <div class="field"><label>Start date</label><input id="w-start" type="date" value="${esc(d.start_date || "")}" /></div>
      <div class="field"><label>End date</label><input id="w-end" type="date" value="${esc(d.end_date || "")}" /></div>
    </div>
    <div class="field">
      <label>Monthly budget (your share of rent)</label>
      <div class="field-row">
        <input id="w-bmin" type="number" min="0" max="20000" step="50" value="${d.budget_min ?? 1000}" />
        <input id="w-bmax" type="number" min="0" max="20000" step="50" value="${d.budget_max ?? 1600}" />
      </div>
      <div class="hint">Min and max, in USD. Candidates must overlap this range.</div>
    </div>
    <div class="wizard-nav">
      <button class="btn btn-secondary" id="w-back">Back</button>
      <button class="btn btn-primary" id="w-next">Continue</button>
    </div>`;
}

function stepLifestyle(d) {
  const seg = (id, options, val) => `
    <div class="segmented" id="${id}">
      ${options.map(([v, label]) => `<button type="button" data-v="${v}" class="${val === v ? "on" : ""}">${label}</button>`).join("")}
    </div>`;
  return `
    <h2 class="t-title2">How you live.</h2>
    <p class="step-sub">Honest answers make better matches. There are no wrong ones.</p>
    <div id="form-error"></div>
    <div class="field">
      <label>Cleanliness — 1 is relaxed, 5 is spotless</label>
      <div class="dots5" id="w-clean">
        ${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-v="${n}" class="${(d.cleanliness || 3) === n ? "on" : ""}">${n}</button>`).join("")}
      </div>
    </div>
    <div class="field"><label>Sleep schedule</label>
      ${seg("w-sleep", [["EARLY_BIRD", "Early bird"], ["FLEXIBLE", "Flexible"], ["NIGHT_OWL", "Night owl"]], d.sleep_schedule || "FLEXIBLE")}
    </div>
    <div class="field"><label>Guests over</label>
      ${seg("w-guests", [["OFTEN", "Often"], ["RARELY", "Rarely"], ["NEVER", "Never"]], d.guests_preference || "RARELY")}
    </div>
    <div class="field"><label>Drinking</label>
      ${seg("w-drink", [["YES", "Yes"], ["OCCASIONALLY", "Sometimes"], ["NO", "No"]], d.drinking || "OCCASIONALLY")}
    </div>
    <div class="switch-row">
      <span class="lbl">I smoke</span>
      <button type="button" class="switch ${d.smoking ? "on" : ""}" id="w-smoke" role="switch" aria-checked="${!!d.smoking}"></button>
    </div>
    <div class="wizard-nav">
      <button class="btn btn-secondary" id="w-back">Back</button>
      <button class="btn btn-primary" id="w-next">Save profile</button>
    </div>`;
}

function stepVerify() {
  const rejected = state.user.document_status === "REJECTED";
  return `
    <h2 class="t-title2">${rejected ? "Let's try that again." : "Last step. Prove the internship."}</h2>
    <p class="step-sub">Upload your offer letter — PDF or a clear photo. A human reviews it, usually within a day. It's never shown to other interns.</p>
    <div id="form-error"></div>
    <div class="dropzone" id="dz" tabindex="0" role="button" aria-label="Upload offer letter">
      ${ICON.upload}
      <div class="dz-title">Drop your offer letter here</div>
      <div class="dz-sub">or click to browse — PDF, JPG, PNG · 5 MB max</div>
    </div>
    <input type="file" id="dz-file" accept="application/pdf,image/jpeg,image/png,image/webp" hidden />
    <div class="wizard-nav">
      <span></span>
      <button class="btn btn-primary" id="w-submit" disabled>Submit for review</button>
    </div>`;
}

function bindWizard() {
  const err = document.getElementById("form-error");
  const fail = (msg) => { err.innerHTML = `<div class="form-error">${esc(msg)}</div>`; window.scrollTo({ top: 0, behavior: "smooth" }); };
  const back = document.getElementById("w-back");
  if (back) back.onclick = () => { wizard.step--; viewOnboarding(); };

  // Segmented + dots + switch bindings
  document.querySelectorAll(".segmented, .dots5").forEach((group) => {
    group.querySelectorAll("button").forEach((b) => {
      b.onclick = () => {
        group.querySelectorAll("button").forEach((x) => x.classList.remove("on"));
        b.classList.add("on");
      };
    });
  });
  const smoke = document.getElementById("w-smoke");
  if (smoke) smoke.onclick = () => {
    smoke.classList.toggle("on");
    smoke.setAttribute("aria-checked", smoke.classList.contains("on"));
  };

  const next = document.getElementById("w-next");
  if (next) next.onclick = async () => {
    const d = wizard.data;
    if (wizard.step === 0) {
      d.name = document.getElementById("w-name").value.trim();
      d.school = document.getElementById("w-school").value.trim() || null;
      d.bio = document.getElementById("w-bio").value.trim() || null;
      if (!d.name) return fail("Your name is the one required field here.");
      wizard.step = 1; viewOnboarding();
    } else if (wizard.step === 1) {
      d.company = document.getElementById("w-company").value.trim();
      d.internship_city = document.getElementById("w-city").value.trim();
      d.start_date = document.getElementById("w-start").value;
      d.end_date = document.getElementById("w-end").value;
      d.budget_min = parseInt(document.getElementById("w-bmin").value, 10);
      d.budget_max = parseInt(document.getElementById("w-bmax").value, 10);
      if (!d.company || !d.internship_city) return fail("Company and city are required.");
      if (!d.start_date || !d.end_date) return fail("Add your start and end dates.");
      if (d.end_date < d.start_date) return fail("End date must be after start date.");
      if (!(d.budget_min >= 0) || !(d.budget_max >= d.budget_min)) return fail("Check the budget range — max must be at least min.");
      wizard.step = 2; viewOnboarding();
    } else if (wizard.step === 2) {
      d.cleanliness = parseInt(document.querySelector("#w-clean .on").dataset.v, 10);
      d.sleep_schedule = document.querySelector("#w-sleep .on").dataset.v;
      d.guests_preference = document.querySelector("#w-guests .on").dataset.v;
      d.drinking = document.querySelector("#w-drink .on").dataset.v;
      d.smoking = document.getElementById("w-smoke").classList.contains("on");
      next.disabled = true; next.innerHTML = `<span class="spinner"></span>`;
      try {
        state.profile = state.user.has_profile
          ? await api.updateProfile(d)
          : await api.createProfile(d);
        state.user.has_profile = true;
        wizard.step = 3;
        viewOnboarding();
      } catch (ex) {
        next.disabled = false; next.textContent = "Save profile";
        fail(ex.message);
      }
    }
  };

  // Step 4 — document upload
  const dz = document.getElementById("dz");
  if (dz) {
    const fileInput = document.getElementById("dz-file");
    const submit = document.getElementById("w-submit");
    const setFile = (f) => {
      if (!f) return;
      wizard.docFile = f;
      dz.classList.add("has-file");
      dz.innerHTML = `${ICON.doc}<div class="dz-title">${esc(f.name)}</div><div class="dz-sub">${(f.size / 1024 / 1024).toFixed(1)} MB — ready to submit</div>`;
      submit.disabled = false;
    };
    dz.onclick = () => fileInput.click();
    dz.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") fileInput.click(); };
    fileInput.onchange = () => setFile(fileInput.files[0]);
    dz.ondragover = (e) => { e.preventDefault(); dz.classList.add("over"); };
    dz.ondragleave = () => dz.classList.remove("over");
    dz.ondrop = (e) => { e.preventDefault(); dz.classList.remove("over"); setFile(e.dataTransfer.files[0]); };
    submit.onclick = async () => {
      submit.disabled = true; submit.innerHTML = `<span class="spinner"></span>`;
      try {
        await api.uploadDocument(wizard.docFile);
        state.user.document_status = "PENDING";
        toast("Offer letter submitted.", "ok");
        nav("#/pending");
      } catch (ex) {
        submit.disabled = false; submit.textContent = "Submit for review";
        fail(ex.message);
      }
    };
  }
}

/* ── View · Pending / verification status ──────────────────────────────────── */

async function viewPending() {
  // Re-check — the admin may have just approved.
  try {
    state.user = await api.me();
  } catch { return nav("#/login"); }
  const u = state.user;
  if (u.is_verified) {
    toast("You're verified.", "ok");
    await loadUnread();
    return nav("#/swipe");
  }
  if (!u.has_profile) return nav("#/onboarding");

  const rejected = u.document_status === "REJECTED";
  const noDoc = !u.document_status;
  shell(`
    <div class="status-wrap">
      <div class="status-card">
        <div class="status-icon ${rejected ? "bad" : noDoc ? "warn" : ""}">
          ${rejected ? ICON.alert : noDoc ? ICON.doc : ICON.clock}
        </div>
        <h2 class="t-title2">${rejected ? "We couldn't verify that." : noDoc ? "One thing missing." : "You're in review."}</h2>
        <p>${rejected
          ? "Your offer letter didn't pass review. Upload a clearer copy — PDF straight from the company works best."
          : noDoc
            ? "Upload your internship offer letter so we can verify you. It's never shown to other interns."
            : "We check every offer letter by hand. Usually under a day — this page refreshes itself."}</p>
        ${rejected || noDoc
          ? `<button class="btn btn-primary" id="reupload">Upload offer letter</button>`
          : `<button class="btn btn-secondary" id="recheck">Check again</button>`}
      </div>
    </div>
  `, { activeKey: "" });

  const re = document.getElementById("reupload");
  if (re) re.onclick = () => { wizard.step = 3; nav("#/onboarding"); };
  const rc = document.getElementById("recheck");
  if (rc) rc.onclick = () => viewPending();

  // Gentle auto-poll while in review
  if (!rejected && !noDoc) {
    clearTimeout(viewPending._t);
    viewPending._t = setTimeout(() => {
      if (state.view === "pending") viewPending();
    }, 20000);
  }
}

/* ── View · Swipe deck ─────────────────────────────────────────────────────── */

async function viewSwipe() {
  if (!state.user.is_verified) return nav("#/pending");
  shell(`
    <div class="deck-page">
      <div class="deck-wrap">
        <div class="deck" id="deck"><div class="center-load"><span class="spinner"></span></div></div>
        <div class="deck-actions" id="deck-actions" hidden>
          <button class="act-btn act-nope" id="btn-nope" aria-label="Pass">${ICON.x}</button>
          <button class="act-btn act-info" id="btn-info" aria-label="View profile">${ICON.info}</button>
          <button class="act-btn act-like" id="btn-like" aria-label="Like">${ICON.heartFill}</button>
        </div>
        <p class="deck-hint" id="deck-hint" hidden><kbd>←</kbd> pass &nbsp;·&nbsp; <kbd>→</kbd> like &nbsp;·&nbsp; <kbd>space</kbd> profile</p>
      </div>
    </div>
  `, { activeKey: "swipe" });

  try {
    state.candidates = await api.candidates();
  } catch (ex) {
    if (ex.status === 400) return nav("#/onboarding");
    if (ex.status === 403) return nav("#/pending");
    toast(ex.message, "err");
    state.candidates = [];
  }
  if (!state.profile) state.profile = await api.getProfile().catch(() => null);
  renderDeck();
}

function renderDeck() {
  const deck = document.getElementById("deck");
  const actions = document.getElementById("deck-actions");
  const hint = document.getElementById("deck-hint");
  if (!deck) return;
  const cs = state.candidates || [];

  if (cs.length === 0) {
    actions.hidden = true; hint.hidden = true;
    deck.innerHTML = `
      <div class="empty">
        ${ICON.cards}
        <h3>That's everyone for now.</h3>
        <p>You've seen every verified intern in ${esc(state.profile?.internship_city || "your city")} with matching dates. New people show up after each review batch.</p>
        <a class="btn btn-secondary" href="#/matches">Open your matches</a>
      </div>`;
    return;
  }

  actions.hidden = false; hint.hidden = false;
  deck.innerHTML = "";
  // Render top 3, bottom-most first
  const visible = cs.slice(0, 3);
  for (let i = visible.length - 1; i >= 0; i--) {
    deck.appendChild(buildCard(visible[i], i));
  }
  armTopCard();
}

function buildCard(cand, depth) {
  const p = cand.profile;
  const el = document.createElement("div");
  el.className = "swipe-card" + (depth > 0 ? " behind" : "");
  el.dataset.userId = p.user_id;
  const photo = p.photo_urls && p.photo_urls[0];
  el.innerHTML = `
    <div class="sc-photo" style="${photo
      ? `background-image:url('${esc(photo)}'), ${gradientFor(p.name)}`
      : `background:${gradientFor(p.name)}`}">
      ${photo ? "" : `<span class="mono">${initials(p.name)}</span>`}
    </div>
    <div class="sc-scrim"></div>
    <div class="sc-topbar">${scoreRing(cand.score)}</div>
    <div class="stamp stamp-like">LIKE</div>
    <div class="stamp stamp-nope">NOPE</div>
    <div class="sc-info">
      <div class="sc-name">${esc(p.name)} <small>· ${esc(p.company)}</small></div>
      <div class="sc-meta">
        ${ICON.pin} ${esc(p.internship_city)} &nbsp; ${ICON.cal} ${fmtDateRange(p.start_date, p.end_date)} &nbsp; ${ICON.cash} <span class="tnum">${money(p.budget_min)}–${money(p.budget_max)}</span>
      </div>
      <div class="sc-chips">
        ${(cand.reasons || []).slice(0, 3).map((r) => `<span class="chip">${ICON.check} ${esc(r)}</span>`).join("")}
      </div>
    </div>`;
  applyDepth(el, depth, 0);
  return el;
}

function applyDepth(el, depth, progress) {
  el.style.zIndex = String(10 - depth);
  if (depth <= 0) return;
  const scale = Math.min(1, 0.94 + 0.03 * (2 - depth) + 0.06 * progress);
  const y = Math.max(0, 16 * depth * (1 - progress));
  el.style.transform = `scale(${scale}) translateY(${y}px)`;
}

/* Drag physics per apple-motion spec */
const drag = { active: false, id: null, x: 0, y: 0, startX: 0, startY: 0, el: null, t0: 0 };

function armTopCard() {
  const deck = document.getElementById("deck");
  if (!deck) return;
  const top = deck.querySelector(".swipe-card:not(.behind)");
  if (!top) return;

  top.addEventListener("pointerdown", (e) => {
    if (drag.active || document.querySelector(".fling")) return;
    drag.active = true; drag.el = top; drag.id = e.pointerId;
    drag.startX = e.clientX; drag.startY = e.clientY; drag.x = 0; drag.y = 0; drag.t0 = performance.now();
    top.setPointerCapture(e.pointerId);
    top.classList.remove("snapback");
  });

  top.addEventListener("pointermove", (e) => {
    if (!drag.active || e.pointerId !== drag.id) return;
    drag.x = e.clientX - drag.startX;
    drag.y = e.clientY - drag.startY;
    positionCard(top, drag.x, drag.y);
    const progress = Math.min(Math.abs(drag.x) / 120, 1);
    const behinds = document.querySelectorAll(".swipe-card.behind");
    behinds.forEach((b, i) => applyDepth(b, i + 1, progress));
  });

  const finish = (e) => {
    if (!drag.active || (e.pointerId !== undefined && e.pointerId !== drag.id)) return;
    drag.active = false;
    const x = drag.x, y = drag.y;
    if (Math.abs(x) >= 90) {
      flingCard(top, x > 0, y);
    } else {
      top.classList.add("snapback");
      top.style.transform = "";
      resetStamps(top);
      setTimeout(() => top.classList.remove("snapback"), 380);
      document.querySelectorAll(".swipe-card.behind").forEach((b, i) => applyDepth(b, i + 1, 0));
    }
  };
  top.addEventListener("pointerup", finish);
  top.addEventListener("pointercancel", finish);
}

function positionCard(el, x, y) {
  const rot = Math.max(-14, Math.min(14, x * 0.06));
  el.style.transform = `translate(${x}px, ${y * 0.5}px) rotate(${rot}deg)`;
  const like = el.querySelector(".stamp-like");
  const nope = el.querySelector(".stamp-nope");
  if (like) like.style.opacity = String(Math.max(0, Math.min(1, x / 90)));
  if (nope) nope.style.opacity = String(Math.max(0, Math.min(1, -x / 90)));
}

function resetStamps(el) {
  el.querySelectorAll(".stamp").forEach((s) => { s.style.opacity = "0"; });
}

function flingCard(el, liked, lastY = 0) {
  const cand = (state.candidates || [])[0];
  if (!cand) return;
  const stamp = el.querySelector(liked ? ".stamp-like" : ".stamp-nope");
  if (stamp) stamp.style.opacity = "1";
  el.classList.add("fling");
  const exitX = (liked ? 1 : -1) * (window.innerWidth * 0.7 + 200);
  el.style.transform = `translate(${exitX}px, ${lastY * 0.5 - 30}px) rotate(${liked ? 18 : -18}deg)`;
  el.style.opacity = "0";

  // Optimistic: advance the deck immediately after the fling
  state.candidates.shift();
  setTimeout(() => {
    // Promote remaining cards with a settle spring
    renderDeck();
  }, 290);

  api.swipe(cand.profile.user_id, liked)
    .then((res) => {
      if (res.matched) showMatchPop(res.matched_profile, res.match_id);
    })
    .catch((ex) => {
      if (ex.status !== 409) toast(ex.message, "err");
    });
}

function swipeByButton(liked) {
  const deck = document.getElementById("deck");
  const top = deck && deck.querySelector(".swipe-card:not(.behind)");
  if (!top || document.querySelector(".fling")) return;
  flingCard(top, liked);
}

/* Keyboard shortcuts */
document.addEventListener("keydown", (e) => {
  if (state.view !== "swipe") return;
  if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) return;
  if (e.key === "ArrowRight") swipeByButton(true);
  else if (e.key === "ArrowLeft") swipeByButton(false);
  else if (e.key === " ") { e.preventDefault(); openTopProfile(); }
});

document.addEventListener("click", (e) => {
  const t = e.target.closest("#btn-like, #btn-nope, #btn-info");
  if (!t) return;
  if (t.id === "btn-like") swipeByButton(true);
  else if (t.id === "btn-nope") swipeByButton(false);
  else openTopProfile();
});

function openTopProfile() {
  const cand = (state.candidates || [])[0];
  if (cand) showProfileSheet(cand.profile, { score: cand.score, reasons: cand.reasons });
}

/* Profile detail sheet */
function showProfileSheet(p, { score = null, reasons = [], matchId = null } = {}) {
  const photo = p.photo_urls && p.photo_urls[0];
  const clean = ["", "Relaxed", "Casual", "Average", "Tidy", "Spotless"][p.cleanliness] || p.cleanliness;
  const sleep = { EARLY_BIRD: "Early bird", FLEXIBLE: "Flexible", NIGHT_OWL: "Night owl" }[p.sleep_schedule];
  const guests = { OFTEN: "Often", RARELY: "Rarely", NEVER: "Never" }[p.guests_preference];
  const drink = { YES: "Yes", OCCASIONALLY: "Sometimes", NO: "No" }[p.drinking];
  $overlay.innerHTML = `
    <div class="overlay" id="sheet-overlay">
      <div class="sheet" role="dialog" aria-label="${esc(p.name)}'s profile">
        <div class="sheet-photo" style="${photo
          ? `background-image:url('${esc(photo)}'), ${gradientFor(p.name)}`
          : `background:${gradientFor(p.name)}`}">
          ${photo ? "" : `<span class="mono">${initials(p.name)}</span>`}
          <button class="sheet-close" aria-label="Close">${ICON.x}</button>
        </div>
        <div class="sheet-body">
          <h3>${esc(p.name)}${score !== null ? ` <span style="color:var(--green);font-size:16px;font-weight:600" class="tnum">${score}% fit</span>` : ""}</h3>
          <div class="s-sub">${esc(p.company)}${p.school ? ` · ${esc(p.school)}` : ""}</div>
          ${p.bio ? `<p class="bio">${esc(p.bio)}</p>` : ""}
          ${reasons.length ? `<div class="sc-chips" style="margin-bottom:16px">${reasons.map((r) => `<span class="chip" style="background:var(--surface-2);color:var(--text)">${ICON.check} ${esc(r)}</span>`).join("")}</div>` : ""}
          <div class="kv-list">
            <div class="kv"><span class="k">City</span><span class="v">${esc(p.internship_city)}</span></div>
            <div class="kv"><span class="k">Dates</span><span class="v">${fmtDateRange(p.start_date, p.end_date)}</span></div>
            <div class="kv"><span class="k">Budget</span><span class="v tnum">${money(p.budget_min)} – ${money(p.budget_max)}/mo</span></div>
            <div class="kv"><span class="k">Cleanliness</span><span class="v">${clean}</span></div>
            <div class="kv"><span class="k">Sleep</span><span class="v">${sleep}</span></div>
            <div class="kv"><span class="k">Guests</span><span class="v">${guests}</span></div>
            <div class="kv"><span class="k">Smoking</span><span class="v">${p.smoking ? "Yes" : "No"}</span></div>
            <div class="kv"><span class="k">Drinking</span><span class="v">${drink}</span></div>
          </div>
          ${matchId ? `
          <div class="m-actions" style="display:flex;justify-content:flex-end;gap:8px;margin-top:20px">
            <button class="btn btn-danger btn-sm" id="sheet-report">${ICON.flag} Report</button>
            <button class="btn btn-danger btn-sm" id="sheet-unmatch">Unmatch</button>
          </div>` : ""}
        </div>
      </div>
    </div>`;
  const ov = document.getElementById("sheet-overlay");
  ov.onclick = (e) => { if (e.target === ov) $overlay.innerHTML = ""; };
  ov.querySelector(".sheet-close").onclick = () => { $overlay.innerHTML = ""; };
  const rep = document.getElementById("sheet-report");
  if (rep) rep.onclick = () => showReportModal(p);
  const un = document.getElementById("sheet-unmatch");
  if (un) un.onclick = () => showUnmatchModal(p, matchId);
}

/* Match popup */
function showMatchPop(otherProfile, matchId) {
  const me = state.profile;
  $overlay.innerHTML = `
    <div class="overlay" id="match-overlay">
      <div class="match-pop">
        <div class="match-avatars">
          <div class="avatar" style="width:92px;height:92px;font-size:34px;${avatarStyle(me, state.user.email)}">${me && me.photo_urls && me.photo_urls[0] ? "" : initials(me ? me.name : state.user.email)}</div>
          <div class="avatar" style="width:92px;height:92px;font-size:34px;${avatarStyle(otherProfile)}">${otherProfile.photo_urls && otherProfile.photo_urls[0] ? "" : initials(otherProfile.name)}</div>
        </div>
        <h2>It's a match.</h2>
        <p>You and ${esc(otherProfile.name.split(" ")[0])} both said yes.</p>
        <div class="row">
          <button class="btn btn-primary btn-block" id="mp-chat">Say hi</button>
          <button class="btn btn-secondary btn-block" id="mp-keep">Keep swiping</button>
        </div>
      </div>
    </div>`;
  loadUnread().then(refreshBadge);
  document.getElementById("mp-chat").onclick = () => { $overlay.innerHTML = ""; nav(`#/matches/${matchId}`); };
  document.getElementById("mp-keep").onclick = () => { $overlay.innerHTML = ""; };
}

/* ── View · Matches + chat ─────────────────────────────────────────────────── */

const chat = { matchId: null, other: null, typingTimer: null, typingShownTimer: null, lastTypingSent: 0 };

async function viewMatches(arg) {
  shell(`
    <div class="split ${arg ? "chat-open" : ""}" id="split">
      <aside class="match-list" id="match-list"><div class="center-load"><span class="spinner"></span></div></aside>
      <section class="chat" id="chat-pane">
        <div class="chat-empty">
          <div>
            <div style="margin-bottom:12px;display:flex;justify-content:center">${ICON.chat}</div>
            <div class="t-title3" style="color:var(--text)">Your conversations</div>
            <p class="t-callout" style="margin-top:4px">Pick a match to start planning.</p>
          </div>
        </div>
      </section>
    </div>
  `, { activeKey: "matches" });

  try {
    state.matches = await api.matches();
    state.unread = state.matches.reduce((n, m) => n + (m.unread_count || 0), 0);
    refreshBadge();
  } catch (ex) {
    toast(ex.message, "err");
    state.matches = [];
  }
  renderMatchList(arg);
  if (arg) openChat(arg);
}

function renderMatchList(activeId = null) {
  const list = document.getElementById("match-list");
  if (!list) return;
  if (state.matches.length === 0) {
    list.innerHTML = `
      <div class="empty">
        ${ICON.heart}
        <h3>No matches yet.</h3>
        <p>Swipe right on someone who likes you back and they'll show up here.</p>
        <a class="btn btn-primary" href="#/swipe">Go swipe</a>
      </div>`;
    return;
  }
  list.innerHTML = `<div class="list-head t-title2">Matches</div>` + state.matches.map((m) => {
    const p = m.other_profile;
    const unread = m.unread_count > 0;
    return `
      <button class="match-row ${m.id === activeId ? "on" : ""}" data-id="${m.id}">
        <span class="avatar" style="${avatarStyle(p)}">${p.photo_urls && p.photo_urls[0] ? "" : initials(p.name)}</span>
        <span class="mr-body">
          <span class="mr-top">
            <span class="mr-name">${esc(p.name)}</span>
            <span class="mr-time">${m.last_message_at ? timeAgo(m.last_message_at) : timeAgo(m.created_at)}</span>
          </span>
          <span class="mr-line ${unread ? "unread" : ""}">${m.last_message ? esc(m.last_message) : "Say hi. You already know you're compatible."}</span>
        </span>
        ${unread ? `<span class="dot"></span>` : ""}
      </button>`;
  }).join("");
  list.querySelectorAll(".match-row").forEach((row) => {
    row.onclick = () => nav(`#/matches/${row.dataset.id}`);
  });
}

async function openChat(matchId) {
  const m = state.matches.find((x) => x.id === matchId);
  if (!m) return nav("#/matches");
  chat.matchId = matchId;
  chat.other = m.other_profile;
  state.chatMatchId = matchId;

  const pane = document.getElementById("chat-pane");
  pane.innerHTML = `
    <div class="chat-head">
      <button class="icon-btn" id="chat-back" aria-label="Back" style="display:none">${I(`<path d="m14 6-6 6 6 6"/>`)}</button>
      <span class="avatar" style="width:40px;height:40px;font-size:16px;${avatarStyle(chat.other)}">${chat.other.photo_urls && chat.other.photo_urls[0] ? "" : initials(chat.other.name)}</span>
      <div>
        <div class="ch-name">${esc(chat.other.name)}</div>
        <div class="ch-sub">${esc(chat.other.company)} · <span class="tnum">${m.score}% fit</span></div>
      </div>
      <span class="spacer"></span>
      <button class="icon-btn" id="chat-view" aria-label="View profile" title="View profile">${ICON.eye}</button>
    </div>
    <div class="chat-scroll" id="chat-scroll"><div class="center-load"><span class="spinner"></span></div></div>
    <div class="chat-compose">
      <input id="chat-input" type="text" placeholder="Message ${esc(chat.other.name.split(" ")[0])}…" autocomplete="off" maxlength="2000" />
      <button class="send-btn" id="chat-send" aria-label="Send" disabled>${ICON.send}</button>
    </div>`;

  // Mobile back button
  const back = document.getElementById("chat-back");
  if (window.matchMedia("(max-width: 900px)").matches) back.style.display = "";
  back.onclick = () => nav("#/matches");
  document.getElementById("chat-view").onclick = () =>
    showProfileSheet(chat.other, { score: m.score, matchId });

  let messages = [];
  try {
    messages = await api.messages(matchId);
    m.unread_count = 0;
    state.unread = state.matches.reduce((n, x) => n + (x.unread_count || 0), 0);
    refreshBadge();
    renderMatchList(matchId);
  } catch (ex) {
    toast(ex.message, "err");
  }
  renderMessages(messages);

  const input = document.getElementById("chat-input");
  const send = document.getElementById("chat-send");
  input.oninput = () => {
    send.disabled = input.value.trim().length === 0;
    const now = Date.now();
    if (now - chat.lastTypingSent > 1500) {
      chat.lastTypingSent = now;
      Socket.send({ type: "typing", match_id: matchId, to_user_id: chat.other.user_id });
    }
  };
  input.onkeydown = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); doSend(); } };
  send.onclick = doSend;
  input.focus();

  async function doSend() {
    const content = input.value.trim();
    if (!content) return;
    input.value = ""; send.disabled = true;
    try {
      const msg = await api.sendMessage(matchId, content);
      messages.push(msg);
      appendBubble(msg, true);
      m.last_message = msg.content;
      m.last_message_at = msg.created_at;
      renderMatchList(matchId);
    } catch (ex) {
      toast(ex.message, "err");
      input.value = content;
      send.disabled = false;
    }
  }
}

function renderMessages(messages) {
  const scroll = document.getElementById("chat-scroll");
  if (!scroll) return;
  if (messages.length === 0) {
    scroll.innerHTML = `
      <div class="chat-empty">
        <div>
          <div class="t-title3">You matched. Now what?</div>
          <p class="t-callout t-muted" style="margin-top:6px">Say hi. You already know you're compatible.</p>
        </div>
      </div>`;
    return;
  }
  let html = "";
  let lastDay = "";
  messages.forEach((msg) => {
    const day = dayLabel(msg.created_at);
    if (day !== lastDay) { html += `<div class="day-sep">${day}</div>`; lastDay = day; }
    html += bubbleHtml(msg);
  });
  html += receiptHtml(messages);
  scroll.innerHTML = html;
  scroll.scrollTop = scroll.scrollHeight;
}

function bubbleHtml(msg) {
  const mine = msg.sender_id === state.user.id;
  return `<div class="bubble ${mine ? "me" : "them"}" data-mid="${msg.id}">${esc(msg.content)}</div>`;
}

function receiptHtml(messages) {
  const lastMine = [...messages].reverse().find((m) => m.sender_id === state.user.id);
  if (!lastMine) return "";
  return `<div class="receipt" id="receipt">${lastMine.read_at ? "Read" : "Delivered"}</div>`;
}

function appendBubble(msg, mine) {
  const scroll = document.getElementById("chat-scroll");
  if (!scroll) return;
  const empty = scroll.querySelector(".chat-empty");
  if (empty) scroll.innerHTML = `<div class="day-sep">Today</div>`;
  removeTyping();
  const old = document.getElementById("receipt");
  if (old) old.remove();
  scroll.insertAdjacentHTML("beforeend", bubbleHtml(msg));
  if (mine) scroll.insertAdjacentHTML("beforeend", `<div class="receipt" id="receipt">Delivered</div>`);
  scroll.scrollTop = scroll.scrollHeight;
}

function showTyping() {
  const scroll = document.getElementById("chat-scroll");
  if (!scroll || document.getElementById("typing")) {
    clearTimeout(chat.typingShownTimer);
    chat.typingShownTimer = setTimeout(removeTyping, 3000);
    return;
  }
  scroll.insertAdjacentHTML("beforeend", `<div class="typing-bubble" id="typing"><i></i><i></i><i></i></div>`);
  scroll.scrollTop = scroll.scrollHeight;
  clearTimeout(chat.typingShownTimer);
  chat.typingShownTimer = setTimeout(removeTyping, 3000);
}
function removeTyping() {
  const t = document.getElementById("typing");
  if (t) t.remove();
}

/* Report + unmatch modals */
function showReportModal(p) {
  $overlay.innerHTML = `
    <div class="overlay" id="modal-overlay">
      <div class="modal" role="dialog" aria-label="Report">
        <h3>Report ${esc(p.name.split(" ")[0])}</h3>
        <p class="m-sub">Tell us what's wrong. We review every report.</p>
        <div class="field">
          <label>Reason</label>
          <select id="rep-reason">
            <option>Fake or misleading profile</option>
            <option>Inappropriate messages</option>
            <option>Scam or spam</option>
            <option>Safety concern</option>
            <option>Something else</option>
          </select>
        </div>
        <div class="field">
          <label>Details <span style="color:var(--text-3)">(optional)</span></label>
          <textarea id="rep-desc" maxlength="2000"></textarea>
        </div>
        <div class="switch-row">
          <span class="lbl t-callout">Also block ${esc(p.name.split(" ")[0])}</span>
          <button type="button" class="switch on" id="rep-block" role="switch" aria-checked="true"></button>
        </div>
        <div class="m-actions">
          <button class="btn btn-secondary btn-sm" id="rep-cancel">Cancel</button>
          <button class="btn btn-primary btn-sm" id="rep-send">Send report</button>
        </div>
      </div>
    </div>`;
  const ov = document.getElementById("modal-overlay");
  ov.onclick = (e) => { if (e.target === ov) $overlay.innerHTML = ""; };
  document.getElementById("rep-cancel").onclick = () => { $overlay.innerHTML = ""; };
  const blockSwitch = document.getElementById("rep-block");
  blockSwitch.onclick = () => {
    blockSwitch.classList.toggle("on");
    blockSwitch.setAttribute("aria-checked", blockSwitch.classList.contains("on"));
  };
  document.getElementById("rep-send").onclick = async () => {
    try {
      await api.reportUser(p.user_id, document.getElementById("rep-reason").value, document.getElementById("rep-desc").value.trim() || null);
      if (blockSwitch.classList.contains("on")) await api.blockUser(p.user_id);
      $overlay.innerHTML = "";
      toast("Thanks. We'll take it from here.", "ok");
    } catch (ex) { toast(ex.message, "err"); }
  };
}

function showUnmatchModal(p, matchId) {
  $overlay.innerHTML = `
    <div class="overlay" id="modal-overlay">
      <div class="modal" role="dialog" aria-label="Unmatch">
        <h3>Unmatch ${esc(p.name.split(" ")[0])}?</h3>
        <p class="m-sub">The conversation disappears for both of you. This can't be undone.</p>
        <div class="m-actions">
          <button class="btn btn-secondary btn-sm" id="um-cancel">Keep match</button>
          <button class="btn btn-sm" style="background:var(--red);color:#fff" id="um-do">Unmatch</button>
        </div>
      </div>
    </div>`;
  const ov = document.getElementById("modal-overlay");
  ov.onclick = (e) => { if (e.target === ov) $overlay.innerHTML = ""; };
  document.getElementById("um-cancel").onclick = () => { $overlay.innerHTML = ""; };
  document.getElementById("um-do").onclick = async () => {
    try {
      await api.unmatch(matchId);
      $overlay.innerHTML = "";
      state.matches = state.matches.filter((m) => m.id !== matchId);
      nav("#/matches");
      viewMatches(null);
    } catch (ex) { toast(ex.message, "err"); }
  };
}

/* ── View · Profile ────────────────────────────────────────────────────────── */

async function viewProfile() {
  if (!state.profile) {
    try { state.profile = await api.getProfile(); }
    catch { return nav("#/onboarding"); }
  }
  const p = state.profile;
  const u = state.user;
  const clean = ["", "Relaxed", "Casual", "Average", "Tidy", "Spotless"][p.cleanliness];
  const sleep = { EARLY_BIRD: "Early bird", FLEXIBLE: "Flexible", NIGHT_OWL: "Night owl" }[p.sleep_schedule];
  const guests = { OFTEN: "Often", RARELY: "Rarely", NEVER: "Never" }[p.guests_preference];
  const drink = { YES: "Yes", OCCASIONALLY: "Sometimes", NO: "No" }[p.drinking];
  const status = u.is_verified
    ? `<span class="pill pill-approved">${ICON.check} Verified</span>`
    : u.document_status === "PENDING"
      ? `<span class="pill pill-pending">${ICON.clock} In review</span>`
      : `<span class="pill pill-rejected">${ICON.alert} Not verified</span>`;

  shell(`
    <div class="profile-page">
      <div class="profile-head">
        <span class="avatar" style="${avatarStyle(p)}">${p.photo_urls[0] ? "" : initials(p.name)}</span>
        <div>
          <div class="ph-name">${esc(p.name)}</div>
          <div class="ph-sub">${esc(p.company)}${p.school ? ` · ${esc(p.school)}` : ""}</div>
        </div>
        <span class="spacer"></span>
        ${status}
      </div>

      <div class="card">
        <h3>Photos</h3>
        <div class="photo-grid" id="photo-grid">
          ${p.photo_urls.map((url) => `
            <div class="photo-cell" style="background-image:url('${esc(url)}')">
              <button class="rm" data-url="${esc(url)}" aria-label="Remove photo">${ICON.x}</button>
            </div>`).join("")}
          ${p.photo_urls.length < 6 ? `<button class="photo-add" id="photo-add" aria-label="Add photo">${ICON.plus}</button>` : ""}
        </div>
        <input type="file" id="photo-file" accept="image/jpeg,image/png,image/webp" hidden />
      </div>

      <div class="card">
        <h3>Internship</h3>
        <div class="kv-list">
          <div class="kv"><span class="k">City</span><span class="v">${esc(p.internship_city)}</span></div>
          <div class="kv"><span class="k">Dates</span><span class="v">${fmtDateRange(p.start_date, p.end_date)}</span></div>
          <div class="kv"><span class="k">Budget</span><span class="v tnum">${money(p.budget_min)} – ${money(p.budget_max)}/mo</span></div>
        </div>
      </div>

      <div class="card">
        <h3>Lifestyle</h3>
        <div class="kv-list">
          <div class="kv"><span class="k">Cleanliness</span><span class="v">${clean}</span></div>
          <div class="kv"><span class="k">Sleep</span><span class="v">${sleep}</span></div>
          <div class="kv"><span class="k">Guests</span><span class="v">${guests}</span></div>
          <div class="kv"><span class="k">Smoking</span><span class="v">${p.smoking ? "Yes" : "No"}</span></div>
          <div class="kv"><span class="k">Drinking</span><span class="v">${drink}</span></div>
        </div>
      </div>

      ${p.bio ? `<div class="card"><h3>Bio</h3><p class="t-callout" style="line-height:1.5">${esc(p.bio)}</p></div>` : ""}

      <button class="btn btn-secondary btn-block" id="edit-profile">Edit profile</button>
    </div>
  `, { activeKey: "profile" });

  // Photo management
  const addBtn = document.getElementById("photo-add");
  const fileInput = document.getElementById("photo-file");
  if (addBtn) addBtn.onclick = () => fileInput.click();
  if (fileInput) fileInput.onchange = async () => {
    const f = fileInput.files[0];
    if (!f) return;
    try {
      state.profile = await api.addPhoto(f);
      viewProfile();
    } catch (ex) { toast(ex.message, "err"); }
  };
  document.querySelectorAll(".photo-cell .rm").forEach((b) => {
    b.onclick = async () => {
      try {
        state.profile = await api.removePhoto(b.dataset.url);
        viewProfile();
      } catch (ex) { toast(ex.message, "err"); }
    };
  });

  document.getElementById("edit-profile").onclick = () => {
    wizard.step = 0;
    wizard.data = {
      name: p.name, school: p.school, bio: p.bio, company: p.company,
      internship_city: p.internship_city, start_date: p.start_date, end_date: p.end_date,
      budget_min: p.budget_min, budget_max: p.budget_max, cleanliness: p.cleanliness,
      sleep_schedule: p.sleep_schedule, guests_preference: p.guests_preference,
      smoking: p.smoking, drinking: p.drinking,
    };
    nav("#/onboarding");
  };
}

/* ── View · Admin ──────────────────────────────────────────────────────────── */

async function viewAdmin() {
  if (!state.user.is_admin) return nav(homeFor(state.user));
  shell(`
    <div class="admin-page">
      <h2 class="t-title2">Admin</h2>
      <div class="stat-grid" id="stat-grid">
        ${Array(6).fill(`<div class="stat"><div class="skeleton" style="height:14px;width:80px;margin-bottom:12px"></div><div class="skeleton" style="height:34px;width:60px"></div></div>`).join("")}
      </div>
      <div class="card">
        <h3>Verification queue</h3>
        <div class="filter-tabs" id="filter-tabs">
          <button class="btn btn-sm btn-primary" data-f="PENDING">Pending</button>
          <button class="btn btn-sm btn-secondary" data-f="APPROVED">Approved</button>
          <button class="btn btn-sm btn-secondary" data-f="REJECTED">Rejected</button>
        </div>
        <div id="queue"><div class="center-load"><span class="spinner"></span></div></div>
      </div>
    </div>
  `, { activeKey: "admin" });

  loadStats();
  loadQueue("PENDING");

  document.querySelectorAll("#filter-tabs button").forEach((b) => {
    b.onclick = () => {
      document.querySelectorAll("#filter-tabs button").forEach((x) => { x.className = "btn btn-sm btn-secondary"; });
      b.className = "btn btn-sm btn-primary";
      loadQueue(b.dataset.f);
    };
  });
}

async function loadStats() {
  try {
    const s = await api.adminStats();
    const items = [
      ["Interns", s.total_users], ["Verified", s.verified_users], ["Pending docs", s.pending_documents],
      ["Matches", s.total_matches], ["Messages", s.total_messages], ["Swipes", s.total_swipes],
    ];
    document.getElementById("stat-grid").innerHTML = items.map(([l, n]) => `
      <div class="stat"><div class="s-label">${l}</div><div class="s-num tnum">${Number(n).toLocaleString()}</div></div>`).join("");
  } catch (ex) { toast(ex.message, "err"); }
}

async function loadQueue(status) {
  const q = document.getElementById("queue");
  q.innerHTML = `<div class="center-load"><span class="spinner"></span></div>`;
  let docs = [];
  try { docs = await api.adminDocuments(status); }
  catch (ex) { q.innerHTML = ""; return toast(ex.message, "err"); }

  if (docs.length === 0) {
    q.innerHTML = `<div class="empty" style="padding:40px 20px">
      ${ICON.check}
      <h3>Queue clear.</h3>
      <p>No ${status.toLowerCase()} documents right now.</p>
    </div>`;
    return;
  }
  q.innerHTML = docs.map((d) => {
    const name = d.user_name || d.user_email;
    const h = hue(name);
    return `
      <div class="queue-row" data-id="${d.id}">
        <span class="avatar" style="background:linear-gradient(135deg,hsl(${h},62%,52%),hsl(${(h + 42) % 360},62%,40%))">${initials(name)}</span>
        <div class="q-body">
          <div class="q-name">${esc(name)}</div>
          <div class="q-sub">${esc(d.user_email)} · ${esc(d.file_name)} · ${(d.file_size / 1024).toFixed(0)} KB · ${timeAgo(d.created_at)}</div>
          ${d.admin_note ? `<div class="q-sub">Note: ${esc(d.admin_note)}</div>` : ""}
        </div>
        <div class="q-actions">
          <a class="btn btn-quiet btn-sm" href="${esc(d.file_url)}" target="_blank" rel="noopener">View</a>
          ${d.status === "PENDING" ? `
            <button class="btn btn-sm" style="background:var(--green);color:#fff" data-act="approve">Approve</button>
            <button class="btn btn-sm btn-danger" data-act="reject">Reject</button>
          ` : `<span class="pill pill-${d.status.toLowerCase()}">${d.status.toLowerCase()}</span>`}
        </div>
      </div>`;
  }).join("");

  q.querySelectorAll("[data-act]").forEach((b) => {
    const row = b.closest(".queue-row");
    const docId = row.dataset.id;
    if (b.dataset.act === "approve") {
      b.onclick = async () => {
        try {
          await api.adminVerify(docId, true, null);
          toast("Approved.", "ok");
          row.remove();
          loadStats();
          if (!document.querySelector(".queue-row")) loadQueue("PENDING");
        } catch (ex) { toast(ex.message, "err"); }
      };
    } else {
      b.onclick = () => showRejectModal(docId, row);
    }
  });
}

function showRejectModal(docId, row) {
  $overlay.innerHTML = `
    <div class="overlay" id="modal-overlay">
      <div class="modal" role="dialog" aria-label="Reject document">
        <h3>Reject this document?</h3>
        <p class="m-sub">The intern sees your note and can upload a new letter.</p>
        <div class="field">
          <label>Note to the intern <span style="color:var(--text-3)">(optional)</span></label>
          <textarea id="rej-note" maxlength="500" placeholder="e.g. The letter is cropped — upload the full page."></textarea>
        </div>
        <div class="m-actions">
          <button class="btn btn-secondary btn-sm" id="rej-cancel">Cancel</button>
          <button class="btn btn-sm" style="background:var(--red);color:#fff" id="rej-do">Reject</button>
        </div>
      </div>
    </div>`;
  const ov = document.getElementById("modal-overlay");
  ov.onclick = (e) => { if (e.target === ov) $overlay.innerHTML = ""; };
  document.getElementById("rej-cancel").onclick = () => { $overlay.innerHTML = ""; };
  document.getElementById("rej-do").onclick = async () => {
    try {
      await api.adminVerify(docId, false, document.getElementById("rej-note").value.trim() || null);
      $overlay.innerHTML = "";
      toast("Rejected — the intern can resubmit.", "ok");
      row.remove();
      loadStats();
    } catch (ex) { toast(ex.message, "err"); }
  };
}

/* ── WebSocket events ──────────────────────────────────────────────────────── */

Socket.on("new_message", async (evt) => {
  const msg = evt.message;
  const m = state.matches.find((x) => x.id === msg.match_id);
  if (m) { m.last_message = msg.content; m.last_message_at = msg.created_at; }

  if (state.view === "matches" && state.chatMatchId === msg.match_id && document.getElementById("chat-scroll")) {
    appendBubble(msg, false);
    // Viewing the chat → mark read server-side (also emits `read` to sender)
    api.messages(msg.match_id).catch(() => {});
    renderMatchList(msg.match_id);
  } else {
    if (m) m.unread_count = (m.unread_count || 0) + 1;
    state.unread += 1;
    refreshBadge();
    if (state.view === "matches") renderMatchList(state.chatMatchId);
    const who = m ? m.other_profile.name.split(" ")[0] : "New message";
    toast(`${who}: ${msg.content.length > 60 ? msg.content.slice(0, 57) + "…" : msg.content}`);
  }
});

Socket.on("new_match", async (evt) => {
  await loadUnread();
  refreshBadge();
  const p = evt.match && evt.match.other_profile;
  if (p) showMatchPop(p, evt.match.id);
});

Socket.on("typing", (evt) => {
  if (state.view === "matches" && state.chatMatchId === evt.match_id) showTyping();
});

Socket.on("read", (evt) => {
  if (state.view === "matches" && state.chatMatchId === evt.match_id) {
    const r = document.getElementById("receipt");
    if (r) r.textContent = "Read";
  }
});

/* ── Boot ──────────────────────────────────────────────────────────────────── */

window.addEventListener("hashchange", () => {
  const { name, arg } = parseHash();
  // Matches → chat routing without full re-render when already on matches
  if (name === "matches" && state.view === "matches" && document.getElementById("split")) {
    state.chatMatchId = arg;
    document.getElementById("split").classList.toggle("chat-open", !!arg);
    if (arg) openChat(arg);
    else {
      renderMatchList(null);
      document.getElementById("chat-pane").innerHTML = `
        <div class="chat-empty"><div>
          <div style="margin-bottom:12px;display:flex;justify-content:center">${ICON.chat}</div>
          <div class="t-title3">Your conversations</div>
          <p class="t-callout t-muted" style="margin-top:4px">Pick a match to start planning.</p>
        </div></div>`;
    }
    return;
  }
  state.chatMatchId = name === "matches" ? arg : null;
  render();
});

(async function boot() {
  Theme.boot();
  try {
    state.user = await api.me();
    await afterAuth();
  } catch { state.user = null; }
  state.booted = true;
  render();
})();

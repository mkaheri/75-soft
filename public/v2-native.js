/* ============================================================
   Beyond V2 — Native iOS App Module (Theme 2: Warm Terracotta)
   Activated ONLY when Capacitor.isNativePlatform() === true.
   Web PWA continues to run V1 passcode + friend data untouched.
   ============================================================ */

const INVITE_ORIGIN = "https://seventy-five-soft.cloud.run";
const PENDING_INVITE_KEY = "75soft_v2_pending_invite";
const PENDING_PLAN_KEY = "75soft_v2_pending_plan";

const V2_TAB_ICONS = {
  home: `<svg class="icon-20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 11.2L12 4l8 7.2V19a1.8 1.8 0 01-1.8 1.8H5.8A1.8 1.8 0 014 19v-7.8z" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M9.5 20.8V14.5h5v6.3" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/></svg>`,
  feed: `<svg class="icon-20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.5 6.5h15M4.5 12h10M4.5 17.5h15" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="18.2" cy="12" r="2.2" stroke="currentColor" stroke-width="1.75"/></svg>`,
  workouts: `<svg class="icon-20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.5 8.6v6.8M17.5 8.6v6.8M3.5 10.6v2.8M20.5 10.6v2.8M6.5 12h11" stroke="currentColor" stroke-width="1.95" stroke-linecap="round"/></svg>`,
};

const APPLE_LOGO_SVG = `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.36 12.64c.02 2.2 1.94 2.94 1.96 2.95-.02.05-.31 1.05-1.01 2.08-.61.89-1.24 1.78-2.24 1.8-.98.02-1.3-.58-2.42-.58-1.12 0-1.47.56-2.4.6-.96.04-1.7-.96-2.31-1.85-1.26-1.82-2.22-5.15-.93-7.4.64-1.12 1.79-1.82 3.04-1.84.95-.02 1.84.64 2.42.64.58 0 1.66-.79 2.8-.67.48.02 1.82.19 2.68 1.45-.07.04-1.6.93-1.59 2.82zM14.52 7.22c.51-.62.86-1.48.77-2.34-.74.03-1.64.49-2.17 1.11-.47.55-.89 1.42-.78 2.26.83.06 1.67-.42 2.18-1.03z"/></svg>`;
const GOOGLE_LOGO_SVG = `<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.5 12.27c0-.72-.06-1.41-.18-2.08H12v3.94h5.9a5.04 5.04 0 01-2.19 3.31v2.75h3.54c2.07-1.91 3.25-4.72 3.25-7.92z"/><path fill="#34A853" d="M12 23c2.95 0 5.42-.98 7.23-2.65l-3.54-2.75c-.98.66-2.24 1.05-3.69 1.05-2.84 0-5.24-1.92-6.1-4.5H2.25v2.84A10.99 10.99 0 0012 23z"/><path fill="#FBBC05" d="M5.9 14.15A6.6 6.6 0 015.55 12c0-.75.13-1.48.35-2.15V7.01H2.25A10.99 10.99 0 001 12c0 1.77.42 3.45 1.25 4.99l3.65-2.84z"/><path fill="#EA4335" d="M12 5.35c1.6 0 3.04.55 4.17 1.63l3.13-3.13C17.41 2.09 14.95 1 12 1A10.99 10.99 0 002.25 7.01L5.9 9.85c.86-2.58 3.26-4.5 6.1-4.5z"/></svg>`;

function getFbAuthPlugin() {
  return window.Capacitor?.Plugins?.FirebaseAuthentication || null;
}

function getCapAppPlugin() {
  return window.Capacitor?.Plugins?.App || null;
}

function getCapSharePlugin() {
  return window.Capacitor?.Plugins?.Share || null;
}

function normalizeInviteCode(raw) {
  return String(raw || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}

function formatInviteCode(code) {
  const clean = normalizeInviteCode(code);
  if (clean.length === 6) return `${clean.slice(0, 3)}-${clean.slice(3)}`;
  return clean;
}

function extractJoinCodeFromUrl(urlStr) {
  if (!urlStr) return "";
  try {
    const u = new URL(urlStr, window.location.origin);
    const m = u.pathname.match(/\/join\/([A-Za-z0-9-]{4,10})/);
    if (m) return normalizeInviteCode(m[1]);
  } catch {
    const m = String(urlStr).match(/\/join\/([A-Za-z0-9-]{4,10})/);
    if (m) return normalizeInviteCode(m[1]);
  }
  return "";
}

function extractPlanShareIdFromUrl(urlStr) {
  if (!urlStr) return "";
  try {
    const u = new URL(urlStr, window.location.origin);
    const m = u.pathname.match(/\/plan\/([A-Za-z0-9]{4,16})/);
    if (m) return m[1].toUpperCase();
  } catch {
    const m = String(urlStr).match(/\/plan\/([A-Za-z0-9]{4,16})/);
    if (m) return m[1].toUpperCase();
  }
  return "";
}

function getMemberDisplayName(m) {
  return String(m?.displayName || m?.name || "Athlete");
}

function getMemberInitials(m) {
  if (m?.initials) return String(m.initials).slice(0, 2).toUpperCase();
  const parts = getMemberDisplayName(m).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "A";
  return parts.length === 1 ? parts[0][0].toUpperCase() : (parts[0][0] + parts[1][0]).toUpperCase();
}

function v2AvatarInner(person) {
  if (person?.avatarDataUrl) {
    return `<img class="avatar-img" src="${escapeHtmlAttr(person.avatarDataUrl)}" alt="${escapeHtmlAttr(getMemberDisplayName(person))}" />`;
  }
  return escapeHtmlAttr(getMemberInitials(person));
}

function escapeHtmlAttr(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatTimeAgoShort(iso) {
  if (!iso) return "";
  const ms = Date.now() - Date.parse(iso);
  if (!Number.isFinite(ms)) return "";
  const m = Math.max(0, Math.floor(ms / 60000));
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function getEntryObj(crewState, uid, day) {
  const raw = crewState?.entries?.[`${uid}:${day}`];
  return {
    workout: false,
    workoutMinutes: 0,
    workoutTypes: [],
    workoutNote: "",
    workouts: [],
    noAlcohol: false,
    pagesRead: 0,
    readDone: false,
    waterLiters: 0,
    waterDone: false,
    mindfulEating: false,
    cheatMealUsed: false,
    note: "",
    ...(raw || {}),
  };
}

function getWeekNumberLocal(day) {
  return Math.max(1, Math.min(11, Math.ceil(day / 7)));
}

function countWeekCheats(crewState, uid, week) {
  const start = (week - 1) * 7 + 1;
  const end = Math.min(75, week * 7);
  let count = 0;
  for (let d = start; d <= end; d += 1) {
    if (getEntryObj(crewState, uid, d).cheatMealUsed) count += 1;
  }
  return count;
}

function getWorkoutMins(entry) {
  if (entry.workoutMinutes > 0) return Math.round(Number(entry.workoutMinutes));
  if (Array.isArray(entry.workouts) && entry.workouts.length) {
    const sum = entry.workouts.reduce((acc, w) => acc + (Number(w?.durationMinutes) || 0), 0);
    if (sum > 0) return Math.round(sum);
  }
  return entry.workout ? 45 : 0;
}

function computeDoneCount(entry, weekCheats, limit) {
  const ex = Boolean(entry.workout || getWorkoutMins(entry) >= 45);
  const alc = Boolean(entry.noAlcohol);
  const rd = Boolean(entry.readDone || Number(entry.pagesRead) >= 10);
  const wa = Boolean(entry.waterDone || Number(entry.waterLiters) >= 3);
  const mf = Boolean(entry.mindfulEating && !(entry.cheatMealUsed && weekCheats > limit));
  return [ex, alc, rd, wa, mf].filter(Boolean).length;
}

function computeMemberMetrics(crewState, uid, upToDay) {
  const limit = crewState?.challenge?.weeklyCheatMealLimit ?? 2;
  const totalDays = crewState?.challenge?.totalDays || 75;
  const day = Math.max(1, Math.min(totalDays, upToDay || 1));
  const cheatCache = new Map();
  const cheatsFor = (d) => {
    const w = getWeekNumberLocal(d);
    if (!cheatCache.has(w)) cheatCache.set(w, countWeekCheats(crewState, uid, w));
    return cheatCache.get(w);
  };
  let perfectDays = 0;
  let totalPages = 0;
  let totalWater = 0;
  for (let d = 1; d <= totalDays; d += 1) {
    const e = getEntryObj(crewState, uid, d);
    if (computeDoneCount(e, cheatsFor(d), limit) === 5) perfectDays += 1;
    totalPages += Number(e.pagesRead) || 0;
    totalWater += Number(e.waterLiters) || 0;
  }
  const week = getWeekNumberLocal(day);
  const weekCheats = cheatsFor(day);
  const todayEntry = getEntryObj(crewState, uid, day);
  const completedCount = computeDoneCount(todayEntry, weekCheats, limit);
  let currentStreak = 0;
  let cursor = completedCount === 5 ? day : day - 1;
  while (cursor >= 1) {
    if (computeDoneCount(getEntryObj(crewState, uid, cursor), cheatsFor(cursor), limit) === 5) {
      currentStreak += 1;
      cursor -= 1;
    } else {
      break;
    }
  }
  return {
    day,
    week,
    weekCheats,
    cheatExceeded: weekCheats > limit,
    completedCount,
    isComplete: completedCount === 5,
    perfectDays,
    currentStreak,
    totalPages,
    totalWater: Math.round(totalWater * 10) / 10,
  };
}

export async function initNativeV2App(ctx) {
  const {
    escapeHtml,
    triggerHaptic,
    showToast,
    applyTheme,
    getThemePref,
    isGymDarkModeEnabled,
    setGymDarkMode,
    isAutoCollapseEnabled,
    setAutoCollapse,
    openSheet,
    closeSheet,
    openExerciseGuideSheet,
    openPhotoCropModal,
    renderWorkoutIcon,
    getWorkoutIconSlug,
    apiUrl,
    isNativeIos,
    getAppleHealthPlugin,
    isHealthConnected,
    setHealthConnected,
    getApiBase,
    setApiBase,
    DEFAULT_NATIVE_API_BASE,
    ACCENTS,
    ICONS,
    DEFAULT_HABIT_ORDER,
    HABIT_META,
    TIME_ZONES,
    PRESET_CATEGORIES,
    PRESET_WORKOUTS,
    EXERCISE_GROUPS,
    EXERCISE_DATABASE,
    findDbExercise,
    PINNED_WORKOUT_TAGS,
    OTHER_WORKOUT_SUGGESTIONS,
    formatElapsedClock,
    getLiveElapsedSeconds,
    startSharedLiveWorkout,
    positionTabThumb,
    bindLiquidGlassTabBar,
    buildRingSvg,
    getHabitIconSvg,
    sanitizeHabitOrderClient,
    formatPace,
    formatShortTime,
    formatWorkoutTimeRange,
    workoutListSignature,
    getWeekDayRange,
    formatShortDate,
    formatDayDate,
    getChallengeDayIso,
    computeLocalActiveDay,
    lockBodyScroll,
    unlockBodyScrollIfNoModals,
    setSaveStatus,
    plansUi,
  } = ctx;

  const state = {
    user: null,
    crews: [],
    activeCrewId: null,
    v1LegacyProfiles: [],
    crewState: null,
    feedPosts: [],
    feedScope: "crew", // "following" | "crew"
    tab: "today", // "today" | "calendar" | "workouts" | "feed" | "profile"
    selectedDay: 1,
    calendarMemberUid: null,
    lbSort: "today", // "today" | "streak" | "overall"
    peekUid: null,
    expandedCards: {},
    healthDrawerOpen: {},
    healthSessionIdx: {},
    healthSyncInFlight: false,
    lastHealthSig: {},
    customWorkoutOpen: false,
    workoutCat: "all",
    showAllPresets: false,
    libGroup: "All",
    libQuery: "",
    recentFilter: "all",
    myPlans: [],
    crewPlans: [],
    planTab: "mine",
    selfProfile: null,
    pendingInviteCode: extractJoinCodeFromUrl(window.location.href) || sessionStorage.getItem(PENDING_INVITE_KEY) || "",
    pendingSharePlanId: extractPlanShareIdFromUrl(window.location.href) || sessionStorage.getItem(PENDING_PLAN_KEY) || "",
    onboardMode: "home", // "home" | "create" | "join" | "legacy"
    tabBarBound: false,
    chromeReady: false,
    authBusy: false,
    lastAutoDay: null,
  };

  if (state.pendingInviteCode) {
    sessionStorage.setItem(PENDING_INVITE_KEY, state.pendingInviteCode);
  }
  if (state.pendingSharePlanId) {
    sessionStorage.setItem(PENDING_PLAN_KEY, state.pendingSharePlanId);
  }

  /* ---------- Auth & API Layer ---------- */

  async function getIdToken() {
    if (window.__V2_TEST_AUTH_TOKEN__) return String(window.__V2_TEST_AUTH_TOKEN__);
    const fb = getFbAuthPlugin();
    if (!fb) return null;
    try {
      const res = await fb.getIdToken({ forceRefresh: false });
      return res?.token || null;
    } catch {
      return null;
    }
  }

  async function v2Api(path, opts = {}) {
    const token = await getIdToken();
    if (!token) {
      const err = new Error("Not signed in");
      err.status = 401;
      throw err;
    }
    const headers = {
      Authorization: `Bearer ${token}`,
      ...(opts.body ? { "Content-Type": "application/json" } : {}),
      ...(opts.headers || {}),
    };
    const res = await fetch(apiUrl(path), { ...opts, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  async function v2Download(path, filename) {
    const token = await getIdToken();
    if (!token) throw new Error("Not signed in");
    const res = await fetch(apiUrl(path), {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error(`Export failed (${res.status})`);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function showAuthScreen(errMsg = "") {
    document.getElementById("passcodeGate")?.classList.add("hidden");
    document.getElementById("v2OnboardingScreen")?.classList.add("hidden");
    const el = document.getElementById("v2AuthScreen");
    if (!el) return;
    el.classList.remove("hidden");
    el.innerHTML = `
      <div class="v2-auth-shell">
        <div class="v2-auth-brand">
          <img src="/icon-192.png" alt="Beyond" class="v2-brand-icon-lg" width="68" height="68" />
          <h1 class="v2-auth-title">Beyond</h1>
          <p class="v2-auth-sub">Warm accountability with your crew — 5 daily habits, flexible 45m+ workouts, and real Apple Watch sync.</p>
        </div>
        <div class="v2-auth-card glass-card">
          ${errMsg ? `<div class="v2-inline-error" role="alert">${escapeHtml(errMsg)}</div>` : ""}
          <button type="button" class="v2-oauth-btn is-apple" id="v2AppleSignInBtn" ${state.authBusy ? "disabled" : ""}>
            ${state.authBusy === "apple" ? `<span class="v2-spinner"></span><span>Signing in...</span>` : `${APPLE_LOGO_SVG}<span>Continue with Apple</span>`}
          </button>
          <button type="button" class="v2-oauth-btn is-google" id="v2GoogleSignInBtn" ${state.authBusy ? "disabled" : ""}>
            ${state.authBusy === "google" ? `<span class="v2-spinner"></span><span>Signing in...</span>` : `${GOOGLE_LOGO_SVG}<span>Continue with Google</span>`}
          </button>
          <p style="margin:6px 4px 0;font-size:11.5px;color:var(--ink-3);text-align:center;line-height:1.4;">
            Your existing web crew data stays untouched. Founding members can claim their V1 profile right after sign-in.
          </p>
        </div>
      </div>
    `;
    el.querySelector("#v2AppleSignInBtn")?.addEventListener("click", () => handleOAuth("apple"));
    el.querySelector("#v2GoogleSignInBtn")?.addEventListener("click", () => handleOAuth("google"));
  }

  async function handleOAuth(provider) {
    if (state.authBusy) return;
    state.authBusy = provider;
    showAuthScreen();
    try {
      let claims = {};
      if (window.__V2_TEST_AUTH_TOKEN__) {
        const parts = String(window.__V2_TEST_AUTH_TOKEN__).split(":");
        claims = {
          provider,
          email: parts[2] || `${provider}@example.com`,
          displayName: parts[3] || "Athlete",
        };
      } else {
        const fb = getFbAuthPlugin();
        if (!fb) throw new Error("Native authentication plugin is unavailable in this build.");
        const result = provider === "apple" ? await fb.signInWithApple() : await fb.signInWithGoogle();
        const u = result?.user || {};
        claims = {
          provider,
          email: u.email || "",
          displayName: u.displayName || "",
          avatarDataUrl: null,
        };
      }
      state.authBusy = false;
      await hydrateAfterSignIn(claims);
    } catch (err) {
      state.authBusy = false;
      const msg = err?.message || `Could not sign in with ${provider === "apple" ? "Apple" : "Google"}.`;
      showAuthScreen(msg);
    }
  }

  async function hydrateAfterSignIn(bootstrapClaims = {}) {
    let me = await v2Api("/api/me");
    if (!me.user) {
      await v2Api("/api/me/bootstrap", {
        method: "POST",
        body: JSON.stringify({
          displayName: bootstrapClaims.displayName || undefined,
          email: bootstrapClaims.email || undefined,
          provider: bootstrapClaims.provider || "apple",
          gymDarkMode: isGymDarkModeEnabled(),
        }),
      });
      me = await v2Api("/api/me");
    }
    state.user = me.user;
    state.crews = me.crews || [];
    state.activeCrewId = me.activeCrewId || state.crews[0]?.id || null;
    state.v1LegacyProfiles = me.v1LegacyProfiles || [];

    if (typeof state.user?.gymDarkMode === "boolean") {
      setGymDarkMode(state.user.gymDarkMode);
    }

    document.getElementById("v2AuthScreen")?.classList.add("hidden");

    if (!state.crews.length) {
      state.onboardMode = state.pendingInviteCode ? "join" : "home";
      showOnboardingScreen();
      return;
    }

    await enterMainApp();
  }

  /* ---------- Screen 2 — Onboarding & Crew Setup ---------- */

  function showOnboardingScreen(errMsg = "") {
    document.getElementById("v2AuthScreen")?.classList.add("hidden");
    const el = document.getElementById("v2OnboardingScreen");
    if (!el) return;
    el.classList.remove("hidden");

    const name = state.user?.displayName || "Athlete";
    const todayIso = new Date().toISOString().slice(0, 10);
    const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Chicago";
    const defaultTz = TIME_ZONES.some((t) => t.id === localTz) ? localTz : "America/Chicago";

    let bodyHtml = "";
    if (state.onboardMode === "create") {
      bodyHtml = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
          <button type="button" class="ctrl-btn" id="onbBackBtn" style="height:34px;">← Back</button>
          <span style="font-size:12px;font-weight:700;color:var(--ink-3);text-transform:uppercase;letter-spacing:0.06em;">New Crew</span>
          <span style="width:60px;"></span>
        </div>
        <div class="field-group">
          <label class="field-label" for="onbCrewTitle">Crew name</label>
          <input type="text" class="field-input" id="onbCrewTitle" maxlength="48" placeholder="e.g. Morning Club" value="${escapeHtml(`${name}'s Crew`)}" />
        </div>
        <div class="field-group">
          <label class="field-label" for="onbCrewStart">Start date</label>
          <input type="date" class="field-input tabular" id="onbCrewStart" value="${todayIso}" />
        </div>
        <div class="field-group">
          <label class="field-label" for="onbCrewTz">Time zone</label>
          <select class="field-input" id="onbCrewTz">
            ${TIME_ZONES.map((t) => `<option value="${t.id}" ${t.id === defaultTz ? "selected" : ""}>${escapeHtml(t.label)}</option>`).join("")}
          </select>
        </div>
        <button type="button" class="primary-btn is-full" id="onbCreateSubmitBtn" style="height:48px;">Create Crew & Get Code</button>
      `;
    } else if (state.onboardMode === "join") {
      const pre = normalizeInviteCode(state.pendingInviteCode);
      const slots = Array.from({ length: 6 })
        .map(
          (_, i) => `<input type="text" class="v2-code-slot" data-code-slot="${i}" maxlength="1" value="${escapeHtml(pre[i] || "")}" autocomplete="off" autocapitalize="characters" aria-label="Code character ${i + 1}" />`
        )
        .join("");
      bodyHtml = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
          <button type="button" class="ctrl-btn" id="onbBackBtn" style="height:34px;">← Back</button>
          <span style="font-size:12px;font-weight:700;color:var(--ink-3);text-transform:uppercase;letter-spacing:0.06em;">Join Crew</span>
          <span style="width:60px;"></span>
        </div>
        <div class="field-group">
          <span class="field-label">6-character invite code</span>
          <div class="v2-code-slots">${slots}</div>
        </div>
        <div id="onbInvitePreview" class="sync-status" style="min-height:42px;display:flex;align-items:center;">Enter a 6-character code to preview the crew.</div>
        <button type="button" class="primary-btn is-full" id="onbJoinSubmitBtn" style="height:48px;" disabled>Join Crew</button>
      `;
    } else if (state.onboardMode === "legacy") {
      const profiles = state.v1LegacyProfiles || [];
      bodyHtml = `
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:4px;">
          <button type="button" class="ctrl-btn" id="onbBackBtn" style="height:34px;">← Back</button>
          <span style="font-size:12px;font-weight:700;color:var(--ink-3);text-transform:uppercase;letter-spacing:0.06em;">Claim V1 Profile</span>
          <span style="width:60px;"></span>
        </div>
        <p style="margin:0;font-size:13px;color:var(--ink-2);line-height:1.45;">
          Pick your founding profile from the web crew. Your V1 progress is cloned non-destructively into V2 — nothing on the web app is changed or removed.
        </p>
        <div class="v2-legacy-pill-grid">
          ${
            profiles.length
              ? profiles
                  .map(
                    (p) => `
                  <button type="button" class="v2-legacy-pill" data-legacy-id="${escapeHtml(p.id)}" ${p.claimed && !p.claimedByMe ? "disabled" : ""}>
                    <span class="avatar-xs" style="background:${escapeHtml(p.accent || "#E05A3A")}">${escapeHtml(p.initials || "?")}</span>
                    <span>${escapeHtml(p.name)}${p.claimed && !p.claimedByMe ? " (Claimed)" : ""}</span>
                  </button>
                `
                  )
                  .join("")
              : `<p style="font-size:13px;color:var(--ink-2);">No legacy profiles available right now.</p>`
          }
        </div>
        <button type="button" class="primary-btn is-full" id="onbClaimSubmitBtn" style="height:48px;" disabled>Claim & Continue</button>
      `;
    } else {
      bodyHtml = `
        <button type="button" class="v2-onboard-row is-primary" data-onb-mode="create">
          <span>+ Create a Crew</span>
          <span style="font-size:12px;opacity:0.85;">6-char code →</span>
        </button>
        <button type="button" class="v2-onboard-row" data-onb-mode="join">
          <span>Join via 6-Char Code / Link</span>
          ${ICONS.chevronRight}
        </button>
        <button type="button" class="v2-onboard-row" data-onb-mode="legacy">
          <span>Claim V1 Legacy Profile</span>
          <span style="font-size:11.5px;color:var(--ink-2);">Founders</span>
        </button>
        <button type="button" class="v2-onboard-row is-muted" id="onbStartSoloBtn">
          <span>Start Solo</span>
          <span style="font-size:11.5px;">No invite needed</span>
        </button>
      `;
    }

    el.innerHTML = `
      <div class="v2-auth-shell">
        <div class="v2-auth-brand">
          <img src="/icon-192.png" alt="Beyond" class="v2-brand-icon-lg" width="68" height="68" />
          <h1 class="v2-auth-title">Choose Your Start</h1>
          <p class="v2-auth-sub">Welcome, ${escapeHtml(name)}. Start solo right away or team up with friends.</p>
        </div>
        <div class="v2-auth-card glass-card">
          ${errMsg ? `<div class="v2-inline-error" role="alert">${escapeHtml(errMsg)}</div>` : ""}
          ${bodyHtml}
        </div>
        <button type="button" class="ctrl-btn" id="onbSignOutBtn" style="align-self:center;height:36px;">Sign out</button>
      </div>
    `;

    el.querySelector("#onbSignOutBtn")?.addEventListener("click", handleSignOut);
    el.querySelector("#onbBackBtn")?.addEventListener("click", () => {
      state.onboardMode = "home";
      showOnboardingScreen();
    });
    el.querySelectorAll("[data-onb-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.onboardMode = btn.dataset.onbMode;
        showOnboardingScreen();
      });
    });

    el.querySelector("#onbStartSoloBtn")?.addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      try {
        await v2Api("/api/crews", {
          method: "POST",
          body: JSON.stringify({ isSolo: true, title: `${name}'s Beyond`, timeZone: defaultTz, startDate: todayIso }),
        });
        await refreshMeAndEnter();
      } catch (err) {
        btn.disabled = false;
        showOnboardingScreen(err.message);
      }
    });

    el.querySelector("#onbCreateSubmitBtn")?.addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      const title = String(el.querySelector("#onbCrewTitle")?.value || "").trim() || `${name}'s Crew`;
      const startDate = String(el.querySelector("#onbCrewStart")?.value || todayIso);
      const timeZone = String(el.querySelector("#onbCrewTz")?.value || defaultTz);
      btn.disabled = true;
      try {
        const res = await v2Api("/api/crews", {
          method: "POST",
          body: JSON.stringify({ title, startDate, timeZone, isSolo: false }),
        });
        await refreshMeAndEnter();
        if (res?.crew) openShareInviteSheet(res.crew);
      } catch (err) {
        btn.disabled = false;
        showOnboardingScreen(err.message);
      }
    });

    if (state.onboardMode === "join") {
      const slotEls = Array.from(el.querySelectorAll("[data-code-slot]"));
      const previewEl = el.querySelector("#onbInvitePreview");
      const joinBtn = el.querySelector("#onbJoinSubmitBtn");
      let validCode = "";

      const checkPreview = async () => {
        const code = normalizeInviteCode(slotEls.map((s) => s.value).join(""));
        state.pendingInviteCode = code;
        validCode = "";
        if (joinBtn) joinBtn.disabled = true;
        if (code.length < 6) {
          if (previewEl) {
            previewEl.className = "sync-status";
            previewEl.textContent = "Enter a 6-character code to preview the crew.";
          }
          return;
        }
        try {
          const inv = await v2Api(`/api/invites/${encodeURIComponent(code)}`);
          validCode = inv.code;
          if (previewEl) {
            previewEl.className = "sync-status is-ok";
            previewEl.textContent = `Found "${inv.title}" · ${inv.memberCount} ${inv.memberCount === 1 ? "member" : "members"}`;
          }
          if (joinBtn) joinBtn.disabled = false;
        } catch (err) {
          if (previewEl) {
            previewEl.className = "sync-status is-error";
            previewEl.textContent = err.message || "Invite code not found.";
          }
        }
      };

      slotEls.forEach((inp, idx) => {
        inp.addEventListener("input", () => {
          const cleaned = normalizeInviteCode(inp.value);
          inp.value = cleaned.slice(0, 1);
          if (inp.value && idx < slotEls.length - 1) slotEls[idx + 1].focus();
          checkPreview();
        });
        inp.addEventListener("keydown", (ev) => {
          if (ev.key === "Backspace" && !inp.value && idx > 0) {
            slotEls[idx - 1].focus();
          }
        });
        inp.addEventListener("paste", (ev) => {
          ev.preventDefault();
          const pasted = normalizeInviteCode(ev.clipboardData?.getData("text") || "");
          pasted.split("").forEach((ch, offset) => {
            if (slotEls[offset]) slotEls[offset].value = ch;
          });
          slotEls[Math.min(5, pasted.length)]?.focus?.();
          checkPreview();
        });
      });

      joinBtn?.addEventListener("click", async () => {
        if (!validCode) return;
        joinBtn.disabled = true;
        try {
          await v2Api(`/api/invites/${encodeURIComponent(validCode)}/join`, { method: "POST" });
          sessionStorage.removeItem(PENDING_INVITE_KEY);
          state.pendingInviteCode = "";
          await refreshMeAndEnter();
          showToast("Joined crew!");
        } catch (err) {
          joinBtn.disabled = false;
          showOnboardingScreen(err.message);
        }
      });

      if (normalizeInviteCode(state.pendingInviteCode).length === 6) {
        checkPreview();
      }
    }

    if (state.onboardMode === "legacy") {
      let pickedId = "";
      const claimBtn = el.querySelector("#onbClaimSubmitBtn");
      el.querySelectorAll("[data-legacy-id]").forEach((pill) => {
        pill.addEventListener("click", () => {
          pickedId = pill.dataset.legacyId;
          el.querySelectorAll("[data-legacy-id]").forEach((p) => p.classList.toggle("is-selected", p === pill));
          if (claimBtn) claimBtn.disabled = !pickedId;
        });
      });
      claimBtn?.addEventListener("click", async () => {
        if (!pickedId) return;
        claimBtn.disabled = true;
        try {
          await v2Api("/api/me/claim-legacy", {
            method: "POST",
            body: JSON.stringify({ memberId: pickedId }),
          });
          await refreshMeAndEnter();
          showToast("V1 profile claimed cleanly!", { celebrate: true });
        } catch (err) {
          claimBtn.disabled = false;
          showOnboardingScreen(err.message);
        }
      });
    }
  }

  async function refreshMeAndEnter() {
    const me = await v2Api("/api/me");
    state.user = me.user;
    state.crews = me.crews || [];
    state.activeCrewId = me.activeCrewId || state.crews[0]?.id || null;
    state.v1LegacyProfiles = me.v1LegacyProfiles || [];
    document.getElementById("v2OnboardingScreen")?.classList.add("hidden");
    if (!state.crews.length) {
      state.onboardMode = "home";
      showOnboardingScreen();
      return;
    }
    await enterMainApp();
  }

  /* ---------- Chrome & 5-Slot Floating Liquid Glass Pill Bar ---------- */

  function setupNativeChrome() {
    if (state.chromeReady) return;
    state.chromeReady = true;

    const brandBtn = document.getElementById("brandHomeBtn");
    brandBtn?.classList.remove("hidden");
    brandBtn?.addEventListener("click", () => setV2Tab("today"));

    document.getElementById("stickyMiniRing")?.classList.add("hidden");
    document.getElementById("v2ProfilePillBtn")?.classList.add("hidden");

    document.getElementById("settingsBtn")?.addEventListener("click", () => openV2SettingsSheet(false));

    const bar = document.getElementById("tabBar");
    if (bar) {
      bar.classList.remove("is-v2-3tab");
      bar.dataset.activeView = state.tab;
      if (!state.tabBarBound) {
        state.tabBarBound = true;
        bindLiquidGlassTabBar({
          bar,
          thumb: document.getElementById("tabThumb"),
          views: ["today", "calendar", "workouts", "feed", "profile"],
          getActiveView: () => state.tab,
          onSelectView: setV2Tab,
          isCenterCircleView: (v) => v === "workouts",
        });
      }
    }
  }

  function renderTopBar() {
    const u = state.user;
    if (!u) return;
    document.title = `Beyond · Day ${state.selectedDay || 1}`;
    const tabAv = document.getElementById("tabProfileAvatar");
    if (tabAv) {
      tabAv.style.background = u.accent || "#E05A3A";
      tabAv.innerHTML = v2AvatarInner(u);
    }
    const crew = state.crews.find((c) => c.id === state.activeCrewId) || state.crews[0];
    const av = document.getElementById("v2TopAvatar");
    const nameEl = document.getElementById("v2TopName");
    const crewEl = document.getElementById("v2TopCrew");
    if (av) {
      av.style.background = u.accent || "#E05A3A";
      av.innerHTML = v2AvatarInner(u);
    }
    if (nameEl) nameEl.textContent = u.displayName || "Athlete";
    if (crewEl) crewEl.textContent = crew ? (crew.isSolo ? "Solo Beyond" : crew.title) : "Beyond";
  }

  function setV2Tab(rawTab) {
    const nextTab = rawTab === "home" ? "today" : rawTab;
    if (!["today", "calendar", "workouts", "feed", "profile"].includes(nextTab)) return;
    state.tab = nextTab;
    const sectionMap = {
      today: "view-today",
      calendar: "view-calendar",
      workouts: "view-workouts",
      feed: "view-feed",
      profile: "view-profile",
    };
    document.querySelectorAll(".view").forEach((el) => {
      el.classList.toggle("is-active", el.id === sectionMap[nextTab]);
    });
    const bar = document.getElementById("tabBar");
    if (bar) {
      bar.dataset.activeView = nextTab;
      bar.querySelectorAll(".tab-btn").forEach((btn) => {
        const active = btn.dataset.view === nextTab;
        btn.classList.toggle("is-active", active);
        if (active) btn.setAttribute("aria-current", "page");
        else btn.removeAttribute("aria-current");
      });
    }
    positionTabThumb(nextTab);
    if (nextTab === "feed") {
      loadFeed().then(renderFeedTab);
    } else if (nextTab === "workouts") {
      renderWorkoutsTab();
    } else if (nextTab === "calendar") {
      renderCalendarTab();
    } else if (nextTab === "profile") {
      renderProfileTab();
    } else {
      renderHomeTab();
    }
    window.scrollTo(0, 0);
  }

  function buildV2PlansCtx() {
    return {
      escapeHtml,
      openSheet,
      closeSheet,
      showToast,
      triggerHaptic,
      renderWorkoutIcon,
      getWorkoutIconSlug,
      apiUrl,
      PRESET_WORKOUTS,
      EXERCISE_DATABASE,
      EXERCISE_GROUPS,
      findDbExercise,
    };
  }

  async function loadPlans() {
    try {
      const qs = state.activeCrewId ? `?crewId=${encodeURIComponent(state.activeCrewId)}` : "";
      const res = await v2Api(`/api/v2/plans${qs}`);
      state.myPlans = Array.isArray(res?.myPlans) ? res.myPlans : [];
      state.crewPlans = Array.isArray(res?.crewPlans) ? res.crewPlans : [];
    } catch {
      state.myPlans = state.myPlans || [];
      state.crewPlans = state.crewPlans || [];
    }
  }

  function maybeOpenPendingSharedPlan() {
    if (!state.pendingSharePlanId || !state.user || !plansUi?.openSharedPlanImportSheet) return;
    const shareId = state.pendingSharePlanId;
    state.pendingSharePlanId = "";
    sessionStorage.removeItem(PENDING_PLAN_KEY);
    if (/^\/plan\//.test(window.location.pathname)) {
      try {
        window.history.replaceState(null, "", "/");
      } catch {}
    }
    plansUi.openSharedPlanImportSheet({
      shareId,
      ctx: buildV2PlansCtx(),
      onImport: async (code) => {
        await v2Api(`/api/v2/plans/import/${encodeURIComponent(code)}`, {
          method: "POST",
          body: JSON.stringify({ crewId: state.activeCrewId }),
        });
        await loadPlans();
        state.planTab = "mine";
        setV2Tab("workouts");
      },
      onStartSession: (session, planTitle) => {
        startSharedLiveWorkout(plansUi.buildPresetFromPlanSession(session, planTitle), buildV2LiveHooks());
      },
    });
  }

  async function enterMainApp() {
    setupNativeChrome();
    renderTopBar();
    await Promise.all([loadCrewState(), loadPlans()]);
    state.selectedDay = state.crewState?.challenge?.activeDay || 1;
    state.lastAutoDay = state.selectedDay;
    if (!state.calendarMemberUid) state.calendarMemberUid = state.user?.uid || null;
    renderTopBar();
    setV2Tab(state.tab);
    if (isNativeIos() && getAppleHealthPlugin() && isHealthConnected()) {
      syncHealthForDay(state.selectedDay, { silent: true });
    }
    maybeOpenPendingSharedPlan();
  }

  async function loadCrewState() {
    if (!state.activeCrewId) return;
    state.crewState = await v2Api(`/api/crews/${encodeURIComponent(state.activeCrewId)}/state`);
    renderTopBar();
  }

  async function loadFeed() {
    const scope = state.feedScope === "following" ? "following" : "crew";
    const qs = scope === "crew" && state.activeCrewId
      ? `?scope=crew&crewId=${encodeURIComponent(state.activeCrewId)}`
      : `?scope=following`;
    const res = await v2Api(`/api/feed${qs}`);
    state.feedPosts = Array.isArray(res?.posts) ? res.posts : [];
  }

  function buildV2LiveHooks() {
    return {
      day: state.selectedDay,
      onClose: () => renderWorkoutsTab(),
      onComplete: async (payload) => {
        await v2Api("/api/v2/workouts/complete", {
          method: "POST",
          body: JSON.stringify({
            ...payload,
            crewId: state.activeCrewId,
          }),
        });
        await loadCrewState();
        showToast(payload.postToFeed ? "Workout saved & shared!" : "Workout saved!", {
          celebrate: payload.durationMinutes >= 45,
        });
        setV2Tab("feed");
      },
    };
  }

  /* ---------- Apple Health Auto-Sync ---------- */

  async function connectHealth() {
    const plugin = getAppleHealthPlugin();
    if (!isNativeIos() || !plugin) {
      showToast("Apple Health is only available on iPhone.");
      return;
    }
    try {
      const avail = await plugin.isAvailable();
      if (!avail?.available) {
        showToast("Apple Health is unavailable on this device.");
        return;
      }
      await plugin.requestAuthorization();
      setHealthConnected(true);
      triggerHaptic("success");
      showToast("Apple Health connected");
      await syncHealthForDay(state.selectedDay, { silent: false });
    } catch (err) {
      showToast(err?.message || "Could not connect Apple Health.");
    }
  }

  async function syncHealthForDay(day, { silent = false } = {}) {
    const plugin = getAppleHealthPlugin();
    if (!isNativeIos() || !plugin || !state.crewState || !state.user || state.healthSyncInFlight) return;
    const targetDay = Math.max(1, Math.min(75, Number(day) || state.selectedDay));
    const key = `${state.user.uid}:${targetDay}`;
    const current = getEntryObj(state.crewState, state.user.uid, targetDay);
    const dateStr = getChallengeDayIso(state.crewState.challenge.startDate, targetDay);
    const timeZone = state.crewState.challenge.timeZone || "America/Chicago";

    state.healthSyncInFlight = true;
    try {
      const res = await plugin.getWorkoutsForDate({ date: dateStr, timeZone });
      const rawWorkouts = Array.isArray(res?.workouts) ? res.workouts.slice(0, 12) : [];
      const sig = workoutListSignature(rawWorkouts);
      if (rawWorkouts.length === 0) {
        state.lastHealthSig[key] = sig;
        if (!silent) showToast(`No Apple Watch workouts for Day ${targetDay}`);
        return;
      }
      if (silent && state.lastHealthSig[key] === sig) return;

      const totalMin = Math.round(rawWorkouts.reduce((s, w) => s + (Number(w.durationMinutes) || 0), 0));
      const mergedTypes = Array.from(
        new Set([...(current.workoutTypes || []), ...rawWorkouts.map((w) => w.chip).filter(Boolean)])
      );
      const nextMin = Math.max(Number(current.workoutMinutes) || 0, totalMin);
      const workoutsWithIcons = rawWorkouts.map((w) => ({
        ...w,
        iconSlug: w.iconSlug || getWorkoutIconSlug(w.chip || w.title || w.activityType),
      }));

      state.lastHealthSig[key] = sig;
      await patchMyEntry(targetDay, {
        workout: current.workout || totalMin >= 45,
        workoutMinutes: nextMin,
        workoutTypes: mergedTypes,
        workouts: workoutsWithIcons,
      });
      if (!silent) {
        state.healthDrawerOpen[key] = true;
        renderHomeTab();
        showToast(`Synced ${rawWorkouts.length} workout(s) · ${totalMin} / 45 min`);
      }
    } catch (err) {
      if (!silent) showToast(err?.message || "Health sync failed.");
    } finally {
      state.healthSyncInFlight = false;
    }
  }

  async function patchMyEntry(day, patch) {
    if (!state.activeCrewId || !state.crewState) return;
    const myUid = state.user.uid;
    const key = `${myUid}:${day}`;
    const prev = getEntryObj(state.crewState, myUid, day);
    const optimistic = { ...prev, ...patch };
    if (patch.workoutMinutes !== undefined && patch.workout === undefined) {
      optimistic.workout = Number(patch.workoutMinutes) >= 45;
    }
    if (patch.pagesRead !== undefined && patch.readDone === undefined) {
      optimistic.readDone = Number(patch.pagesRead) >= 10;
    }
    if (patch.waterLiters !== undefined && patch.waterDone === undefined) {
      optimistic.waterDone = Number(patch.waterLiters) >= 3;
    }
    state.crewState.entries[key] = optimistic;
    renderHomeTab();
    setSaveStatus("saving", "Saving");
    try {
      const res = await v2Api(`/api/crews/${encodeURIComponent(state.activeCrewId)}/entries/${day}`, {
        method: "PUT",
        body: JSON.stringify(patch),
      });
      state.crewState.entries[key] = res.entry;
      if (res.statsByMember) state.crewState.statsByMember = res.statsByMember;
      setSaveStatus("saved", "Saved");
      renderHomeTab();
    } catch (err) {
      state.crewState.entries[key] = prev;
      setSaveStatus("error", "Error");
      showToast(err.message);
      renderHomeTab();
    }
  }

  /* ---------- Screen 3 — Home Tab ---------- */

  function renderHomeTab() {
    const container = document.getElementById("view-today");
    const cs = state.crewState;
    if (!container || !cs || !state.user) return;
    const ch = cs.challenge;
    const limit = ch.weeklyCheatMealLimit ?? 2;
    const myUid = state.user.uid;
    const activeUid = state.peekUid && cs.members.some((m) => m.uid === state.peekUid) ? state.peekUid : myUid;
    const member = cs.members.find((m) => m.uid === activeUid) || cs.members[0];
    const isReadOnly = activeUid !== myUid;
    const day = state.selectedDay;
    const entry = getEntryObj(cs, activeUid, day);
    const stats = computeMemberMetrics(cs, activeUid, day);

    const workoutMin = getWorkoutMins(entry);
    const exDone = Boolean(entry.workout || workoutMin >= 45);
    const readDone = Boolean(entry.readDone || Number(entry.pagesRead) >= 10);
    const waterDone = Boolean(entry.waterDone || Number(entry.waterLiters) >= 3);
    const mindfulDone = Boolean(entry.mindfulEating && !(entry.cheatMealUsed && stats.cheatExceeded));
    const waterLitersNum = Number(entry.waterLiters) || 0;
    const pagesReadNum = Number(entry.pagesRead) || 0;
    const waterFillPct = Math.min(100, Math.round((waterLitersNum / 3) * 100));
    const workoutTypes = Array.isArray(entry.workoutTypes) ? entry.workoutTypes : [];
    const fourthSlot = state.user.fourthWorkoutSlot || "Pilates";
    const fixedSlots = [...PINNED_WORKOUT_TAGS];
    if (!fixedSlots.some((t) => t.toLowerCase() === fourthSlot.toLowerCase())) fixedSlots.push(fourthSlot);
    else fixedSlots.push("Pilates");

    const disabledAttr = isReadOnly ? "disabled" : "";
    const autoCol = isAutoCollapseEnabled();
    const drawerKey = `${activeUid}:${day}`;
    const synced = Array.isArray(entry.workouts) ? entry.workouts : [];
    const totalSyncedMin = Math.round(synced.reduce((s, w) => s + (Number(w.durationMinutes) || 0), 0));
    const activeW = synced[Math.min(synced.length - 1, Math.max(0, state.healthSessionIdx[drawerKey] || 0))] || null;
    const isDrawerOpen = Boolean(state.healthDrawerOpen[drawerKey]);
    const showHealthNative = Boolean(isNativeIos() && getAppleHealthPlugin() && !isReadOnly);

    const pulseHtml = cs.members.length > 1
      ? `<div class="pulse-strip" aria-label="Crew daily pulse">
          ${cs.members
            .map((m) => {
              const ms = computeMemberMetrics(cs, m.uid, day);
              const circ = 2 * Math.PI * 19;
              const offset = circ * (1 - ms.completedCount / 5);
              const ringColor = ms.isComplete ? "var(--accent-emerald)" : m.accent || "#E05A3A";
              return `
                <button type="button" class="pulse-chip ${m.uid === activeUid ? "is-selected" : ""}" data-v2-peek="${escapeHtml(m.uid)}">
                  <span class="pulse-ring-avatar">
                    <svg viewBox="0 0 44 44" aria-hidden="true">
                      <circle cx="22" cy="22" r="19" fill="none" stroke="var(--border-hairline)" stroke-width="3" />
                      <circle cx="22" cy="22" r="19" fill="none" stroke="${ringColor}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" />
                    </svg>
                    <span class="pulse-avatar-core" style="background:${escapeHtml(m.accent || "#E05A3A")}">${v2AvatarInner(m)}</span>
                  </span>
                  <span class="pulse-name">${escapeHtml(getMemberDisplayName(m))}</span>
                </button>
              `;
            })
            .join("")}
        </div>`
      : "";

    let healthHtml = "";
    if (synced.length > 0 && activeW) {
      healthHtml = `
        <div class="health-footer">
          <button type="button" class="health-summary-bar" data-v2-health-toggle="1">
            <div style="display:flex;align-items:center;gap:8px;min-width:0;">
              ${renderWorkoutIcon(activeW.iconSlug || activeW.chip || activeW.title, "sm")}
              <div class="health-summary-meta">
                <div class="health-summary-top tabular">${synced.length === 1 ? escapeHtml(activeW.title || activeW.activityType) : `${synced.length} workouts · ${totalSyncedMin} / 45m`}</div>
                <div class="health-summary-sub tabular">${Math.round(Number(activeW.durationMinutes) || 0)} min${activeW.activeCalories ? ` · ${Math.round(activeW.activeCalories)} kcal` : ""}${activeW.avgHeartRate ? ` · ${Math.round(activeW.avgHeartRate)} bpm` : ""}</div>
              </div>
            </div>
            <span class="health-summary-action">${isDrawerOpen ? "Hide" : "Details"}</span>
          </button>
          <div class="health-drawer ${isDrawerOpen ? "is-open" : ""}">
            <div class="health-drawer-inner"><div class="health-drawer-content">
              <div class="workout-drawer-foot">
                <span class="workout-sync-note">${escapeHtml(activeW.deviceName || "Apple Watch")} · Synced</span>
                ${showHealthNative ? `<button type="button" class="mini-sync-btn" id="v2SyncHealthNowBtn">Sync now</button>` : ""}
              </div>
            </div></div>
          </div>
        </div>
      `;
    } else if (showHealthNative) {
      healthHtml = `
        <div class="health-footer">
          <div class="health-connect-row">
            <div class="health-connect-left">
              <span class="health-badge">${ICONS.heartSolid}</span>
              <div class="health-connect-copy">
                <div class="health-connect-title">${isHealthConnected() ? "Apple Health connected" : "Connect Apple Health"}</div>
                <div class="health-connect-sub">${isHealthConnected() ? "Auto-syncing Apple Watch workouts" : "Read watch duration, kcal & HR"}</div>
              </div>
            </div>
            ${isHealthConnected() ? `<button type="button" class="mini-sync-btn" id="v2SyncHealthNowBtn">Sync now</button>` : `<button type="button" class="health-connect-btn" id="v2ConnectHealthBtn">Connect</button>`}
          </div>
        </div>
      `;
    }

    const order = sanitizeHabitOrderClient(state.user.habitOrder) || [...DEFAULT_HABIT_ORDER];
    const chevSvg = `<svg class="ticker-chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 9.5l6 6 6-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const cardMap = {
      workout: `
        <article class="ticker-card glass-card ${isReadOnly ? "is-readonly" : ""} ${autoCol && exDone && !state.expandedCards[`${drawerKey}:workout`] ? "is-collapsed" : ""}" style="--tile-accent: var(--accent-coral);" data-habit-card="workout">
          <div class="ticker-top ${autoCol && exDone ? "is-collapsible" : ""}" ${autoCol && exDone ? `data-v2-collapse="workout"` : ""}>
            <div class="ticker-heading">
              <div class="ticker-icon">${ICONS.dumbbell}</div>
              <div>
                <h2 class="ticker-title">45-Min Exercise</h2>
                ${workoutMin > 0 || exDone ? `<p class="ticker-desc tabular">${workoutMin > 0 ? `${workoutMin} / 45 min${workoutMin >= 45 ? " ✓" : ""}` : "45 min target met"}</p>` : ""}
              </div>
            </div>
            <div class="ticker-top-right">
              ${autoCol && exDone ? chevSvg : ""}
              <button type="button" class="check-toggle ${exDone ? "is-checked" : ""}" data-v2-toggle="workout" aria-label="Toggle 45-minute exercise" ${disabledAttr}>${ICONS.check}</button>
            </div>
          </div>
          <div class="ticker-collapse"><div class="ticker-collapse-inner">
            <div class="workout-slots-row">
              ${fixedSlots.map((tag) => {
                const active = workoutTypes.some((t) => t.toLowerCase() === tag.toLowerCase());
                return `<button type="button" class="workout-slot-btn tag-chip-with-icon ${active ? "is-active" : ""}" data-v2-tag="${escapeHtml(tag)}" ${disabledAttr}>${renderWorkoutIcon(tag, "xs")}<span>${escapeHtml(tag)}</span></button>`;
              }).join("")}
              ${!isReadOnly ? `<button type="button" class="workout-slot-btn is-other-trigger" id="v2LogWorkoutJump">Log →</button>` : ""}
            </div>
            <div class="ex-quick-row">
              <div class="ex-quick-steppers">
                <button type="button" class="ctrl-btn" data-v2-min-delta="-5" ${disabledAttr}>−5</button>
                <input type="number" class="ex-min-input tabular" id="v2MinInput" min="0" max="360" value="${workoutMin}" aria-label="Workout minutes" ${disabledAttr} />
                <button type="button" class="ctrl-btn" data-v2-min-delta="5" ${disabledAttr}>+5</button>
                <button type="button" class="ctrl-btn is-accent" data-v2-min-set="45" ${disabledAttr}>45m</button>
              </div>
              <span class="ex-target-note tabular ${workoutMin >= 45 ? "is-met" : ""}">${workoutMin >= 45 ? `${workoutMin} / 45m ✓` : `${workoutMin} / 45m`}</span>
            </div>
            ${healthHtml}
          </div></div>
        </article>`,
      noAlcohol: `
        <article class="ticker-card glass-card ${isReadOnly ? "is-readonly" : ""}" style="--tile-accent: var(--accent-emerald);" data-habit-card="noAlcohol">
          <div class="ticker-top">
            <div class="ticker-heading">
              <div class="ticker-icon">${ICONS.noAlcohol}</div>
              <div>
                <h2 class="ticker-title">No Alcohol</h2>
                ${entry.noAlcohol ? `<p class="ticker-desc">Done</p>` : ""}
              </div>
            </div>
            <button type="button" class="check-toggle ${entry.noAlcohol ? "is-checked" : ""}" data-v2-toggle="noAlcohol" aria-label="Toggle no alcohol" ${disabledAttr}>${ICONS.check}</button>
          </div>
        </article>`,
      read: `
        <article class="ticker-card glass-card ${isReadOnly ? "is-readonly" : ""} ${autoCol && readDone && !state.expandedCards[`${drawerKey}:read`] ? "is-collapsed" : ""}" style="--tile-accent: var(--accent-amber);" data-habit-card="read">
          <div class="ticker-top ${autoCol && readDone ? "is-collapsible" : ""}" ${autoCol && readDone ? `data-v2-collapse="read"` : ""}>
            <div class="ticker-heading">
              <div class="ticker-icon">${ICONS.book}</div>
              <div>
                <h2 class="ticker-title">Read 10 Pages</h2>
                ${readDone ? `<p class="ticker-desc tabular">${pagesReadNum} / 10 pg</p>` : ""}
              </div>
            </div>
            <div class="ticker-top-right">
              ${autoCol && readDone ? chevSvg : ""}
              <button type="button" class="check-toggle ${readDone ? "is-checked" : ""}" data-v2-toggle="readDone" aria-label="Toggle read 10 pages" ${disabledAttr}>${ICONS.check}</button>
            </div>
          </div>
          <div class="ticker-collapse"><div class="ticker-collapse-inner">
            <div class="meter-row">
              <div class="big-readout tabular">${pagesReadNum}<span>/ 10 pg</span></div>
              <div class="ctrl-group">
                <button type="button" class="ctrl-btn" data-v2-pages-delta="-1" ${disabledAttr}>−1</button>
                <button type="button" class="ctrl-btn is-accent" data-v2-pages-delta="5" ${disabledAttr}>+5</button>
                <button type="button" class="ctrl-btn" data-v2-pages-set="10" ${disabledAttr}>10</button>
              </div>
            </div>
            <div class="slider-wrap">
              <input type="range" id="v2PagesSlider" class="glass-slider" min="0" max="30" step="1" value="${Math.min(30, pagesReadNum)}" style="--pct:${Math.min(100, Math.round((Math.min(30, pagesReadNum) / 30) * 100))}%" ${disabledAttr} />
            </div>
          </div></div>
        </article>`,
      water: `
        <article class="ticker-card glass-card ${isReadOnly ? "is-readonly" : ""} ${autoCol && waterDone && !state.expandedCards[`${drawerKey}:water`] ? "is-collapsed" : ""}" style="--tile-accent: var(--accent-water);" data-habit-card="water">
          <div class="water-liquid" style="height:${waterFillPct}%;" aria-hidden="true"></div>
          <div class="ticker-top ${autoCol && waterDone ? "is-collapsible" : ""}" ${autoCol && waterDone ? `data-v2-collapse="water"` : ""}>
            <div class="ticker-heading">
              <div class="ticker-icon">${ICONS.droplet}</div>
              <div>
                <h2 class="ticker-title">Drink 3 L Water</h2>
                ${waterDone ? `<p class="ticker-desc tabular">${waterLitersNum} / 3.0 L</p>` : ""}
              </div>
            </div>
            <div class="ticker-top-right">
              ${autoCol && waterDone ? chevSvg : ""}
              <button type="button" class="check-toggle ${waterDone ? "is-checked" : ""}" data-v2-toggle="waterDone" aria-label="Toggle 3L water" ${disabledAttr}>${ICONS.check}</button>
            </div>
          </div>
          <div class="ticker-collapse"><div class="ticker-collapse-inner">
            <div class="meter-row">
              <div class="big-readout tabular">${waterLitersNum}<span>/ 3.0 L</span></div>
              <div class="ctrl-group">
                <button type="button" class="ctrl-btn" data-v2-water-delta="-0.25" ${disabledAttr}>−0.25</button>
                <button type="button" class="ctrl-btn is-accent" data-v2-water-delta="0.5" ${disabledAttr}>+0.5 L</button>
                <button type="button" class="ctrl-btn" data-v2-water-set="3" ${disabledAttr}>3 L</button>
              </div>
            </div>
            <div class="slider-wrap">
              <input type="range" id="v2WaterSlider" class="glass-slider" min="0" max="6" step="0.25" value="${Math.min(6, waterLitersNum)}" style="--pct:${Math.min(100, Math.round((Math.min(6, waterLitersNum) / 6) * 100))}%" ${disabledAttr} />
            </div>
          </div></div>
        </article>`,
      mindful: `
        <article class="ticker-card glass-card ${isReadOnly ? "is-readonly" : ""} ${autoCol && mindfulDone && !state.expandedCards[`${drawerKey}:mindful`] ? "is-collapsed" : ""}" style="--tile-accent: var(--accent-indigo);" data-habit-card="mindful">
          <div class="ticker-top ${autoCol && mindfulDone ? "is-collapsible" : ""}" ${autoCol && mindfulDone ? `data-v2-collapse="mindful"` : ""}>
            <div class="ticker-heading">
              <div class="ticker-icon">${ICONS.leaf}</div>
              <div>
                <h2 class="ticker-title">Mindful Eating</h2>
                ${mindfulDone ? `<p class="ticker-desc tabular">${stats.weekCheats}/${limit} cheats this week</p>` : ""}
              </div>
            </div>
            <div class="ticker-top-right">
              ${autoCol && mindfulDone ? chevSvg : ""}
              <button type="button" class="check-toggle ${entry.mindfulEating ? "is-checked" : ""}" data-v2-toggle="mindfulEating" aria-label="Toggle mindful eating" ${disabledAttr}>${ICONS.check}</button>
            </div>
          </div>
          <div class="ticker-collapse"><div class="ticker-collapse-inner">
            <div class="cheat-box">
              <div class="cheat-info">
                <div class="cheat-title-line">Cheat meal</div>
                <span class="cheat-sub tabular">${stats.weekCheats}/${limit} this week</span>
              </div>
              <button type="button" class="ios-switch ${entry.cheatMealUsed ? (stats.cheatExceeded ? "is-on is-over" : "is-on") : ""}" id="v2CheatSwitch" role="switch" aria-checked="${Boolean(entry.cheatMealUsed)}" ${disabledAttr}><span class="switch-track"></span></button>
            </div>
          </div></div>
        </article>`,
    };

    container.innerHTML = `
      ${
        isReadOnly
          ? `<div class="v2-peek-banner">
               <span>Read-only · ${escapeHtml(getMemberDisplayName(member))}</span>
               <div style="display:flex;gap:6px;">
                 <button type="button" class="chip-btn" id="v2PeekProfileBtn" style="height:28px;font-size:11.5px;">Profile</button>
                 <button type="button" class="chip-btn" id="v2PeekCheerBtn" style="height:28px;font-size:11.5px;">Cheer</button>
                 <button type="button" class="soft-btn" id="v2PeekBackBtn" style="height:28px;font-size:11.5px;">Back</button>
               </div>
             </div>`
          : ""
      }

      <div class="glass-card v2-hero-card">
        <div style="min-width:0;">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;">
            <button type="button" class="step-circle" id="v2PrevDayBtn" ${day <= 1 ? "disabled" : ""} aria-label="Previous day" style="width:28px;height:28px;">${ICONS.chevronLeft}</button>
            <button type="button" class="step-circle" id="v2NextDayBtn" ${day >= 75 ? "disabled" : ""} aria-label="Next day" style="width:28px;height:28px;">${ICONS.chevronRight}</button>
            <span class="week-kicker tabular">Week ${stats.week}</span>
          </div>
          <h1 class="v2-hero-day tabular">Day ${day}</h1>
          <div class="v2-hero-sub tabular">${escapeHtml(formatDayDate(ch.startDate, day))} · ${stats.currentStreak}d streak · ${stats.weekCheats}/${limit} cheats</div>
          <button type="button" class="v2-tracker-cta" id="v2OpenTrackerBtn">View Full Tracker →</button>
        </div>
        <div class="hero-ring" style="width:76px;height:76px;flex-shrink:0;">
          ${buildRingSvg(stats.completedCount, 5, 31, 76, 8)}
          <div class="ring-center">
            <span class="ring-score tabular" style="font-size:20px;">${stats.completedCount}<span class="ring-denom" style="font-size:11px;">/5</span></span>
            <span class="ring-label" style="font-size:9.5px;">${stats.isComplete ? "Done" : "Today"}</span>
          </div>
        </div>
      </div>

      ${pulseHtml}

      <div class="ticker-stack">
        ${order.map((hid) => cardMap[hid] || "").join("")}
      </div>

      <div class="note-card glass-card">
        ${ICONS.note}
        <input type="text" class="note-input" id="v2NoteInput" maxlength="280" placeholder="${isReadOnly ? "No note yet" : `Add a note for Day ${day}...`}" value="${escapeHtml(entry.note || "")}" ${isReadOnly ? "readonly" : ""} />
      </div>
    `;

    container.querySelector("#v2OpenTrackerBtn")?.addEventListener("click", () => {
      state.calendarMemberUid = activeUid;
      setV2Tab("calendar");
    });
    container.querySelector("#v2PrevDayBtn")?.addEventListener("click", () => {
      if (state.selectedDay <= 1) return;
      state.selectedDay -= 1;
      triggerHaptic("light");
      renderHomeTab();
      if (isNativeIos() && isHealthConnected()) syncHealthForDay(state.selectedDay, { silent: true });
    });
    container.querySelector("#v2NextDayBtn")?.addEventListener("click", () => {
      if (state.selectedDay >= 75) return;
      state.selectedDay += 1;
      triggerHaptic("light");
      renderHomeTab();
      if (isNativeIos() && isHealthConnected()) syncHealthForDay(state.selectedDay, { silent: true });
    });
    container.querySelectorAll("[data-v2-peek]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const uid = btn.dataset.v2Peek;
        state.peekUid = uid === myUid ? null : uid;
        renderHomeTab();
      });
    });
    container.querySelector("#v2PeekBackBtn")?.addEventListener("click", () => {
      state.peekUid = null;
      renderHomeTab();
    });
    container.querySelector("#v2PeekProfileBtn")?.addEventListener("click", () => openUserProfileOverlay(activeUid));
    container.querySelector("#v2PeekCheerBtn")?.addEventListener("click", async () => {
      try {
        await v2Api(`/api/crews/${encodeURIComponent(state.activeCrewId)}/cheers`, {
          method: "POST",
          body: JSON.stringify({ toUid: activeUid, day, message: "Keep crushing it today!" }),
        });
        triggerHaptic("success");
        showToast(`Cheered ${getMemberDisplayName(member)}!`);
      } catch (err) {
        showToast(err.message);
      }
    });
    container.querySelectorAll("[data-v2-collapse]").forEach((hdr) => {
      hdr.addEventListener("click", (ev) => {
        if (ev.target.closest(".check-toggle")) return;
        const hid = hdr.dataset.v2Collapse;
        const k = `${drawerKey}:${hid}`;
        state.expandedCards[k] = !state.expandedCards[k];
        renderHomeTab();
      });
    });
    container.querySelector("[data-v2-health-toggle]")?.addEventListener("click", () => {
      state.healthDrawerOpen[drawerKey] = !state.healthDrawerOpen[drawerKey];
      renderHomeTab();
    });
    container.querySelector("#v2ConnectHealthBtn")?.addEventListener("click", connectHealth);
    container.querySelector("#v2SyncHealthNowBtn")?.addEventListener("click", () => syncHealthForDay(day, { silent: false }));

    if (isReadOnly) return;

    container.querySelector("#v2LogWorkoutJump")?.addEventListener("click", () => setV2Tab("workouts"));
    container.querySelectorAll("[data-v2-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const field = btn.dataset.v2Toggle;
        const cur = field === "workout" ? exDone : field === "readDone" ? readDone : field === "waterDone" ? waterDone : Boolean(entry[field]);
        triggerHaptic("light");
        patchMyEntry(day, { [field]: !cur });
      });
    });
    container.querySelectorAll("[data-v2-tag]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const tag = btn.dataset.v2Tag;
        const exists = workoutTypes.some((t) => t.toLowerCase() === tag.toLowerCase());
        const nextTypes = exists ? workoutTypes.filter((t) => t.toLowerCase() !== tag.toLowerCase()) : [...workoutTypes, tag];
        patchMyEntry(day, { workoutTypes: nextTypes, workout: nextTypes.length > 0 ? true : exDone });
      });
    });
    container.querySelectorAll("[data-v2-min-delta]").forEach((btn) => {
      btn.addEventListener("click", () => {
        patchMyEntry(day, { workoutMinutes: Math.max(0, Math.min(360, workoutMin + Number(btn.dataset.v2MinDelta))) });
      });
    });
    container.querySelectorAll("[data-v2-min-set]").forEach((btn) => {
      btn.addEventListener("click", () => patchMyEntry(day, { workoutMinutes: Number(btn.dataset.v2MinSet) }));
    });
    container.querySelector("#v2MinInput")?.addEventListener("blur", (e) => {
      const next = Math.max(0, Math.min(360, Math.round(Number(e.target.value) || 0)));
      if (next !== workoutMin) patchMyEntry(day, { workoutMinutes: next });
    });
    container.querySelectorAll("[data-v2-pages-delta]").forEach((btn) => {
      btn.addEventListener("click", () => patchMyEntry(day, { pagesRead: Math.max(0, Math.min(500, pagesReadNum + Number(btn.dataset.v2PagesDelta))) }));
    });
    container.querySelectorAll("[data-v2-pages-set]").forEach((btn) => {
      btn.addEventListener("click", () => patchMyEntry(day, { pagesRead: Number(btn.dataset.v2PagesSet) }));
    });
    container.querySelector("#v2PagesSlider")?.addEventListener("change", (e) => patchMyEntry(day, { pagesRead: Number(e.target.value) }));
    container.querySelectorAll("[data-v2-water-delta]").forEach((btn) => {
      btn.addEventListener("click", () => patchMyEntry(day, { waterLiters: Math.max(0, Math.min(6, Math.round((waterLitersNum + Number(btn.dataset.v2WaterDelta)) * 100) / 100)) }));
    });
    container.querySelectorAll("[data-v2-water-set]").forEach((btn) => {
      btn.addEventListener("click", () => patchMyEntry(day, { waterLiters: Number(btn.dataset.v2WaterSet) }));
    });
    container.querySelector("#v2WaterSlider")?.addEventListener("change", (e) => patchMyEntry(day, { waterLiters: Number(e.target.value) }));
    container.querySelector("#v2CheatSwitch")?.addEventListener("click", () => {
      const turningOn = !entry.cheatMealUsed;
      patchMyEntry(day, turningOn && stats.weekCheats < limit ? { cheatMealUsed: true, mindfulEating: true } : { cheatMealUsed: turningOn });
    });
    container.querySelector("#v2NoteInput")?.addEventListener("blur", (e) => {
      const val = e.target.value.trim();
      if (val !== (entry.note || "")) patchMyEntry(day, { note: val });
    });
  }

  /* ---------- Screen 4 — Feed Tab ---------- */

  function renderFeedTab() {
    const container = document.getElementById("view-feed");
    if (!container) return;
    const crew = state.crews.find((c) => c.id === state.activeCrewId) || state.crews[0];
    const posts = state.feedPosts || [];

    const switcherHtml = state.feedScope === "crew" && state.crews.length > 1
      ? `<div class="member-scroller" style="margin-top:8px;">
          ${state.crews
            .map((c) => `<button type="button" class="member-pill ${c.id === state.activeCrewId ? "is-active" : ""}" data-switch-crew="${escapeHtml(c.id)}">${escapeHtml(c.title)}</button>`)
            .join("")}
        </div>`
      : "";

    const cardsHtml = posts.length
      ? posts
          .map((p) => {
            const author = p.author || { uid: p.authorUid, displayName: "Athlete", initials: "A", accent: "#E05A3A" };
            const kudos = Array.isArray(p.kudosUids) ? p.kudosUids : [];
            const cheered = kudos.includes(state.user?.uid);
            const metrics = Array.isArray(p.metrics) && p.metrics.length
              ? p.metrics.slice(0, 3)
              : [{ label: "Duration", val: `${p.durationMinutes || 45}m` }];
            return `
              <article class="glass-card feed-card">
                <div class="feed-card-head">
                  <button type="button" class="feed-author-btn" data-v2-profile="${escapeHtml(author.uid)}">
                    <span class="avatar-md" style="background:${escapeHtml(author.accent || "#E05A3A")}">${v2AvatarInner(author)}</span>
                    <div style="min-width:0;">
                      <div class="feed-author-name">${escapeHtml(author.displayName || "Athlete")}</div>
                      <div class="feed-author-sub tabular">Day ${p.day} · ${escapeHtml(formatTimeAgoShort(p.createdAt))}</div>
                    </div>
                  </button>
                  ${renderWorkoutIcon(p.iconSlug || p.tag || p.title, "md")}
                </div>
                <div class="feed-title">${escapeHtml(p.title)}</div>
                ${p.caption ? `<p style="margin:0;font-size:13px;color:var(--ink-2);line-height:1.4;">${escapeHtml(p.caption)}</p>` : ""}
                <div class="feed-metrics-bar tabular">
                  ${metrics.map((m) => `<span class="feed-metric-pill"><strong>${escapeHtml(m.val)}</strong><span>${escapeHtml(m.label)}</span></span>`).join("")}
                </div>
                <div class="feed-footer">
                  <button type="button" class="v2-kudos-pill ${cheered ? "is-active" : ""}" data-v2-kudos="${escapeHtml(p.id)}" aria-pressed="${cheered}">
                    ${ICONS.thumbUpSolid}
                    <span class="tabular">${cheered ? "Cheered" : "Cheer"}${kudos.length ? ` · ${kudos.length}` : ""}</span>
                  </button>
                  ${p.durationMinutes >= 45 ? `<span class="workout-45-badge">45m+ ✓</span>` : ""}
                </div>
              </article>
            `;
          })
          .join("")
      : `<div class="glass-card empty-state-card">
          <h3>${state.feedScope === "following" ? "No Following Activity Yet" : "Crew Feed is Ready"}</h3>
          <p>${state.feedScope === "following" ? "Follow athletes from your crew or invite friends to see their workouts and 5/5 milestones here." : "Complete a workout or close all 5 habits to post your first milestone."}</p>
          <button type="button" class="primary-btn" id="v2FeedInviteBtn" style="height:42px;padding:0 18px;">+ Invite Friends</button>
        </div>`;

    container.innerHTML = `
      <div class="feed-stack">
        <div class="v2-feed-header">
          <h2>Feed</h2>
          <button type="button" class="soft-btn" id="v2HeaderInviteBtn" style="height:36px;padding:0 14px;">+ Invite</button>
        </div>
        <div class="ios-seg is-two">
          <button type="button" class="${state.feedScope === "following" ? "is-active" : ""}" data-feed-scope="following">Following</button>
          <button type="button" class="${state.feedScope === "crew" ? "is-active" : ""}" data-feed-scope="crew">Crew</button>
        </div>
        ${switcherHtml}
        <div class="feed-stack">${cardsHtml}</div>
      </div>
    `;

    const openInv = () => openShareInviteSheet(crew);
    container.querySelector("#v2HeaderInviteBtn")?.addEventListener("click", openInv);
    container.querySelector("#v2FeedInviteBtn")?.addEventListener("click", openInv);
    container.querySelectorAll("[data-feed-scope]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        state.feedScope = btn.dataset.feedScope;
        await loadFeed();
        renderFeedTab();
      });
    });
    container.querySelectorAll("[data-switch-crew]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        state.activeCrewId = btn.dataset.switchCrew;
        await v2Api("/api/me", { method: "PATCH", body: JSON.stringify({ activeCrewId: state.activeCrewId }) });
        await Promise.all([loadCrewState(), loadFeed(), loadPlans()]);
        renderFeedTab();
      });
    });
    container.querySelectorAll("[data-v2-profile]").forEach((btn) => {
      btn.addEventListener("click", () => openUserProfileOverlay(btn.dataset.v2Profile));
    });
    container.querySelectorAll("[data-v2-kudos]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const postId = btn.dataset.v2Kudos;
        triggerHaptic("light");
        try {
          const res = await v2Api(`/api/feed/${encodeURIComponent(postId)}/kudos`, { method: "POST" });
          const target = state.feedPosts.find((p) => p.id === postId);
          if (target) target.kudosUids = res.kudosUids;
          renderFeedTab();
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  }

  /* ---------- Screen 5 — Workouts Tab ---------- */

  function collectRecentWorkouts() {
    const items = [];
    for (const p of state.feedPosts || []) {
      if (p.authorUid === state.user?.uid && p.type === "workout") {
        items.push({
          id: p.id,
          kind: "app",
          title: p.title,
          iconSlug: p.iconSlug || p.tag,
          durationMinutes: p.durationMinutes || 0,
          sub: `Day ${p.day} · ${p.durationMinutes || 0} / 45m`,
          sourceLabel: "In-App",
          createdAt: p.createdAt,
        });
      }
    }
    const entries = state.crewState?.entries || {};
    for (const [k, entry] of Object.entries(entries)) {
      if (!k.startsWith(`${state.user?.uid}:`)) continue;
      const dayNum = Number(k.split(":")[1]) || 1;
      for (const w of entry.workouts || []) {
        if (w.source === "manual") continue;
        items.push({
          id: w.id,
          kind: "watch",
          title: w.title || w.activityType || "Watch Workout",
          iconSlug: w.iconSlug || w.chip || w.title,
          durationMinutes: Math.round(Number(w.durationMinutes) || 0),
          sub: `Day ${dayNum} · ${Math.round(Number(w.durationMinutes) || 0)}m${w.activeCalories ? ` · ${Math.round(w.activeCalories)} kcal` : ""}`,
          sourceLabel: w.deviceName || "Apple Watch",
          createdAt: w.startTime || "",
        });
      }
    }
    items.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
    return items;
  }

  function renderLibRows(group, query) {
    const q = String(query || "").trim().toLowerCase();
    const list = EXERCISE_DATABASE.filter((ex) => {
      if (group && group !== "All" && ex.group !== group) return false;
      if (q && !`${ex.name} ${ex.group} ${ex.equipment} ${ex.target || ""}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (!list.length) return `<p style="text-align:center;color:var(--ink-2);font-size:13px;padding:14px 0;">No exercises match "${escapeHtml(query)}".</p>`;
    const shown = q || group !== "All" ? list.slice(0, 50) : list.slice(0, 20);
    return shown
      .map(
        (ex) => `
      <button type="button" class="glass-card library-row" data-v2-guide="${escapeHtml(ex.id)}">
        <div class="library-row-left">
          ${renderWorkoutIcon(ex.iconSlug || ex.name, "sm")}
          <div style="min-width:0;">
            <div class="library-row-title">${escapeHtml(ex.name)}</div>
            <div class="library-row-sub">${escapeHtml(ex.group)} · ${escapeHtml(ex.equipment)}</div>
          </div>
        </div>
        <span class="live-ex-info-btn" aria-hidden="true">i</span>
      </button>
    `
      )
      .join("");
  }

  function renderWorkoutsTab() {
    const container = document.getElementById("view-workouts");
    if (!container) return;
    const allPresets = PRESET_WORKOUTS.filter((p) => state.workoutCat === "all" || p.catKey === state.workoutCat);
    const visiblePresets = state.showAllPresets || state.workoutCat !== "all" ? allPresets : allPresets.slice(0, 4);
    const recent = collectRecentWorkouts().filter((r) => state.recentFilter === "all" || r.kind === state.recentFilter);

    const allPlans = [...(state.myPlans || []), ...(state.crewPlans || [])];
    const uniquePlansById = new Map();
    for (const p of allPlans) uniquePlansById.set(p.id, p);

    container.innerHTML = `
      <div class="feed-stack">
        <div class="glass-card workouts-start-card" style="flex-direction:column;align-items:stretch;gap:10px;">
          <div style="display:flex;align-items:baseline;justify-content:space-between;">
            <h2 style="font-family:var(--font-serif);font-size:28px;font-weight:700;letter-spacing:-0.02em;margin:0;">Workouts</h2>
            <span class="tabular" style="font-size:12px;color:var(--ink-2);font-weight:600;">Day ${state.selectedDay} · 45m min</span>
          </div>
          <button type="button" class="primary-btn is-full" id="v2StartEmptyBtn" style="height:48px;">+ Start Empty Workout</button>
        </div>

        ${
          plansUi?.renderTrainingPlansSectionHtml
            ? plansUi.renderTrainingPlansSectionHtml({
                myPlans: state.myPlans || [],
                crewPlans: state.crewPlans || [],
                activeTab: state.planTab,
                currentAuthorId: state.user?.uid || "",
                escapeHtml,
                renderWorkoutIcon,
              })
            : ""
        }

        <div>
          <div class="section-subhead">
            <h3>Starter 45-Min Presets</h3>
            ${allPresets.length > 4 && state.workoutCat === "all" ? `<button type="button" class="soft-btn" id="v2TogglePresetsBtn" style="height:28px;font-size:11.5px;padding:0 10px;">${state.showAllPresets ? "Show 4" : `Show all ${allPresets.length}`}</button>` : ""}
          </div>
          <div class="cat-pills-row">
            ${PRESET_CATEGORIES.map((c) => `<button type="button" class="btn-chip ${state.workoutCat === c.id ? "is-active" : ""}" data-v2-cat="${c.id}">${escapeHtml(c.label)}</button>`).join("")}
          </div>
          <div class="preset-grid">
            ${visiblePresets
              .map(
                (p) => `
                <button type="button" class="glass-card preset-card" data-v2-preset="${escapeHtml(p.id)}">
                  <div class="preset-card-top">
                    <span class="feed-tag-pill tag-chip-with-icon" style="--tag-color:${p.accent};">${renderWorkoutIcon(p.iconSlug || p.tag, "xs")}<span>${escapeHtml(p.tag)}</span></span>
                  </div>
                  <div class="preset-title">${escapeHtml(p.title)}</div>
                  <div class="preset-sub">${escapeHtml(p.subtitle)}</div>
                  <div class="preset-card-footer tabular"><span>${p.exercises.length} ${p.exercises.length === 1 ? "exercise" : "exercises"}</span><span>Start →</span></div>
                </button>
              `
              )
              .join("")}
          </div>
        </div>

        <div>
          <div class="section-subhead">
            <h3>Exercise Library</h3>
            <span style="font-size:11.5px;color:var(--ink-3);font-weight:600;">${EXERCISE_DATABASE.length} exercises</span>
          </div>
          <input type="search" class="field-input" id="v2LibSearch" placeholder="Search ${EXERCISE_DATABASE.length} exercises..." value="${escapeHtml(state.libQuery)}" style="height:40px;margin-bottom:8px;" />
          <div class="cat-pills-row" style="margin-bottom:8px;">
            ${EXERCISE_GROUPS.map((g) => `<button type="button" class="btn-chip ${state.libGroup === g ? "is-active" : ""}" data-v2-lib-group="${escapeHtml(g)}">${escapeHtml(g)}</button>`).join("")}
          </div>
          <div class="library-card-list" id="v2LibResults">${renderLibRows(state.libGroup, state.libQuery)}</div>
        </div>

        <div>
          <div class="section-subhead"><h3>Recent Workouts</h3></div>
          <div class="ios-seg" style="margin-bottom:8px;">
            <button type="button" class="${state.recentFilter === "all" ? "is-active" : ""}" data-v2-rec="all">All</button>
            <button type="button" class="${state.recentFilter === "app" ? "is-active" : ""}" data-v2-rec="app">In-App</button>
            <button type="button" class="${state.recentFilter === "watch" ? "is-active" : ""}" data-v2-rec="watch">Apple Watch</button>
          </div>
          ${
            recent.length
              ? `<div class="feed-stack">${recent
                  .slice(0, 12)
                  .map(
                    (r) => `
                  <div class="glass-card recent-workout-row">
                    <div class="recent-workout-left">
                      ${renderWorkoutIcon(r.iconSlug || r.title, "md")}
                      <div style="min-width:0;">
                        <div class="recent-workout-title">${escapeHtml(r.title)}</div>
                        <div class="recent-workout-meta tabular">${escapeHtml(r.sub)}</div>
                      </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;">
                      ${r.durationMinutes >= 45 ? `<span class="workout-45-badge">45m+ ✓</span>` : ""}
                      <span class="source-badge ${r.kind === "watch" ? "is-watch" : "is-app"}">${escapeHtml(r.sourceLabel)}</span>
                    </div>
                  </div>
                `
                  )
                  .join("")}</div>`
              : `<div class="glass-card empty-state-card"><p>No workouts logged yet. Start a session above or sync Apple Watch.</p></div>`
          }
        </div>
      </div>
    `;

    const bindGuides = (root) => {
      root.querySelectorAll("[data-v2-guide]").forEach((btn) => {
        btn.addEventListener("click", () => openExerciseGuideSheet(btn.dataset.v2Guide));
      });
    };
    bindGuides(container);

    container.querySelector("#v2StartEmptyBtn")?.addEventListener("click", () => {
      startSharedLiveWorkout(null, buildV2LiveHooks());
    });
    container.querySelector("#v2TogglePresetsBtn")?.addEventListener("click", () => {
      state.showAllPresets = !state.showAllPresets;
      renderWorkoutsTab();
    });
    container.querySelectorAll("[data-v2-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.workoutCat = btn.dataset.v2Cat;
        renderWorkoutsTab();
      });
    });
    container.querySelectorAll("[data-v2-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = PRESET_WORKOUTS.find((p) => p.id === btn.dataset.v2Preset);
        if (preset) startSharedLiveWorkout(preset, buildV2LiveHooks());
      });
    });
    container.querySelector("#v2LibSearch")?.addEventListener("input", (e) => {
      state.libQuery = e.target.value;
      const box = container.querySelector("#v2LibResults");
      if (box) {
        box.innerHTML = renderLibRows(state.libGroup, state.libQuery);
        bindGuides(box);
      }
    });
    container.querySelectorAll("[data-v2-lib-group]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.libGroup = btn.dataset.v2LibGroup;
        container.querySelectorAll("[data-v2-lib-group]").forEach((b) => b.classList.toggle("is-active", b === btn));
        const box = container.querySelector("#v2LibResults");
        if (box) {
          box.innerHTML = renderLibRows(state.libGroup, state.libQuery);
          bindGuides(box);
        }
      });
    });
    container.querySelectorAll("[data-v2-rec]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.recentFilter = btn.dataset.v2Rec;
        renderWorkoutsTab();
      });
    });

    if (plansUi) {
      const pCtx = buildV2PlansCtx();
      container.querySelectorAll("[data-plan-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.planTab = btn.dataset.planTab === "crew" ? "crew" : "mine";
          renderWorkoutsTab();
        });
      });
      container.querySelectorAll("[data-plan-new-btn]").forEach((btn) => {
        btn.addEventListener("click", () => {
          plansUi.openPlanBuilderSheet({
            existingPlan: null,
            ctx: pCtx,
            onSave: async (payload) => {
              await v2Api("/api/v2/plans", {
                method: "POST",
                body: JSON.stringify({ ...payload, crewId: state.activeCrewId }),
              });
              await loadPlans();
              state.planTab = "mine";
              renderWorkoutsTab();
              showToast("Training Plan created!");
            },
          });
        });
      });
      container.querySelectorAll("[data-plan-edit-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const plan = uniquePlansById.get(btn.dataset.planEditId);
          if (!plan) return;
          plansUi.openPlanBuilderSheet({
            existingPlan: plan,
            ctx: pCtx,
            onSave: async (payload) => {
              await v2Api(`/api/v2/plans/${encodeURIComponent(plan.id)}`, {
                method: "PATCH",
                body: JSON.stringify(payload),
              });
              await loadPlans();
              renderWorkoutsTab();
              showToast("Training Plan saved");
            },
            onDelete: async (planId) => {
              await v2Api(`/api/v2/plans/${encodeURIComponent(planId)}`, { method: "DELETE" });
              await loadPlans();
              renderWorkoutsTab();
              showToast("Training Plan deleted");
            },
          });
        });
      });
      container.querySelectorAll("[data-plan-share-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const plan = uniquePlansById.get(btn.dataset.planShareId);
          if (!plan) return;
          plansUi.openSharePlanSheet({
            plan,
            ctx: pCtx,
            isOwner: plan.authorId === state.user?.uid,
            onToggleCrewShare: async (planId, nextShared) => {
              await v2Api(`/api/v2/plans/${encodeURIComponent(planId)}`, {
                method: "PATCH",
                body: JSON.stringify({ sharedWithCrew: nextShared }),
              });
              await loadPlans();
              renderWorkoutsTab();
            },
          });
        });
      });
      container.querySelectorAll("[data-plan-save-copy-share]").forEach((btn) => {
        btn.addEventListener("click", async () => {
          const shareId = btn.dataset.planSaveCopyShare;
          if (!shareId) return;
          btn.disabled = true;
          try {
            await v2Api(`/api/v2/plans/import/${encodeURIComponent(shareId)}`, {
              method: "POST",
              body: JSON.stringify({ crewId: state.activeCrewId }),
            });
            await loadPlans();
            state.planTab = "mine";
            renderWorkoutsTab();
            showToast("Saved copy to My Plans!");
          } catch (err) {
            btn.disabled = false;
            showToast(err.message || "Could not copy Training Plan");
          }
        });
      });
      container.querySelectorAll("[data-plan-start-id]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const plan = uniquePlansById.get(btn.dataset.planStartId);
          const session = plan?.sessions?.[Number(btn.dataset.planSessionIdx)];
          if (session) {
            startSharedLiveWorkout(
              plansUi.buildPresetFromPlanSession(session, plan.title),
              buildV2LiveHooks()
            );
          }
        });
      });
    }
  }

  /* ---------- Screen 5b — 75 Days Tab (Progress + Leaderboard + 11 Weeks) ---------- */

  function renderCalendarTab() {
    const container = document.getElementById("view-calendar");
    const cs = state.crewState;
    if (!container || !cs) return;
    const ch = cs.challenge;
    const limit = ch.weeklyCheatMealLimit ?? 2;
    const targetUid = state.calendarMemberUid || state.user?.uid || cs.members[0]?.uid;
    const member = cs.members.find((m) => m.uid === targetUid) || cs.members[0];
    if (!member) return;
    const stats = computeMemberMetrics(cs, member.uid, ch.activeDay);
    const pct = Math.round((stats.perfectDays / 75) * 100);

    const lbRows = cs.members
      .map((m) => {
        const ms = computeMemberMetrics(cs, m.uid, ch.activeDay);
        return { member: m, stats: ms };
      })
      .sort((a, b) => {
        if (state.lbSort === "streak") {
          return b.stats.currentStreak - a.stats.currentStreak || b.stats.perfectDays - a.stats.perfectDays;
        }
        if (state.lbSort === "overall") {
          return b.stats.perfectDays - a.stats.perfectDays || b.stats.currentStreak - a.stats.currentStreak;
        }
        return b.stats.completedCount - a.stats.completedCount || b.stats.currentStreak - a.stats.currentStreak;
      });

    const lbHtml = lbRows
      .map((row, idx) => {
        const m = row.member;
        const ms = row.stats;
        const metricLabel =
          state.lbSort === "streak"
            ? `${ms.currentStreak}d`
            : state.lbSort === "overall"
              ? `${ms.perfectDays}/75`
              : `${ms.completedCount}/5`;
        const isPicked = m.uid === member.uid;
        return `
          <button type="button" class="v2-lb-row" data-cal-lb-member="${escapeHtml(m.uid)}" style="${isPicked ? "border-color:var(--brand);" : ""}">
            <div class="v2-lb-left">
              <span class="v2-lb-rank ${idx < 3 ? "is-top" : ""}">${idx + 1}</span>
              <span class="avatar-sm" style="background:${escapeHtml(m.accent || "#E05A3A")}">${v2AvatarInner(m)}</span>
              <div style="min-width:0;">
                <div style="font-size:13.5px;font-weight:700;color:var(--ink-1);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(getMemberDisplayName(m))}</div>
                <div style="font-size:11px;color:var(--ink-2);">${ms.currentStreak}d streak · ${ms.perfectDays} perfect</div>
              </div>
            </div>
            <span class="v2-lb-score">${metricLabel}</span>
          </button>
        `;
      })
      .join("");

    const weeksHtml = [];
    for (let w = 1; w <= 11; w += 1) {
      const { start, end } = getWeekDayRange(w);
      const wCheats = countWeekCheats(cs, member.uid, w);
      const tiles = [];
      for (let d = start; d <= end; d += 1) {
        const e = getEntryObj(cs, member.uid, d);
        const count = computeDoneCount(e, wCheats, limit);
        const cls = count === 5 ? "is-complete" : count > 0 ? "is-partial" : "";
        const isToday = d === ch.activeDay ? "is-today" : "";
        tiles.push(`
          <button type="button" class="v2-day-tile ${cls} ${isToday}" data-cal-day="${d}" aria-label="Day ${d}: ${count}/5">
            ${e.cheatMealUsed ? `<span class="cheat-dot" aria-hidden="true"></span>` : ""}
            <span>${d}</span>
          </button>
        `);
      }
      weeksHtml.push(`
        <div class="v2-tracker-week">
          <div class="v2-tracker-week-head tabular">
            <span>Week ${w} · ${escapeHtml(formatShortDate(ch.startDate, start))} – ${escapeHtml(formatShortDate(ch.startDate, end))}</span>
            <span>${wCheats}/${limit} cheats</span>
          </div>
          <div class="v2-tracker-grid">${tiles.join("")}</div>
        </div>
      `);
    }

    container.innerHTML = `
      <div class="feed-stack">
        <div style="padding:2px 2px 0;">
          <h2 style="font-family:var(--font-serif);font-size:28px;font-weight:700;letter-spacing:-0.02em;margin:0;color:var(--ink-1);">75 Days</h2>
          <p style="margin:2px 0 0;font-size:13px;color:var(--ink-2);">${escapeHtml(ch.title || "Beyond")}</p>
        </div>

        ${
          cs.members.length > 1
            ? `<div class="member-scroller">
                ${cs.members
                  .map(
                    (m) =>
                      `<button type="button" class="member-pill ${m.uid === member.uid ? "is-active" : ""}" data-cal-member="${escapeHtml(m.uid)}">${escapeHtml(getMemberDisplayName(m))}</button>`
                  )
                  .join("")}
              </div>`
            : ""
        }

        <div class="overall-card glass-card">
          <div class="overall-head">
            <span class="overall-label">${escapeHtml(getMemberDisplayName(member))}</span>
            <span class="overall-pct tabular">${stats.perfectDays} / 75 · ${pct}%</span>
          </div>
          <div class="overall-track"><div class="overall-fill" style="width:${pct}%"></div></div>
        </div>

        <div class="stat-strip glass-card">
          <div class="stat-cell"><span class="stat-cell-label">Streak</span><span class="stat-cell-val tabular">${stats.currentStreak}<span>d</span></span></div>
          <div class="stat-cell"><span class="stat-cell-label">Water</span><span class="stat-cell-val tabular">${stats.totalWater}<span>L</span></span></div>
          <div class="stat-cell"><span class="stat-cell-label">Pages</span><span class="stat-cell-val tabular">${stats.totalPages}</span></div>
        </div>

        <div class="glass-card" style="padding:12px;display:flex;flex-direction:column;gap:9px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-size:13px;font-weight:750;text-transform:uppercase;letter-spacing:0.05em;color:var(--ink-2);">Crew Leaderboard</span>
          </div>
          <div class="ios-seg">
            <button type="button" class="${state.lbSort === "today" ? "is-active" : ""}" data-lb-sort="today">Today</button>
            <button type="button" class="${state.lbSort === "streak" ? "is-active" : ""}" data-lb-sort="streak">Streak</button>
            <button type="button" class="${state.lbSort === "overall" ? "is-active" : ""}" data-lb-sort="overall">75 Days</button>
          </div>
          <div class="v2-leaderboard-list">${lbHtml}</div>
        </div>

        <div>${weeksHtml.join("")}</div>
      </div>
    `;

    container.querySelectorAll("[data-cal-member], [data-cal-lb-member]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.calendarMemberUid = btn.dataset.calMember || btn.dataset.calLbMember;
        renderCalendarTab();
      });
    });
    container.querySelectorAll("[data-lb-sort]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.lbSort = btn.dataset.lbSort;
        renderCalendarTab();
      });
    });
    container.querySelectorAll("[data-cal-day]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedDay = Number(btn.dataset.calDay);
        state.peekUid = member.uid === state.user?.uid ? null : member.uid;
        setV2Tab("today");
      });
    });
  }

  /* ---------- Screen 5c — Profile Tab (Self Profile Inline) ---------- */

  function renderProfileMarkup(container, prof) {
    const u = prof?.user || state.user;
    if (!u) return;
    const st = prof?.stats || { day: state.selectedDay || 1, currentStreak: 0, totalWorkouts: 0 };
    const recentPosts = Array.isArray(prof?.recentPosts) ? prof.recentPosts : [];
    const crews = Array.isArray(prof?.crews) ? prof.crews : state.crews || [];
    const activeCrew = state.crews.find((c) => c.id === state.activeCrewId) || state.crews[0];

    container.innerHTML = `
      <div class="feed-stack">
        <div style="display:flex;align-items:center;justify-content:space-between;padding:2px 2px 0;">
          <h2 style="font-family:var(--font-serif);font-size:28px;font-weight:700;letter-spacing:-0.02em;margin:0;color:var(--ink-1);">Profile</h2>
          <button type="button" class="soft-btn" id="v2TabEditProfBtn" style="height:36px;padding:0 14px;font-size:13px;">Edit</button>
        </div>

        <div class="glass-card profile-hero-card">
          <div class="profile-hero-top">
            <div class="avatar-xl" style="width:72px;height:72px;background:${escapeHtml(u.accent || "#E05A3A")}">${v2AvatarInner(u)}</div>
            <div class="profile-hero-info">
              <h2 style="font-family:var(--font-serif);font-size:24px;font-weight:700;letter-spacing:-0.02em;">${escapeHtml(u.displayName || "Athlete")}</h2>
              <p style="font-weight:600;color:var(--brand-ink);">@${escapeHtml(u.handle || "athlete")}</p>
              ${u.bio ? `<p style="margin-top:4px;font-size:13px;color:var(--ink-2);">${escapeHtml(u.bio)}</p>` : ""}
              ${u.currentBook ? `<p style="margin-top:3px;font-size:12px;color:var(--ink-3);">Reading: ${escapeHtml(u.currentBook)}</p>` : ""}
            </div>
          </div>

          <div class="profile-stat-strip tabular" style="grid-template-columns:repeat(3,1fr);">
            <div class="profile-stat-box"><strong>Day ${st.day}</strong><span>Progress</span></div>
            <div class="profile-stat-box"><strong>${st.currentStreak}d</strong><span>Streak</span></div>
            <div class="profile-stat-box"><strong>${st.totalWorkouts}</strong><span>Workouts</span></div>
          </div>

          <div style="display:flex;gap:16px;font-size:13px;color:var(--ink-2);padding-top:4px;">
            <span><strong style="color:var(--ink-1);" class="tabular">${prof?.followingCount ?? 0}</strong> Following</span>
            <span><strong style="color:var(--ink-1);" class="tabular">${prof?.followersCount ?? 0}</strong> Followers</span>
          </div>
        </div>

        <div class="v2-settings-group">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <h3 style="margin:0;">Crews</h3>
            <div style="display:flex;gap:6px;">
              ${activeCrew ? `<button type="button" class="btn-chip is-active" id="v2ProfInviteBtn" style="height:30px;padding:0 11px;font-size:12px;">+ Invite</button>` : ""}
              <button type="button" class="btn-chip" id="v2ProfManageCrewBtn" style="height:30px;padding:0 11px;font-size:12px;">+ Create / Join</button>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            ${
              crews.length
                ? crews.map((c) => `<span class="btn-chip is-active" style="pointer-events:none;">${escapeHtml(c.title)}</span>`).join("")
                : `<span style="font-size:12.5px;color:var(--ink-2);">No crews joined yet.</span>`
            }
          </div>
        </div>

        <div>
          <div class="section-subhead"><h3>Recent Activity</h3></div>
          ${
            recentPosts.length
              ? `<div class="feed-stack">${recentPosts
                  .slice(0, 10)
                  .map(
                    (p) => `
                  <div class="glass-card recent-workout-row">
                    <div class="recent-workout-left">
                      ${renderWorkoutIcon(p.iconSlug || p.tag || p.title, "md")}
                      <div style="min-width:0;">
                        <div class="recent-workout-title">${escapeHtml(p.title)}</div>
                        <div class="recent-workout-meta tabular">Day ${p.day} · ${escapeHtml(formatTimeAgoShort(p.createdAt))}</div>
                      </div>
                    </div>
                    ${p.durationMinutes >= 45 ? `<span class="workout-45-badge">45m+ ✓</span>` : ""}
                  </div>
                `
                  )
                  .join("")}</div>`
              : `<div class="glass-card empty-state-card"><p>No activity posted yet.</p></div>`
          }
        </div>
      </div>
    `;

    container.querySelector("#v2TabEditProfBtn")?.addEventListener("click", () => openEditProfileSheet(u));
    container.querySelector("#v2ProfInviteBtn")?.addEventListener("click", () => openShareInviteSheet(activeCrew));
    container.querySelector("#v2ProfManageCrewBtn")?.addEventListener("click", () => {
      state.onboardMode = "home";
      showOnboardingScreen();
    });
  }

  async function renderProfileTab() {
    const container = document.getElementById("view-profile");
    if (!container || !state.user?.uid) return;
    if (state.selfProfile) {
      renderProfileMarkup(container, state.selfProfile);
    } else {
      renderProfileMarkup(container, { user: state.user, crews: state.crews, recentPosts: [] });
    }
    try {
      const prof = await v2Api(`/api/users/${encodeURIComponent(state.user.uid)}/profile`);
      state.selfProfile = prof;
      if (state.tab === "profile") renderProfileMarkup(container, prof);
    } catch {
      // Keep cached/local profile markup on transient fetch error
    }
  }

  /* ---------- Screen 7 — Full 75-Day Tracker Sheet ---------- */

  function openTrackerSheet(targetUid = state.user?.uid) {
    const cs = state.crewState;
    if (!cs) return;
    const ch = cs.challenge;
    const limit = ch.weeklyCheatMealLimit ?? 2;
    const member = cs.members.find((m) => m.uid === targetUid) || cs.members[0];
    const stats = computeMemberMetrics(cs, member.uid, ch.activeDay);
    const pct = Math.round((stats.perfectDays / 75) * 100);

    const weeksHtml = [];
    for (let w = 1; w <= 11; w += 1) {
      const { start, end } = getWeekDayRange(w);
      const wCheats = countWeekCheats(cs, member.uid, w);
      const tiles = [];
      for (let d = start; d <= end; d += 1) {
        const e = getEntryObj(cs, member.uid, d);
        const count = computeDoneCount(e, wCheats, limit);
        const cls = count === 5 ? "is-complete" : count > 0 ? "is-partial" : "";
        const isToday = d === ch.activeDay ? "is-today" : "";
        tiles.push(`
          <button type="button" class="v2-day-tile ${cls} ${isToday}" data-tracker-day="${d}" aria-label="Day ${d}: ${count}/5">
            ${e.cheatMealUsed ? `<span class="cheat-dot" aria-hidden="true"></span>` : ""}
            <span>${d}</span>
          </button>
        `);
      }
      weeksHtml.push(`
        <div class="v2-tracker-week">
          <div class="v2-tracker-week-head tabular">
            <span>Week ${w} · ${escapeHtml(formatShortDate(ch.startDate, start))} – ${escapeHtml(formatShortDate(ch.startDate, end))}</span>
            <span>${wCheats}/${limit} cheats</span>
          </div>
          <div class="v2-tracker-grid">${tiles.join("")}</div>
        </div>
      `);
    }

    const html = `
      <div class="feed-stack">
        ${
          cs.members.length > 1
            ? `<div class="member-scroller">
                ${cs.members
                  .map((m) => `<button type="button" class="member-pill ${m.uid === member.uid ? "is-active" : ""}" data-tracker-member="${escapeHtml(m.uid)}">${escapeHtml(getMemberDisplayName(m))}</button>`)
                  .join("")}
              </div>`
            : ""
        }
        <div class="overall-card glass-card">
          <div class="overall-head">
            <span class="overall-label">${escapeHtml(getMemberDisplayName(member))}</span>
            <span class="overall-pct tabular">${stats.perfectDays} / 75 · ${pct}%</span>
          </div>
          <div class="overall-track"><div class="overall-fill" style="width:${pct}%"></div></div>
        </div>
        <div class="stat-strip glass-card">
          <div class="stat-cell"><span class="stat-cell-label">Streak</span><span class="stat-cell-val tabular">${stats.currentStreak}<span>d</span></span></div>
          <div class="stat-cell"><span class="stat-cell-label">Water</span><span class="stat-cell-val tabular">${stats.totalWater}<span>L</span></span></div>
          <div class="stat-cell"><span class="stat-cell-label">Pages</span><span class="stat-cell-val tabular">${stats.totalPages}</span></div>
        </div>
        <div>${weeksHtml.join("")}</div>
      </div>
    `;

    openSheet("75-Day Tracker", ch.title, html);
    const body = document.getElementById("sheetBody");
    body.querySelectorAll("[data-tracker-member]").forEach((btn) => {
      btn.addEventListener("click", () => openTrackerSheet(btn.dataset.trackerMember));
    });
    body.querySelectorAll("[data-tracker-day]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.selectedDay = Number(btn.dataset.trackerDay);
        state.peekUid = member.uid === state.user.uid ? null : member.uid;
        closeSheet();
        setV2Tab("today");
      });
    });
  }

  /* ---------- Screen 8 — User Profile Overlay ---------- */

  async function openUserProfileOverlay(targetUid) {
    const el = document.getElementById("profileOverlay");
    if (!targetUid) return;
    if (targetUid === state.user?.uid) {
      if (el && !el.classList.contains("hidden")) {
        el.classList.add("hidden");
        unlockBodyScrollIfNoModals();
      }
      setV2Tab("profile");
      return;
    }
    if (!el) return;
    el.classList.remove("hidden");
    lockBodyScroll();
    el.innerHTML = `<div class="overlay-inner"><div class="glass-card empty-state-card"><p>Loading profile...</p></div></div>`;
    try {
      const prof = await v2Api(`/api/users/${encodeURIComponent(targetUid)}/profile`);
      const u = prof.user;
      const st = prof.stats || { day: 1, currentStreak: 0, totalWorkouts: 0 };
      const recentPosts = Array.isArray(prof.recentPosts) ? prof.recentPosts : [];

      el.innerHTML = `
        <div class="overlay-inner">
          <div class="overlay-topbar">
            <button type="button" class="ctrl-btn" id="v2ProfBackBtn">Back</button>
            <span class="overlay-title">Profile</span>
            ${
              prof.isSelf
                ? `<button type="button" class="soft-btn" id="v2EditProfBtn" style="height:34px;font-size:12.5px;">Edit</button>`
                : prof.isLegacyPlaceholder
                  ? `<span class="source-badge is-app">Web Crew</span>`
                  : `<button type="button" class="${prof.isFollowing ? "soft-btn" : "primary-btn"}" id="v2FollowToggleBtn" style="height:34px;padding:0 14px;font-size:12.5px;">${prof.isFollowing ? "Following" : "Follow"}</button>`
            }
          </div>

          <div class="glass-card profile-hero-card">
            <div class="profile-hero-top">
              <div class="avatar-xl" style="width:72px;height:72px;background:${escapeHtml(u.accent || "#E05A3A")}">${v2AvatarInner(u)}</div>
              <div class="profile-hero-info">
                <h2 style="font-family:var(--font-serif);font-size:24px;font-weight:700;letter-spacing:-0.02em;">${escapeHtml(u.displayName)}</h2>
                <p style="font-weight:600;color:var(--brand-ink);">@${escapeHtml(u.handle || "athlete")}</p>
                ${u.bio ? `<p style="margin-top:4px;font-size:13px;color:var(--ink-2);">${escapeHtml(u.bio)}</p>` : ""}
                ${u.currentBook ? `<p style="margin-top:3px;font-size:12px;color:var(--ink-3);">Reading: ${escapeHtml(u.currentBook)}</p>` : ""}
              </div>
            </div>

            <div class="profile-stat-strip tabular" style="grid-template-columns:repeat(3,1fr);">
              <div class="profile-stat-box"><strong>Day ${st.day}</strong><span>Progress</span></div>
              <div class="profile-stat-box"><strong>${st.currentStreak}d</strong><span>Streak</span></div>
              <div class="profile-stat-box"><strong>${st.totalWorkouts}</strong><span>Workouts</span></div>
            </div>

            <div style="display:flex;gap:16px;font-size:13px;color:var(--ink-2);padding-top:4px;">
              <span><strong style="color:var(--ink-1);" class="tabular">${prof.followingCount}</strong> Following</span>
              <span><strong style="color:var(--ink-1);" class="tabular">${prof.followersCount}</strong> Followers</span>
            </div>
          </div>

          ${
            prof.crews?.length
              ? `<div class="v2-settings-group">
                   <h3>Crews</h3>
                   <div style="display:flex;flex-wrap:wrap;gap:8px;">
                     ${prof.crews.map((c) => `<span class="btn-chip is-active" style="pointer-events:none;">${escapeHtml(c.title)}</span>`).join("")}
                   </div>
                 </div>`
              : ""
          }

          <div>
            <div class="section-subhead"><h3>Recent Activity</h3></div>
            ${
              recentPosts.length
                ? `<div class="feed-stack">${recentPosts
                    .slice(0, 10)
                    .map(
                      (p) => `
                    <div class="glass-card recent-workout-row">
                      <div class="recent-workout-left">
                        ${renderWorkoutIcon(p.iconSlug || p.tag || p.title, "md")}
                        <div style="min-width:0;">
                          <div class="recent-workout-title">${escapeHtml(p.title)}</div>
                          <div class="recent-workout-meta tabular">Day ${p.day} · ${escapeHtml(formatTimeAgoShort(p.createdAt))}</div>
                        </div>
                      </div>
                      ${p.durationMinutes >= 45 ? `<span class="workout-45-badge">45m+ ✓</span>` : ""}
                    </div>
                  `
                    )
                    .join("")}</div>`
                : `<div class="glass-card empty-state-card"><p>No activity posted yet.</p></div>`
            }
          </div>
        </div>
      `;

      el.querySelector("#v2ProfBackBtn")?.addEventListener("click", () => {
        el.classList.add("hidden");
        unlockBodyScrollIfNoModals();
      });
      el.querySelector("#v2FollowToggleBtn")?.addEventListener("click", async () => {
        await v2Api(`/api/users/${encodeURIComponent(u.uid)}/follow`, {
          method: prof.isFollowing ? "DELETE" : "POST",
        });
        triggerHaptic("light");
        openUserProfileOverlay(u.uid);
      });
      el.querySelector("#v2EditProfBtn")?.addEventListener("click", () => openEditProfileSheet(u));
    } catch (err) {
      el.innerHTML = `
        <div class="overlay-inner">
          <div class="overlay-topbar">
            <button type="button" class="ctrl-btn" id="v2ProfBackBtn">Back</button>
            <span class="overlay-title">Profile</span>
            <span></span>
          </div>
          <div class="glass-card empty-state-card"><p>${escapeHtml(err.message)}</p></div>
        </div>
      `;
      el.querySelector("#v2ProfBackBtn")?.addEventListener("click", () => {
        el.classList.add("hidden");
        unlockBodyScrollIfNoModals();
      });
    }
  }

  function openEditProfileSheet(u) {
    let draftAvatar = u.avatarDataUrl || null;
    let draftAccent = u.accent || "#E05A3A";
    openSheet(
      "Edit Profile",
      "",
      `
        <div class="feed-stack">
          <div class="photo-picker-row">
            <span class="avatar-lg" id="v2EditAvPrev" style="background:${escapeHtml(draftAccent)}">${v2AvatarInner({ ...u, avatarDataUrl: draftAvatar })}</span>
            <label class="soft-btn" style="cursor:pointer;">
              Change Photo
              <input type="file" accept="image/*" id="v2EditPhotoInput" hidden />
            </label>
          </div>
          <div class="field-group"><label class="field-label" for="v2EdName">Name</label><input type="text" class="field-input" id="v2EdName" maxlength="32" value="${escapeHtml(u.displayName || "")}" /></div>
          <div class="field-group"><label class="field-label" for="v2EdHandle">Handle</label><input type="text" class="field-input" id="v2EdHandle" maxlength="24" value="${escapeHtml(u.handle || "")}" /></div>
          <div class="field-group"><label class="field-label" for="v2EdBio">Bio</label><input type="text" class="field-input" id="v2EdBio" maxlength="160" value="${escapeHtml(u.bio || "")}" /></div>
          <div class="field-group"><label class="field-label" for="v2EdBook">Current book</label><input type="text" class="field-input" id="v2EdBook" maxlength="80" value="${escapeHtml(u.currentBook || "")}" /></div>
          <div class="swatch-row">${ACCENTS.map((hex) => `<button type="button" class="swatch-dot ${hex === draftAccent ? "is-active" : ""}" style="background:${hex}" data-v2-accent="${hex}"></button>`).join("")}</div>
          <button type="button" class="primary-btn is-full" id="v2SaveProfBtn" style="height:48px;">Save Profile</button>
        </div>
      `
    );
    const body = document.getElementById("sheetBody");
    body.querySelectorAll("[data-v2-accent]").forEach((dot) => {
      dot.addEventListener("click", () => {
        draftAccent = dot.dataset.v2Accent;
        body.querySelectorAll("[data-v2-accent]").forEach((d) => d.classList.toggle("is-active", d === dot));
        const prev = body.querySelector("#v2EditAvPrev");
        if (prev) prev.style.background = draftAccent;
      });
    });
    body.querySelector("#v2EditPhotoInput")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      openPhotoCropModal(file, {
        accent: draftAccent,
        onApply: (dataUrl) => {
          draftAvatar = dataUrl;
          const prev = body.querySelector("#v2EditAvPrev");
          if (prev) prev.innerHTML = `<img class="avatar-img" src="${escapeHtml(dataUrl)}" alt="" />`;
        },
      });
    });
    body.querySelector("#v2SaveProfBtn")?.addEventListener("click", async () => {
      const res = await v2Api("/api/me", {
        method: "PATCH",
        body: JSON.stringify({
          displayName: body.querySelector("#v2EdName").value.trim(),
          handle: body.querySelector("#v2EdHandle").value.trim(),
          bio: body.querySelector("#v2EdBio").value.trim(),
          currentBook: body.querySelector("#v2EdBook").value.trim(),
          accent: draftAccent,
          avatarDataUrl: draftAvatar,
        }),
      });
      state.user = res.user;
      if (state.selfProfile?.user) state.selfProfile.user = res.user;
      renderTopBar();
      renderHomeTab();
      closeSheet();
      if (state.tab === "profile") renderProfileTab();
      else {
        const el = document.getElementById("profileOverlay");
        if (el && !el.classList.contains("hidden")) openUserProfileOverlay(u.uid);
      }
      showToast("Profile updated");
    });
  }

  /* ---------- Screen 9 — Share & Crew Invite Sheet ---------- */

  function openShareInviteSheet(crewObj = null) {
    const crew = crewObj || state.crews.find((c) => c.id === state.activeCrewId) || state.crews[0];
    if (!crew) return;
    const rawCode = crew.inviteCode || "";
    const formattedCode = rawCode ? formatInviteCode(rawCode) : "";
    const joinUrl = rawCode ? `${INVITE_ORIGIN}/join/${rawCode}` : "";

    const html = rawCode
      ? `
        <div class="feed-stack">
          <div class="v2-invite-code-well">
            <span style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:var(--ink-3);">Crew Join Code</span>
            <div class="v2-invite-code-text tabular">${escapeHtml(formattedCode)}</div>
            <button type="button" class="soft-btn" id="v2CopyCodeBtn" style="height:36px;padding:0 16px;">Copy Code</button>
          </div>
          <div class="v2-invite-link-row">
            <span>${escapeHtml(joinUrl)}</span>
            <button type="button" class="ctrl-btn" id="v2CopyLinkBtn" style="height:32px;flex-shrink:0;">Copy</button>
          </div>
          <button type="button" class="primary-btn is-full" id="v2NativeShareBtn" style="height:48px;">Share Invite</button>
        </div>
      `
      : `
        <div class="feed-stack">
          <p style="margin:0;font-size:14px;color:var(--ink-2);line-height:1.45;">
            You're currently in Solo mode. Convert "${escapeHtml(crew.title)}" into a crew to generate a 6-character invite code and shareable Universal Link.
          </p>
          <button type="button" class="primary-btn is-full" id="v2ConvertCrewBtn" style="height:48px;">Convert to Crew & Generate Code</button>
        </div>
      `;

    openSheet("Invite Friends", crew.title, html);
    const body = document.getElementById("sheetBody");
    body.querySelector("#v2CopyCodeBtn")?.addEventListener("click", async (e) => {
      await navigator.clipboard?.writeText?.(rawCode).catch(() => {});
      e.currentTarget.textContent = "Copied ✓";
      e.currentTarget.style.color = "var(--accent-emerald-ink)";
      triggerHaptic("light");
    });
    body.querySelector("#v2CopyLinkBtn")?.addEventListener("click", async (e) => {
      await navigator.clipboard?.writeText?.(joinUrl).catch(() => {});
      e.currentTarget.textContent = "Copied ✓";
      triggerHaptic("light");
    });
    body.querySelector("#v2NativeShareBtn")?.addEventListener("click", async () => {
      const sharePayload = {
        title: `Join ${crew.title} on Beyond`,
        text: `Join my Beyond crew with code ${formattedCode}: ${joinUrl}`,
        url: joinUrl,
      };
      const capShare = getCapSharePlugin();
      try {
        if (capShare?.share) await capShare.share(sharePayload);
        else if (navigator.share) await navigator.share(sharePayload);
        else {
          await navigator.clipboard?.writeText?.(sharePayload.text);
          showToast("Invite text copied!");
        }
      } catch {
        // User cancelled share sheet
      }
    });
    body.querySelector("#v2ConvertCrewBtn")?.addEventListener("click", async (e) => {
      e.currentTarget.disabled = true;
      const res = await v2Api(`/api/crews/${encodeURIComponent(crew.id)}`, {
        method: "PATCH",
        body: JSON.stringify({ regenerateInvite: true }),
      });
      await refreshMeAndEnter();
      openShareInviteSheet(res.crew);
    });
  }

  /* ---------- Screen 10 — Grouped Inset Settings Sheet ---------- */

  function openV2SettingsSheet(preserveScroll = false) {
    const u = state.user;
    if (!u) return;
    const crew = state.crews.find((c) => c.id === state.activeCrewId) || state.crews[0];
    const isHost = Boolean(crew && crew.hostUid === u.uid);
    const themePref = getThemePref();
    const order = sanitizeHabitOrderClient(u.habitOrder) || [...DEFAULT_HABIT_ORDER];
    const np = u.notificationPrefs || { reminderEnabled: true, crewCheers: true, workoutSummaries: true };

    const html = `
      <div class="v2-settings-group">
        <h3>Appearance</h3>
        <div class="ios-seg">
          <button type="button" class="${themePref === "light" ? "is-active" : ""}" data-v2-theme="light">Light Glass</button>
          <button type="button" class="${themePref === "dark" ? "is-active" : ""}" data-v2-theme="dark">Dark Obsidian</button>
          <button type="button" class="${themePref === "system" ? "is-active" : ""}" data-v2-theme="system">System</button>
        </div>
        <div class="toggle-line">
          <span>Always use Dark Obsidian in Live Workout</span>
          <button type="button" class="ios-switch ${isGymDarkModeEnabled() ? "is-on" : ""}" id="v2SetGymDark" role="switch" aria-checked="${isGymDarkModeEnabled()}"><span class="switch-track"></span></button>
        </div>
        <div class="toggle-line">
          <span>Auto-collapse completed habits</span>
          <button type="button" class="ios-switch ${isAutoCollapseEnabled() ? "is-on" : ""}" id="v2SetAutoCol" role="switch" aria-checked="${isAutoCollapseEnabled()}"><span class="switch-track"></span></button>
        </div>
      </div>

      <div class="v2-settings-group">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          <h3>Habit Order</h3>
          <button type="button" class="ctrl-btn" id="v2OrderResetBtn" style="height:26px;font-size:11px;">Reset</button>
        </div>
        <div class="v2-habit-order-list">
          ${order
            .map(
              (hid, idx) => `
            <div class="v2-habit-order-row">
              <span>${escapeHtml(HABIT_META[hid]?.label || hid)}</span>
              <div class="v2-habit-order-btns">
                <button type="button" data-order-move="${idx}" data-order-dir="-1" ${idx === 0 ? "disabled" : ""} aria-label="Move up">↑</button>
                <button type="button" data-order-move="${idx}" data-order-dir="1" ${idx === order.length - 1 ? "disabled" : ""} aria-label="Move down">↓</button>
              </div>
            </div>
          `
            )
            .join("")}
        </div>
      </div>

      <div class="v2-settings-group">
        <h3>Account & Privacy</h3>
        <div style="font-size:13.5px;color:var(--ink-1);font-weight:600;">${escapeHtml(u.displayName)} <span style="color:var(--ink-3);font-weight:500;">· ${escapeHtml(u.provider || "apple")}</span></div>
        ${u.email ? `<div style="font-size:12px;color:var(--ink-2);">${escapeHtml(u.email)}</div>` : ""}
        <div class="ios-seg is-two">
          <button type="button" class="${u.feedVisibility !== "crew" ? "is-active" : ""}" data-v2-vis="followers">Followers Feed</button>
          <button type="button" class="${u.feedVisibility === "crew" ? "is-active" : ""}" data-v2-vis="crew">Crew Only</button>
        </div>
        <button type="button" class="soft-btn is-full" id="v2SignOutBtn" style="height:42px;">Sign Out</button>
      </div>

      ${
        crew
          ? `<div class="v2-settings-group">
               <h3>Crew Controls</h3>
               <div style="font-size:13.5px;font-weight:600;">${escapeHtml(crew.title)} · ${crew.memberCount || 1} member(s)</div>
               <div class="backup-grid">
                 <button type="button" class="crew-action-btn is-primary" id="v2SetInviteBtn">Share Invite</button>
                 <button type="button" class="crew-action-btn" id="v2SetNewCrewBtn">+ Create / Join</button>
               </div>
               ${
                 isHost
                   ? `<div class="field-group">
                        <label class="field-label" for="v2CrewRename">Crew name</label>
                        <div class="inline-row">
                          <input type="text" class="field-input" id="v2CrewRename" maxlength="48" value="${escapeHtml(crew.title)}" />
                          <button type="button" class="soft-btn" id="v2SaveCrewTitleBtn" style="height:44px;">Save</button>
                        </div>
                      </div>
                      <button type="button" class="soft-btn is-full" id="v2RegenInviteBtn" style="height:40px;">Regenerate Invite Code</button>`
                   : ""
               }
               ${
                 state.crews.length > 1 || !isHost
                   ? `<button type="button" class="danger-btn" id="v2LeaveCrewBtn" style="height:40px;width:100%;">Leave Crew</button>`
                   : ""
               }
             </div>`
          : ""
      }

      <div class="v2-settings-group">
        <h3>Apple Health</h3>
        <div class="sync-status ${isHealthConnected() ? "is-ok" : ""}">
          ${isHealthConnected() ? "Connected — auto-syncing Apple Watch workouts on launch, resume & day switch." : "Not connected yet."}
        </div>
        <div class="backup-grid">
          ${
            isHealthConnected()
              ? `<button type="button" class="crew-action-btn is-primary" id="v2SetHealthSync">Sync Now</button>
                 <button type="button" class="danger-btn" id="v2SetHealthOff" style="height:44px;">Disconnect</button>`
              : `<button type="button" class="primary-btn is-full" id="v2SetHealthOn" style="grid-column:1/-1;">Connect Apple Health</button>`
          }
        </div>
        <div class="field-group">
          <label class="field-label" for="v2ApiBaseInput">API server URL (optional)</label>
          <input type="url" class="field-input" id="v2ApiBaseInput" placeholder="${escapeHtml(DEFAULT_NATIVE_API_BASE)}" value="${escapeHtml(getApiBase() === DEFAULT_NATIVE_API_BASE ? "" : getApiBase())}" />
          <button type="button" class="soft-btn" id="v2SaveApiBaseBtn" style="height:34px;align-self:flex-start;">Save URL</button>
        </div>
      </div>

      <div class="v2-settings-group">
        <h3>Notifications</h3>
        <div class="toggle-line"><span>Daily habit reminder</span><button type="button" class="ios-switch ${np.reminderEnabled ? "is-on" : ""}" data-v2-notif="reminderEnabled" role="switch" aria-checked="${Boolean(np.reminderEnabled)}"><span class="switch-track"></span></button></div>
        <div class="toggle-line"><span>Crew cheers & kudos</span><button type="button" class="ios-switch ${np.crewCheers ? "is-on" : ""}" data-v2-notif="crewCheers" role="switch" aria-checked="${Boolean(np.crewCheers)}"><span class="switch-track"></span></button></div>
        <div class="toggle-line"><span>Workout summaries</span><button type="button" class="ios-switch ${np.workoutSummaries ? "is-on" : ""}" data-v2-notif="workoutSummaries" role="switch" aria-checked="${Boolean(np.workoutSummaries)}"><span class="switch-track"></span></button></div>
      </div>

      <div class="v2-settings-group">
        <h3>Export My Data</h3>
        <div class="backup-grid">
          <button type="button" class="crew-action-btn" id="v2ExportJsonBtn">Export JSON</button>
          <button type="button" class="crew-action-btn" id="v2ExportCsvBtn">Export CSV</button>
        </div>
      </div>

      <div class="v2-settings-group" style="border-color:rgba(220,38,38,0.28);">
        <h3 style="color:var(--accent-danger);">Danger Zone</h3>
        <button type="button" class="danger-btn" id="v2OpenDeleteStepBtn" style="height:44px;width:100%;">Delete Account</button>
      </div>
    `;

    openSheet("Settings", "", html, { preserveScroll });
    const body = document.getElementById("sheetBody");

    body.querySelectorAll("[data-v2-theme]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(btn.dataset.v2Theme);
        body.querySelectorAll("[data-v2-theme]").forEach((b) => b.classList.toggle("is-active", b === btn));
      });
    });
    body.querySelector("#v2SetGymDark")?.addEventListener("click", async (e) => {
      const next = !isGymDarkModeEnabled();
      setGymDarkMode(next);
      e.currentTarget.classList.toggle("is-on", next);
      e.currentTarget.setAttribute("aria-checked", String(next));
      await v2Api("/api/me", { method: "PATCH", body: JSON.stringify({ gymDarkMode: next }) }).catch(() => {});
    });
    body.querySelector("#v2SetAutoCol")?.addEventListener("click", (e) => {
      const next = !isAutoCollapseEnabled();
      setAutoCollapse(next);
      e.currentTarget.classList.toggle("is-on", next);
      e.currentTarget.setAttribute("aria-checked", String(next));
      renderHomeTab();
    });
    body.querySelectorAll("[data-order-move]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const idx = Number(btn.dataset.orderMove);
        const dir = Number(btn.dataset.orderDir);
        const nextOrder = [...order];
        const swap = idx + dir;
        if (swap < 0 || swap >= nextOrder.length) return;
        [nextOrder[idx], nextOrder[swap]] = [nextOrder[swap], nextOrder[idx]];
        const res = await v2Api("/api/me", { method: "PATCH", body: JSON.stringify({ habitOrder: nextOrder }) });
        state.user = res.user;
        renderHomeTab();
        openV2SettingsSheet(true);
      });
    });
    body.querySelector("#v2OrderResetBtn")?.addEventListener("click", async () => {
      const res = await v2Api("/api/me", { method: "PATCH", body: JSON.stringify({ habitOrder: DEFAULT_HABIT_ORDER }) });
      state.user = res.user;
      renderHomeTab();
      openV2SettingsSheet(true);
    });
    body.querySelectorAll("[data-v2-vis]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const res = await v2Api("/api/me", { method: "PATCH", body: JSON.stringify({ feedVisibility: btn.dataset.v2Vis }) });
        state.user = res.user;
        openV2SettingsSheet(true);
      });
    });
    body.querySelectorAll("[data-v2-notif]").forEach((sw) => {
      sw.addEventListener("click", async () => {
        const k = sw.dataset.v2Notif;
        const nextNp = { ...np, [k]: !np[k] };
        const res = await v2Api("/api/me", { method: "PATCH", body: JSON.stringify({ notificationPrefs: nextNp }) });
        state.user = res.user;
        openV2SettingsSheet(true);
      });
    });
    body.querySelector("#v2SignOutBtn")?.addEventListener("click", handleSignOut);
    body.querySelector("#v2SetInviteBtn")?.addEventListener("click", () => openShareInviteSheet(crew));
    body.querySelector("#v2SetNewCrewBtn")?.addEventListener("click", () => {
      closeSheet();
      state.onboardMode = "home";
      showOnboardingScreen();
    });
    body.querySelector("#v2SaveCrewTitleBtn")?.addEventListener("click", async () => {
      const title = body.querySelector("#v2CrewRename").value.trim();
      if (!title) return;
      await v2Api(`/api/crews/${encodeURIComponent(crew.id)}`, { method: "PATCH", body: JSON.stringify({ title }) });
      await refreshMeAndEnter();
      openV2SettingsSheet(true);
      showToast("Crew renamed");
    });
    body.querySelector("#v2RegenInviteBtn")?.addEventListener("click", async () => {
      const res = await v2Api(`/api/crews/${encodeURIComponent(crew.id)}`, { method: "PATCH", body: JSON.stringify({ regenerateInvite: true }) });
      await refreshMeAndEnter();
      openShareInviteSheet(res.crew);
    });
    body.querySelector("#v2LeaveCrewBtn")?.addEventListener("click", async () => {
      if (!window.confirm(`Leave "${crew.title}"?`)) return;
      await v2Api(`/api/crews/${encodeURIComponent(crew.id)}/leave`, { method: "POST" });
      closeSheet();
      await refreshMeAndEnter();
    });
    body.querySelector("#v2SetHealthOn")?.addEventListener("click", async () => {
      await connectHealth();
      openV2SettingsSheet(true);
    });
    body.querySelector("#v2SetHealthSync")?.addEventListener("click", async () => {
      await syncHealthForDay(state.selectedDay, { silent: false });
      openV2SettingsSheet(true);
    });
    body.querySelector("#v2SetHealthOff")?.addEventListener("click", () => {
      setHealthConnected(false);
      openV2SettingsSheet(true);
    });
    body.querySelector("#v2SaveApiBaseBtn")?.addEventListener("click", () => {
      const raw = body.querySelector("#v2ApiBaseInput").value.trim().replace(/\/+$/, "");
      setApiBase(raw);
      showToast(raw ? "API URL updated" : "Reset to default cloud server");
    });
    body.querySelector("#v2ExportJsonBtn")?.addEventListener("click", () =>
      v2Download("/api/v2/export", "beyond-my-data.json").catch((err) => showToast(err.message))
    );
    body.querySelector("#v2ExportCsvBtn")?.addEventListener("click", () =>
      v2Download("/api/v2/export.csv", "beyond-my-data.csv").catch((err) => showToast(err.message))
    );
    body.querySelector("#v2OpenDeleteStepBtn")?.addEventListener("click", openDeleteAccountConfirmSheet);
  }

  function openDeleteAccountConfirmSheet() {
    openSheet(
      "Delete Account",
      "App Store Guideline 5.1.1(v) — Permanent Action",
      `
        <div class="feed-stack">
          <p style="margin:0;font-size:13.5px;color:var(--ink-2);line-height:1.5;">
            This permanently deletes your profile, personal habit entries, feed posts, and follow links. If you are a crew host, host ownership transfers automatically. Type <strong style="color:var(--ink-1);">DELETE</strong> below to confirm.
          </p>
          <input type="text" class="field-input" id="v2DeleteConfirmInput" placeholder="Type DELETE" autocomplete="off" autocapitalize="characters" />
          <button type="button" class="danger-btn" id="v2ConfirmDeleteBtn" style="height:48px;width:100%;" disabled>Permanently Delete Account</button>
        </div>
      `
    );
    const body = document.getElementById("sheetBody");
    const inp = body.querySelector("#v2DeleteConfirmInput");
    const btn = body.querySelector("#v2ConfirmDeleteBtn");
    inp?.addEventListener("input", () => {
      btn.disabled = inp.value.trim().toUpperCase() !== "DELETE";
    });
    btn?.addEventListener("click", async () => {
      btn.disabled = true;
      btn.textContent = "Deleting...";
      try {
        await v2Api("/api/me", { method: "DELETE" });
        await handleSignOut();
        showToast("Account permanently deleted");
      } catch (err) {
        btn.disabled = false;
        btn.textContent = "Permanently Delete Account";
        showToast(err.message);
      }
    });
  }

  async function handleSignOut() {
    try {
      const fb = getFbAuthPlugin();
      if (fb?.signOut) await fb.signOut();
    } catch {}
    if (window.__V2_TEST_AUTH_TOKEN__) delete window.__V2_TEST_AUTH_TOKEN__;
    state.user = null;
    state.crews = [];
    state.activeCrewId = null;
    state.crewState = null;
    state.feedPosts = [];
    state.myPlans = [];
    state.crewPlans = [];
    state.selfProfile = null;
    state.calendarMemberUid = null;
    state.tab = "today";
    closeSheet();
    showAuthScreen();
  }

  /* ---------- Universal Links & Foreground Resume ---------- */

  const capApp = getCapAppPlugin();
  if (capApp?.addListener) {
    capApp.addListener("appUrlOpen", (ev) => {
      const planShareId = extractPlanShareIdFromUrl(ev?.url);
      if (planShareId) {
        state.pendingSharePlanId = planShareId;
        sessionStorage.setItem(PENDING_PLAN_KEY, planShareId);
        if (state.user && state.crews.length) {
          maybeOpenPendingSharedPlan();
        }
        return;
      }
      const code = extractJoinCodeFromUrl(ev?.url);
      if (code) {
        state.pendingInviteCode = code;
        sessionStorage.setItem(PENDING_INVITE_KEY, code);
        if (state.user) {
          state.onboardMode = "join";
          showOnboardingScreen();
        }
      }
    });
    capApp.addListener("appStateChange", (ev) => {
      if (!ev?.isActive || !state.crewState) return;
      const nextAuto = computeLocalActiveDay(state.crewState.challenge.startDate, new Date());
      if (state.lastAutoDay && nextAuto !== state.lastAutoDay) {
        state.lastAutoDay = nextAuto;
        state.selectedDay = nextAuto;
        renderHomeTab();
      }
      if (isNativeIos() && isHealthConnected()) {
        syncHealthForDay(state.selectedDay, { silent: true });
      }
    });
  }

  /* ---------- Initial Boot ---------- */

  const existingToken = await getIdToken();
  if (!existingToken) {
    showAuthScreen();
    return;
  }
  try {
    await hydrateAfterSignIn();
  } catch {
    showAuthScreen();
  }
}

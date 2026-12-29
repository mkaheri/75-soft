/* ============================================================
   75 Soft — Mobile-First Liquid Glass PWA Client
   ============================================================ */

const ACCENTS = [
  "#007AFF",
  "#FF3B30",
  "#34C759",
  "#FF9500",
  "#5856D6",
  "#AF52DE",
  "#00A3A3",
  "#FF2D55",
];

const WORKOUT_TAGS = ["Walk", "Run", "Lift", "Pilates", "Cycle", "Yoga", "Tennis"];

const CHEER_PRESETS = [
  "Crushing it today!",
  "Close that ring!",
  "Zero alcohol streak looks good.",
  "See you at Day 75!",
];

const STORAGE_ME_KEY = "75soft_me";
const STORAGE_THEME_KEY = "75soft_theme";
const STORAGE_AUTH_TOKEN_KEY = "75soft_auth_token";
const STORAGE_HEALTH_CONNECTED_KEY = "75soft_apple_health_connected";
const STORAGE_API_BASE_KEY = "75soft_api_base";
const STORAGE_AUTO_COLLAPSE_KEY = "75soft_auto_collapse";
const DEFAULT_NATIVE_API_BASE = "https://seventy-five-soft.cloud.run";

function isAutoCollapseEnabled() {
  return localStorage.getItem(STORAGE_AUTO_COLLAPSE_KEY) !== "0";
}

const STORAGE_HABIT_ORDER_PREFIX = "75soft_habit_order_";
const DEFAULT_HABIT_ORDER = ["workout", "noAlcohol", "read", "water", "mindful"];
const HABIT_ORDER_SET = new Set(DEFAULT_HABIT_ORDER);
const HABIT_META = {
  workout: { label: "45-Min Exercise", accent: "var(--accent-coral)" },
  noAlcohol: { label: "No Alcohol", accent: "var(--accent-emerald)" },
  read: { label: "Read 10 Pages", accent: "var(--accent-amber)" },
  water: { label: "Drink 3 L Water", accent: "var(--accent-azure)" },
  mindful: { label: "Mindful Eating", accent: "var(--accent-indigo)" },
};

const TIME_ZONES = [
  { id: "America/Chicago", label: "Central (CST / CDT)" },
  { id: "America/New_York", label: "Eastern (EST / EDT)" },
  { id: "America/Denver", label: "Mountain (MST / MDT)" },
  { id: "America/Los_Angeles", label: "Pacific (PST / PDT)" },
  { id: "UTC", label: "UTC" },
];

function shortTzLabel(tz) {
  const map = {
    "America/Chicago": "CST",
    "America/New_York": "EST",
    "America/Denver": "MST",
    "America/Los_Angeles": "PST",
    UTC: "UTC",
  };
  return map[tz] || tz;
}

function formatTime12h(hhmm) {
  const [hStr, mStr] = String(hhmm || "23:59").split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return "11:59 PM";
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

// Standardized 24x24 viewBox, uniform 1.85px rounded stroke optics
const ICONS = {
  check: `<svg class="icon-20" viewBox="0 0 24 24" fill="none"><path d="M5 12.6l4.6 4.6L19 7.8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  dumbbell: `<svg class="icon-22" viewBox="0 0 24 24" fill="none"><path d="M6.5 8.8v6.4M17.5 8.8v6.4M3.5 10.6v2.8M20.5 10.6v2.8M6.5 12h11" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/></svg>`,
  noAlcohol: `<svg class="icon-22" viewBox="0 0 24 24" fill="none"><path d="M7.5 4h9l-.8 5.2a3.7 3.7 0 01-3.7 3.2 3.7 3.7 0 01-3.7-3.2L7.5 4zM12 12.4V20M8.5 20h7" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 4.5l15 15" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/></svg>`,
  book: `<svg class="icon-22" viewBox="0 0 24 24" fill="none"><path d="M4.5 5.5A2.5 2.5 0 017 3h5v17H7a2.5 2.5 0 00-2.5 2.5V5.5zM19.5 5.5A2.5 2.5 0 0017 3h-5v17h5a2.5 2.5 0 012.5 2.5V5.5z" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/></svg>`,
  droplet: `<svg class="icon-22" viewBox="0 0 24 24" fill="none"><path d="M12 3.2s6.5 6.8 6.5 11.4a6.5 6.5 0 11-13 0C5.5 10 12 3.2 12 3.2z" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/></svg>`,
  leaf: `<svg class="icon-22" viewBox="0 0 24 24" fill="none"><path d="M19.5 4.5C12 4.5 5.5 8.5 5.5 16c0 1.4.3 2.5.8 3.5C14 19.5 19.5 14 19.5 4.5z" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/><path d="M6.2 18.8L13.5 11.5" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/></svg>`,
  lock: `<svg class="icon-16" viewBox="0 0 24 24" fill="none"><rect x="5" y="10.5" width="14" height="9.5" rx="2.5" stroke="currentColor" stroke-width="1.85"/><path d="M8 10.5V8a4 4 0 018 0v2.5" stroke="currentColor" stroke-width="1.85" stroke-linecap="round"/></svg>`,
  note: `<svg class="icon-20" viewBox="0 0 24 24" fill="none"><path d="M4.5 19.5l3.6-.8L18.7 8.1a2 2 0 000-2.8l-.2-.2a2 2 0 00-2.8 0L5.1 15.7l-.6 3.8z" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"/></svg>`,
  chevronLeft: `<svg class="icon-16" viewBox="0 0 24 24" fill="none"><path d="M14.5 6.5L9 12l5.5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  chevronRight: `<svg class="icon-16" viewBox="0 0 24 24" fill="none"><path d="M9.5 6.5L15 12l-5.5 5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  chevronDown: `<svg class="health-summary-chevron" viewBox="0 0 24 24" fill="none"><path d="M6 9.5l6 6 6-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  plus: `<svg class="icon-16" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
  eye: `<svg class="icon-16" viewBox="0 0 24 24" fill="none"><path d="M2.8 12S6.5 6 12 6s9.2 6 9.2 6-3.7 6-9.2 6-9.2-6-9.2-6z" stroke="currentColor" stroke-width="1.85"/><circle cx="12" cy="12" r="2.6" stroke="currentColor" stroke-width="1.85"/></svg>`,
  heartSolid: `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`,
  clock: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5l3 1.8"/></svg>`,
  route: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18h4a3.5 3.5 0 000-7h-1a3.5 3.5 0 010-7h4"/></svg>`,
  flame: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8c2.6 3.5 6 6.2 6 10.6a6 6 0 11-12 0c0-2.1 1-4.1 2.4-5.7.2 1.8 1.2 2.9 2.3 3.2-.5-2.7.2-5.7 1.3-8.1z"/></svg>`,
  heartLine: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h4l2.2-5.5 3.8 11 2.5-5.5H21"/></svg>`,
  activity: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17l4.5-6 3.8 4 4.2-6L20 13"/></svg>`,
};

const appState = {
  data: null,
  view: "today",
  meId: localStorage.getItem(STORAGE_ME_KEY) || null,
  selectedMemberId: null,
  calendarMemberId: null,
  selectedDay: null,
  allowEditOther: false,
  customWorkoutOpen: false,
  workoutDrawerOpen: {},
  workoutSessionIdx: {},
  healthSyncInFlight: false,
  lastHealthSig: {},
  confirmClearDay: false,
  confirmClearTimer: null,
  lastSheetTrigger: null,
  bodyScrollLocked: false,
  lockedScrollY: 0,
  onSheetBeforeClose: null,
  rawPhotoCache: {},
  saveTimer: null,
  toastTimer: null,
  expandedCards: {},
  crewSort: "today",
  justCompletedKey: null,
  justCompletedTimer: null,
  lastPopField: null,
  heroSlideDir: null,
  heroObserver: null,
  heroScrolledOut: false,
  reorderMode: false,
};

function syncUrlState() {
  const params = new URLSearchParams(window.location.search);
  params.set("tab", appState.view);
  if (appState.selectedDay) params.set("day", String(appState.selectedDay));
  const next = `${window.location.pathname}?${params.toString()}`;
  window.history.replaceState(null, "", next);
}

function readInitialUrlState() {
  const params = new URLSearchParams(window.location.search);
  const tab = params.get("tab");
  if (tab === "today" || tab === "calendar" || tab === "crew") {
    appState.view = tab;
  }
  const day = Number(params.get("day"));
  if (Number.isFinite(day) && day >= 1 && day <= 75) {
    appState.selectedDay = Math.trunc(day);
  }
}

function isNativeCapacitor() {
  return Boolean(window.Capacitor?.isNativePlatform?.());
}

function isNativeIos() {
  return isNativeCapacitor() && window.Capacitor?.getPlatform?.() === "ios";
}

function getAppleHealthPlugin() {
  return window.Capacitor?.Plugins?.AppleHealth || null;
}

function isHealthConnected() {
  return localStorage.getItem(STORAGE_HEALTH_CONNECTED_KEY) === "1";
}

function triggerHaptic(kind = "light") {
  try {
    const haptics = window.Capacitor?.Plugins?.Haptics;
    if (!haptics) {
      navigator.vibrate?.(kind === "success" ? [18, 40, 24] : 10);
      return;
    }
    if (kind === "success") {
      haptics.notification?.({ type: "SUCCESS" });
    } else if (kind === "medium") {
      haptics.impact?.({ style: "MEDIUM" });
    } else {
      haptics.impact?.({ style: "LIGHT" });
    }
  } catch {
    // Non-fatal on browsers or older native builds
  }
}

function getApiBase() {
  if (!isNativeCapacitor()) return "";
  const stored = (localStorage.getItem(STORAGE_API_BASE_KEY) || "").trim().replace(/\/+$/, "");
  return stored || DEFAULT_NATIVE_API_BASE;
}

function apiUrl(path) {
  if (/^https?:\/\//i.test(path)) return path;
  return `${getApiBase()}${path}`;
}

function getChallengeDayIso(startDateStr, day) {
  const [y, m, d] = String(startDateStr || "2026-12-28").split("-").map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 12) - 1, (d || 28) + (day - 1)));
  return dt.toISOString().slice(0, 10);
}

function getEntryWorkoutTypes(entry) {
  const raw = Array.isArray(entry?.workoutTypes) && entry.workoutTypes.length > 0
    ? entry.workoutTypes
    : typeof entry?.workoutNote === "string" && entry.workoutNote.trim()
    ? entry.workoutNote.split(/\s*\+\s*/)
    : [];
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    const tag = String(item || "").trim().slice(0, 40);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
  }
  return out;
}

function formatSelectedWorkouts(types) {
  if (!Array.isArray(types) || types.length === 0) return "";
  if (types.length === 1) return types[0];
  if (types.length === 2) return `${types[0]} + ${types[1]}`;
  return `${types[0]} + ${types[1]} +${types.length - 2}`;
}

function formatShortTime(iso, tz) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  try {
    return d.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: tz || "America/Chicago",
    });
  } catch {
    return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  }
}

function formatWorkoutTimeRange(startIso, endIso, tz) {
  const start = formatShortTime(startIso, tz);
  const end = formatShortTime(endIso, tz);
  if (!start) return "";
  if (!end || start === end) return start;
  const startPeriod = start.slice(-2);
  const endPeriod = end.slice(-2);
  if (startPeriod === endPeriod && (startPeriod === "AM" || startPeriod === "PM")) {
    return `${start.slice(0, -3)} – ${end}`;
  }
  return `${start} – ${end}`;
}

function formatPace(durationMin, miles) {
  const d = Number(durationMin);
  const m = Number(miles);
  if (!Number.isFinite(d) || !Number.isFinite(m) || d <= 0 || m <= 0) return "";
  const secPerMile = Math.round((d * 60) / m);
  const mins = Math.floor(secPerMile / 60);
  const secs = secPerMile % 60;
  return `${mins}:${String(secs).padStart(2, "0")} /mi`;
}

function workoutListSignature(workouts) {
  return JSON.stringify(
    (Array.isArray(workouts) ? workouts : []).map((w) => [
      w.id || "",
      Number(w.durationMinutes) || 0,
      w.distanceMiles ?? null,
      w.activeCalories ?? null,
      w.avgHeartRate ?? null,
      w.maxHeartRate ?? null,
    ])
  );
}

function isDayEmpty(entry) {
  return !(
    entry.workout ||
    getEntryWorkoutTypes(entry).length > 0 ||
    (Array.isArray(entry.workouts) && entry.workouts.length > 0) ||
    entry.noAlcohol ||
    Number(entry.pagesRead) > 0 ||
    entry.readDone ||
    Number(entry.waterLiters) > 0 ||
    entry.waterDone ||
    entry.mindfulEating ||
    entry.cheatMealUsed ||
    String(entry.note || "").trim()
  );
}

/* ============================================================
   Utilities
   ============================================================ */

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getWeekNumber(day) {
  return Math.floor((Math.max(1, Math.min(75, day)) - 1) / 7) + 1;
}

function getWeekDayRange(week) {
  return {
    start: (week - 1) * 7 + 1,
    end: Math.min(week * 7, 75),
  };
}

function getEntry(memberId, day) {
  const raw = appState.data?.entries?.[`${memberId}:${day}`];
  return {
    workout: false,
    workoutNote: "",
    workoutTypes: [],
    workouts: [],
    noAlcohol: false,
    pagesRead: 0,
    readDone: false,
    waterLiters: 0,
    waterDone: false,
    mindfulEating: false,
    cheatMealUsed: false,
    note: "",
    updatedAt: null,
    ...(raw || {}),
  };
}

function getWeeklyCheatCount(memberId, week) {
  const { start, end } = getWeekDayRange(week);
  let count = 0;
  for (let d = start; d <= end; d += 1) {
    if (getEntry(memberId, d).cheatMealUsed) count += 1;
  }
  return count;
}

function getDayTickersCount(entry, weekCheats, limit = 2) {
  let c = 0;
  if (entry.workout) c += 1;
  if (entry.noAlcohol) c += 1;
  if (entry.readDone || Number(entry.pagesRead) >= 10) c += 1;
  if (entry.waterDone || Number(entry.waterLiters) >= 3) c += 1;
  if (entry.mindfulEating && !(entry.cheatMealUsed && weekCheats > limit)) c += 1;
  return c;
}

function isDayComplete(entry, weekCheats, limit = 2) {
  const readOk = Boolean(entry.readDone || Number(entry.pagesRead) >= 10);
  const waterOk = Boolean(entry.waterDone || Number(entry.waterLiters) >= 3);
  const cheatOk = !(entry.cheatMealUsed && weekCheats > limit);
  return Boolean(entry.workout && entry.noAlcohol && readOk && waterOk && entry.mindfulEating && cheatOk);
}

function computeStatsForMember(memberId, upToDay) {
  const totalDays = appState.data.challenge.totalDays || 75;
  const limit = appState.data.challenge.weeklyCheatMealLimit ?? 2;
  const day = Math.max(1, Math.min(totalDays, upToDay));
  const week = getWeekNumber(day);
  const weekCheats = getWeeklyCheatCount(memberId, week);
  const todayEntry = getEntry(memberId, day);

  let perfectDays = 0;
  let totalPages = 0;
  let totalWater = 0;
  let longestStreak = 0;
  let run = 0;

  const cache = new Map();
  const cheatsFor = (d) => {
    const w = getWeekNumber(d);
    if (!cache.has(w)) cache.set(w, getWeeklyCheatCount(memberId, w));
    return cache.get(w);
  };

  for (let d = 1; d <= totalDays; d += 1) {
    const e = getEntry(memberId, d);
    if (isDayComplete(e, cheatsFor(d), limit)) {
      perfectDays += 1;
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else {
      run = 0;
    }
    totalPages += Number(e.pagesRead) || 0;
    totalWater += Number(e.waterLiters) || 0;
  }

  let currentStreak = 0;
  const todayComplete = isDayComplete(todayEntry, weekCheats, limit);
  let cursor = todayComplete ? day : day - 1;
  while (cursor >= 1) {
    if (isDayComplete(getEntry(memberId, cursor), cheatsFor(cursor), limit)) {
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
    weekCheatsLeft: Math.max(0, limit - weekCheats),
    cheatExceeded: weekCheats > limit,
    completedCount: getDayTickersCount(todayEntry, weekCheats, limit),
    isComplete: todayComplete,
    perfectDays,
    currentStreak,
    longestStreak,
    totalPages,
    totalWater: Math.round(totalWater * 10) / 10,
  };
}

function renderAvatarInner(member) {
  if (!member) return "?";
  if (member.avatarDataUrl) {
    return `<img class="avatar-img" src="${escapeHtml(member.avatarDataUrl)}" alt="${escapeHtml(member.name)}" />`;
  }
  return escapeHtml(member.initials || "?");
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith("image/")) {
      reject(new Error("Please pick an image file."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => resolve(String(reader.result || ""));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onerror = () => reject(new Error("Unsupported image format."));
    img.onload = () => resolve(img);
    img.src = src;
  });
}

let activeCropCleanup = null;

async function openPhotoCropModal(source, { accent = "#007AFF", onApply } = {}) {
  const backdrop = document.getElementById("photoCropBackdrop");
  const canvas = document.getElementById("cropCanvas");
  const stage = document.getElementById("cropStage");
  const ring = document.getElementById("cropRing");
  const slider = document.getElementById("cropZoomSlider");
  const zoomOutBtn = document.getElementById("cropZoomOut");
  const zoomInBtn = document.getElementById("cropZoomIn");
  const resetBtn = document.getElementById("cropResetBtn");
  const cancelBtn = document.getElementById("cropCancelBtn");
  const closeBtn = document.getElementById("cropCloseBtn");
  const applyBtn = document.getElementById("cropApplyBtn");
  if (!backdrop || !canvas || !stage || !slider) return;

  let rawDataUrl;
  try {
    rawDataUrl = typeof source === "string" ? source : await readFileAsDataUrl(source);
    if (!rawDataUrl) throw new Error("Could not read image.");
  } catch (err) {
    showToast(err.message);
    return;
  }

  let img;
  try {
    img = await loadImageElement(rawDataUrl);
  } catch (err) {
    showToast(err.message);
    return;
  }

  if (activeCropCleanup) activeCropCleanup();

  const STAGE_SIZE = 240;
  const EXPORT_SIZE = 200;
  const MAX_LEN = 135000;
  const ctx = canvas.getContext("2d");
  const baseScale = STAGE_SIZE / Math.min(img.width, img.height);
  let zoom = 1;
  let offsetX = 0;
  let offsetY = 0;

  if (ring) ring.style.borderColor = accent || "#ffffff";

  const clampOffsets = () => {
    const scale = baseScale * zoom;
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const maxX = Math.max(0, (drawW - STAGE_SIZE) / 2);
    const maxY = Math.max(0, (drawH - STAGE_SIZE) / 2);
    offsetX = Math.max(-maxX, Math.min(maxX, offsetX));
    offsetY = Math.max(-maxY, Math.min(maxY, offsetY));
  };

  const syncSlider = () => {
    slider.value = String(zoom);
    const pct = ((zoom - 1) / (3.5 - 1)) * 100;
    slider.style.setProperty("--pct", `${Math.max(0, Math.min(100, pct))}%`);
  };

  const draw = () => {
    clampOffsets();
    const scale = baseScale * zoom;
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const dx = (STAGE_SIZE - drawW) / 2 + offsetX;
    const dy = (STAGE_SIZE - drawH) / 2 + offsetY;
    ctx.clearRect(0, 0, STAGE_SIZE, STAGE_SIZE);
    ctx.drawImage(img, dx, dy, drawW, drawH);
    syncSlider();
  };

  const setZoom = (nextZoom) => {
    zoom = Math.max(1, Math.min(3.5, Number(nextZoom) || 1));
    draw();
  };

  const pointers = new Map();
  let lastSingle = null;
  let lastPinchDist = null;

  const getPinchDist = () => {
    const pts = Array.from(pointers.values());
    if (pts.length < 2) return null;
    const dx = pts[1].x - pts[0].x;
    const dy = pts[1].y - pts[0].y;
    return Math.hypot(dx, dy);
  };

  const onPointerDown = (e) => {
    stage.setPointerCapture?.(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      lastSingle = { x: e.clientX, y: e.clientY };
      lastPinchDist = null;
    } else if (pointers.size === 2) {
      lastSingle = null;
      lastPinchDist = getPinchDist();
    }
    stage.classList.add("is-dragging");
  };

  const onPointerMove = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1 && lastSingle) {
      offsetX += e.clientX - lastSingle.x;
      offsetY += e.clientY - lastSingle.y;
      lastSingle = { x: e.clientX, y: e.clientY };
      draw();
    } else if (pointers.size >= 2) {
      const dist = getPinchDist();
      if (lastPinchDist && dist && lastPinchDist > 0) {
        setZoom(zoom * (dist / lastPinchDist));
      }
      lastPinchDist = dist;
    }
  };

  const onPointerUp = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size === 1) {
      const remaining = Array.from(pointers.values())[0];
      lastSingle = { x: remaining.x, y: remaining.y };
      lastPinchDist = null;
    } else if (pointers.size === 0) {
      lastSingle = null;
      lastPinchDist = null;
      stage.classList.remove("is-dragging");
    }
  };

  const onWheel = (e) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    setZoom(zoom + delta);
  };

  const onSliderInput = () => setZoom(slider.value);
  const onZoomOut = () => setZoom(zoom - 0.25);
  const onZoomIn = () => setZoom(zoom + 0.25);
  const onReset = () => {
    zoom = 1;
    offsetX = 0;
    offsetY = 0;
    draw();
  };

  const close = () => {
    backdrop.classList.add("hidden");
    unlockBodyScrollIfNoModals();
    cleanup();
  };

  const onApplyClick = () => {
    const outCanvas = document.createElement("canvas");
    outCanvas.width = EXPORT_SIZE;
    outCanvas.height = EXPORT_SIZE;
    const outCtx = outCanvas.getContext("2d");
    const ratio = EXPORT_SIZE / STAGE_SIZE;
    const scale = baseScale * zoom * ratio;
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const dx = (EXPORT_SIZE - drawW) / 2 + offsetX * ratio;
    const dy = (EXPORT_SIZE - drawH) / 2 + offsetY * ratio;
    outCtx.clearRect(0, 0, EXPORT_SIZE, EXPORT_SIZE);
    outCtx.drawImage(img, dx, dy, drawW, drawH);

    let quality = 0.86;
    let dataUrl = outCanvas.toDataURL("image/webp", quality);
    if (!dataUrl.startsWith("data:image/webp")) {
      dataUrl = outCanvas.toDataURL("image/jpeg", quality);
      while (dataUrl.length > MAX_LEN && quality > 0.35) {
        quality -= 0.1;
        dataUrl = outCanvas.toDataURL("image/jpeg", quality);
      }
    } else {
      while (dataUrl.length > MAX_LEN && quality > 0.35) {
        quality -= 0.1;
        dataUrl = outCanvas.toDataURL("image/webp", quality);
      }
    }
    close();
    if (onApply) onApply(dataUrl, rawDataUrl);
  };

  const onBackdropClick = (e) => {
    if (e.target === backdrop) close();
  };

  const cleanup = () => {
    stage.removeEventListener("pointerdown", onPointerDown);
    stage.removeEventListener("pointermove", onPointerMove);
    stage.removeEventListener("pointerup", onPointerUp);
    stage.removeEventListener("pointercancel", onPointerUp);
    stage.removeEventListener("wheel", onWheel);
    slider.removeEventListener("input", onSliderInput);
    zoomOutBtn?.removeEventListener("click", onZoomOut);
    zoomInBtn?.removeEventListener("click", onZoomIn);
    resetBtn?.removeEventListener("click", onReset);
    cancelBtn?.removeEventListener("click", close);
    closeBtn?.removeEventListener("click", close);
    applyBtn?.removeEventListener("click", onApplyClick);
    backdrop.removeEventListener("click", onBackdropClick);
    if (activeCropCleanup === cleanup) activeCropCleanup = null;
  };

  activeCropCleanup = cleanup;
  stage.addEventListener("pointerdown", onPointerDown);
  stage.addEventListener("pointermove", onPointerMove);
  stage.addEventListener("pointerup", onPointerUp);
  stage.addEventListener("pointercancel", onPointerUp);
  stage.addEventListener("wheel", onWheel, { passive: false });
  slider.addEventListener("input", onSliderInput);
  zoomOutBtn?.addEventListener("click", onZoomOut);
  zoomInBtn?.addEventListener("click", onZoomIn);
  resetBtn?.addEventListener("click", onReset);
  cancelBtn?.addEventListener("click", close);
  closeBtn?.addEventListener("click", close);
  applyBtn?.addEventListener("click", onApplyClick);
  backdrop.addEventListener("click", onBackdropClick);

  lockBodyScroll();
  backdrop.classList.remove("hidden");
  draw();
}

function formatFullRange(startDateStr) {
  const startLabel = formatDayDate(startDateStr, 1);
  const endLabel = formatDayDate(startDateStr, 75);
  return `${startLabel} → ${endLabel}`;
}

function formatDayDate(startDateStr, day) {
  const [y, m, d] = String(startDateStr || "2026-12-28").split("-").map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 12) - 1, (d || 28) + (day - 1)));
  return dt.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatShortDate(startDateStr, day) {
  const [y, m, d] = String(startDateStr || "2026-12-28").split("-").map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 12) - 1, (d || 28) + (day - 1)));
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function relativeTime(iso) {
  if (!iso) return "";
  const diffMin = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  return `${Math.round(diffHr / 24)}d`;
}

function findMember(id) {
  return appState.data?.members?.find((m) => m.id === id) || null;
}

function showToast(msg, { celebrate = false } = {}) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.toggle("is-celebrate", Boolean(celebrate));
  el.classList.remove("hidden");
  clearTimeout(appState.toastTimer);
  appState.toastTimer = setTimeout(() => {
    el.classList.add("hidden");
    el.classList.remove("is-celebrate");
  }, celebrate ? 2800 : 2200);
}

function setSaveStatus(mode, text) {
  const badge = document.getElementById("saveBadge");
  const label = document.getElementById("saveBadgeText");
  const topBar = document.querySelector(".top-bar");
  clearTimeout(appState.saveTimer);
  badge.classList.remove("is-saving", "is-error", "is-visible");
  topBar?.classList.remove("is-saving-active");
  label.textContent = text;
  if (mode === "saving") {
    badge.classList.add("is-saving", "is-visible");
    topBar?.classList.add("is-saving-active");
  }
  if (mode === "error") {
    badge.classList.add("is-error", "is-visible");
    topBar?.classList.add("is-saving-active");
  }
  if (mode === "saved") {
    badge.classList.add("is-visible");
    topBar?.classList.add("is-saving-active");
    appState.saveTimer = setTimeout(() => {
      badge.classList.remove("is-visible");
      topBar?.classList.remove("is-saving-active");
    }, 1500);
  }
}

/* ============================================================
   API & Persistence
   ============================================================ */

async function api(url, options = {}) {
  const token = localStorage.getItem(STORAGE_AUTH_TOKEN_KEY);
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(apiUrl(url), {
    credentials: isNativeCapacitor() ? "omit" : "same-origin",
    ...options,
    headers,
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 401 && !url.startsWith("/api/auth/")) {
    localStorage.removeItem(STORAGE_AUTH_TOKEN_KEY);
    showPasscodeGate();
    throw new Error(body.error || "Passcode required");
  }
  if (!res.ok) {
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return body;
}

function showPasscodeGate() {
  const gate = document.getElementById("passcodeGate");
  const input = document.getElementById("passcodeInput");
  if (!gate) return;
  lockBodyScroll();
  gate.classList.remove("hidden");
  document.getElementById("passcodeError")?.classList.add("hidden");
  setTimeout(() => input?.focus(), 60);
}

function hidePasscodeGate() {
  document.getElementById("passcodeGate")?.classList.add("hidden");
  unlockBodyScrollIfNoModals();
}

function bindPasscodeGate() {
  const input = document.getElementById("passcodeInput");
  const btn = document.getElementById("passcodeSubmitBtn");
  const card = document.getElementById("passcodeCard");
  const errEl = document.getElementById("passcodeError");
  if (!input || !btn) return;

  const submit = async () => {
    const code = input.value.replace(/\D/g, "").slice(0, 4);
    input.value = code;
    if (code.length < 4) return;
    btn.disabled = true;
    errEl?.classList.add("hidden");
    try {
      const res = await api("/api/auth/verify", {
        method: "POST",
        body: JSON.stringify({ passcode: code }),
      });
      if (res?.token) {
        localStorage.setItem(STORAGE_AUTH_TOKEN_KEY, res.token);
      }
      hidePasscodeGate();
      await loadState();
    } catch {
      errEl?.classList.remove("hidden");
      card?.classList.remove("is-shake");
      void card?.offsetWidth;
      card?.classList.add("is-shake");
      input.value = "";
      input.focus();
    } finally {
      btn.disabled = false;
    }
  };

  input.addEventListener("input", () => {
    input.value = input.value.replace(/\D/g, "").slice(0, 4);
    errEl?.classList.add("hidden");
    if (input.value.length === 4) submit();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") submit();
  });
  btn.addEventListener("click", submit);
}

async function initApp() {
  try {
    const auth = await api("/api/auth/status");
    if (auth.required && !auth.authenticated) {
      showPasscodeGate();
      return;
    }
    await loadState();
  } catch (err) {
    showToast(`Load error: ${err.message}`);
  }
}

async function loadState() {
  const data = await api("/api/state");
  appState.data = data;

  const validMe = findMember(appState.meId);
  if (!validMe) {
    appState.meId = null;
    localStorage.removeItem(STORAGE_ME_KEY);
  }
  const fallbackId = validMe ? validMe.id : data.members[0]?.id;
  if (!findMember(appState.selectedMemberId)) appState.selectedMemberId = fallbackId;
  if (!findMember(appState.calendarMemberId)) appState.calendarMemberId = fallbackId;
  if (!appState.selectedDay) appState.selectedDay = data.challenge.activeDay;

  document.querySelectorAll(".view").forEach((el) => {
    el.classList.toggle("is-active", el.id === `view-${appState.view}`);
  });
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const active = btn.dataset.view === appState.view;
    btn.classList.toggle("is-active", active);
    if (active) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });

  renderAll();

  if (!appState.meId) {
    openIdentitySheet(true);
    return;
  }

  if (isNativeIos() && getAppleHealthPlugin() && isHealthConnected() && appState.selectedDay) {
    syncAppleHealthForDay(appState.selectedDay, { silent: true });
  }
}

async function connectAppleHealth() {
  const plugin = getAppleHealthPlugin();
  if (!isNativeIos() || !plugin) {
    showToast("Apple Health is only available in the iOS app.");
    return;
  }
  try {
    const avail = await plugin.isAvailable();
    if (!avail?.available) {
      showToast("Apple Health is unavailable on this device.");
      return;
    }
    await plugin.requestAuthorization();
    localStorage.setItem(STORAGE_HEALTH_CONNECTED_KEY, "1");
    triggerHaptic("success");
    showToast("Apple Health connected");
    await syncAppleHealthForDay(appState.selectedDay, { silent: false });
  } catch (err) {
    showToast(err?.message || "Could not connect Apple Health.");
  }
}

async function syncAppleHealthForDay(day, { silent = false } = {}) {
  const plugin = getAppleHealthPlugin();
  if (!isNativeIos() || !plugin || !appState.meId || !appState.data || appState.healthSyncInFlight) {
    return;
  }
  const targetDay = Math.max(1, Math.min(appState.data.challenge.totalDays || 75, Number(day) || appState.selectedDay));
  const memberId = appState.meId;
  const key = `${memberId}:${targetDay}`;
  const current = getEntry(memberId, targetDay);
  const dateStr = getChallengeDayIso(appState.data.challenge.startDate, targetDay);
  const timeZone = appState.data.challenge.timeZone || "America/Chicago";

  appState.healthSyncInFlight = true;
  if (!silent && appState.view === "today") renderTodayView();

  try {
    const res = await plugin.getWorkoutsForDate({ date: dateStr, timeZone });
    const rawWorkouts = Array.isArray(res?.workouts) ? res.workouts.slice(0, 12) : [];
    const sig = workoutListSignature(rawWorkouts);
    const existingSig = workoutListSignature(current.workouts);

    if (rawWorkouts.length === 0) {
      appState.lastHealthSig[key] = sig;
      if (!silent) {
        triggerHaptic("light");
        showToast(`No Apple Watch workouts for Day ${targetDay}`);
      }
      return;
    }
    if (silent && (appState.lastHealthSig[key] === sig || existingSig === sig)) {
      appState.lastHealthSig[key] = sig;
      return;
    }

    const existingTypes = getEntryWorkoutTypes(current);
    const seen = new Set(existingTypes.map((t) => t.toLowerCase()));
    const nextTypes = [...existingTypes];
    for (const w of rawWorkouts) {
      const chip = String(w.chip || "").trim().slice(0, 40);
      if (chip && !seen.has(chip.toLowerCase())) {
        seen.add(chip.toLowerCase());
        nextTypes.push(chip);
      }
    }

    const totalMin = rawWorkouts.reduce((sum, w) => sum + (Number(w.durationMinutes) || 0), 0);
    const nextWorkout = current.workout || totalMin >= 45;

    appState.lastHealthSig[key] = sig;
    if (rawWorkouts.length > 0 && !silent) {
      appState.workoutDrawerOpen[key] = true;
    }
    await patchEntry(memberId, targetDay, {
      workout: nextWorkout,
      workoutTypes: nextTypes,
      workoutNote: nextTypes.join(" + ").slice(0, 160),
      workouts: rawWorkouts,
    });
    if (!silent) {
      triggerHaptic(rawWorkouts.length > 0 ? "success" : "light");
      showToast(
        rawWorkouts.length > 0
          ? `Synced ${rawWorkouts.length} workout${rawWorkouts.length === 1 ? "" : "s"}`
          : `No Apple Watch workouts for Day ${targetDay}`
      );
    }
  } catch (err) {
    if (!silent) showToast(err?.message || "Apple Health sync failed.");
  } finally {
    appState.healthSyncInFlight = false;
    if (appState.view === "today") renderTodayView();
  }
}

async function patchEntry(memberId, day, patch) {
  // Optimistic local merge so rapid taps (+0.5 L, +1 pg) feel instantaneously native
  const key = `${memberId}:${day}`;
  const current = getEntry(memberId, day);
  const week = getWeekNumber(day);
  const limit = appState.data?.challenge?.weeklyCheatMealLimit ?? 2;
  const weekCheatsBefore = appState.data?.entries ? getWeeklyCheatCount(memberId, week) : 0;
  const beforeComplete = isDayComplete(current, weekCheatsBefore, limit);
  const beforeCount = getDayTickersCount(current, weekCheatsBefore, limit);

  const optimistic = { ...current, ...patch };
  if ("waterLiters" in patch && !("waterDone" in patch)) {
    optimistic.waterDone = Number(patch.waterLiters) >= 3;
  } else if ("waterDone" in patch && !("waterLiters" in patch)) {
    optimistic.waterLiters = patch.waterDone ? Math.max(Number(current.waterLiters) || 0, 3) : 0;
  }
  if ("pagesRead" in patch && !("readDone" in patch)) {
    optimistic.readDone = Number(patch.pagesRead) >= 10;
  } else if ("readDone" in patch && !("pagesRead" in patch)) {
    optimistic.pagesRead = patch.readDone ? Math.max(Number(current.pagesRead) || 0, 10) : 0;
  }
  if (appState.data?.entries) {
    appState.data.entries[key] = optimistic;
    const weekCheatsAfter = getWeeklyCheatCount(memberId, week);
    const afterComplete = isDayComplete(optimistic, weekCheatsAfter, limit);
    const afterCount = getDayTickersCount(optimistic, weekCheatsAfter, limit);
    if (!beforeComplete && afterComplete) {
      triggerHaptic("success");
      appState.justCompletedKey = key;
      clearTimeout(appState.justCompletedTimer);
      appState.justCompletedTimer = setTimeout(() => {
        if (appState.justCompletedKey === key) {
          appState.justCompletedKey = null;
          if (appState.view === "today") renderTodayView();
        }
      }, 1600);
      showToast(`Day ${day} complete — 5/5!`, { celebrate: true });
    } else if (afterCount > beforeCount) {
      triggerHaptic("medium");
    }
    renderAll();
  }

  setSaveStatus("saving", "Saving");
  try {
    const result = await api(`/api/entries/${encodeURIComponent(memberId)}/${day}`, {
      method: "PUT",
      body: JSON.stringify(patch),
    });
    appState.data = result.state;
    setSaveStatus("saved", "Saved");
    renderAll();
  } catch (err) {
    if (appState.data?.entries) {
      appState.data.entries[key] = current;
      renderAll();
    }
    setSaveStatus("error", "Error");
    showToast(err.message);
  }
}

/* ============================================================
   Theme & Tab Bar Helpers
   ============================================================ */

function applyTheme(theme) {
  const resolved = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.style.colorScheme = resolved;
  localStorage.setItem(STORAGE_THEME_KEY, resolved);
  const meta = document.getElementById("themeColorMeta");
  if (meta) meta.setAttribute("content", resolved === "dark" ? "#0b0e14" : "#eef2f7");
  const statusMeta = document.getElementById("statusBarStyleMeta");
  if (statusMeta) {
    statusMeta.setAttribute("content", resolved === "dark" ? "black-translucent" : "default");
  }
}

function positionTabThumb(dragOffsetPx = null) {
  const thumb = document.getElementById("tabThumb");
  const bar = document.querySelector(".tab-bar");
  const views = ["today", "calendar", "crew"];
  const idx = Math.max(0, views.indexOf(appState.view));
  if (!thumb) return;
  if (dragOffsetPx === null) {
    const slotW = bar ? (bar.getBoundingClientRect().width - 10) / 3 : 0;
    if (slotW > 0) {
      thumb.style.transform = `translate3d(${(idx * slotW).toFixed(2)}px, 0, 0)`;
    } else {
      thumb.style.transform = `translateX(${idx * 100}%)`;
    }
  } else {
    thumb.style.transform = `translate3d(${dragOffsetPx.toFixed(2)}px, 0, 0) scale(1.06, 1.09)`;
  }
}

function setView(nextView) {
  appState.view = nextView;
  appState.customWorkoutOpen = false;
  appState.confirmClearDay = false;
  clearTimeout(appState.confirmClearTimer);
  if (nextView !== "today") {
    appState.reorderMode = false;
    if (appState.heroObserver) {
      appState.heroObserver.disconnect();
      appState.heroObserver = null;
    }
    appState.heroScrolledOut = false;
  }
  document.querySelectorAll(".view").forEach((el) => {
    el.classList.toggle("is-active", el.id === `view-${nextView}`);
  });
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const active = btn.dataset.view === nextView;
    btn.classList.toggle("is-active", active);
    if (active) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });
  positionTabThumb();
  syncUrlState();
  renderAll();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ============================================================
   Habit Card Reorder (Durable Per-User Firestore + Local Cache)
   ============================================================ */

function sanitizeHabitOrderClient(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const seen = new Set();
  const ordered = [];
  for (const item of raw) {
    const key = String(item || "").trim();
    if (!HABIT_ORDER_SET.has(key) || seen.has(key)) continue;
    seen.add(key);
    ordered.push(key);
  }
  if (ordered.length === 0) return null;
  for (const fallbackKey of DEFAULT_HABIT_ORDER) {
    if (!seen.has(fallbackKey)) ordered.push(fallbackKey);
  }
  return ordered;
}

function getHabitOrderOwner() {
  return (
    findMember(appState.meId) ||
    findMember(appState.selectedMemberId) ||
    appState.data?.members?.[0] ||
    null
  );
}

function getEffectiveHabitOrder() {
  const owner = getHabitOrderOwner();
  if (!owner) return [...DEFAULT_HABIT_ORDER];
  const fromServer = sanitizeHabitOrderClient(owner.habitOrder);
  if (fromServer) {
    try {
      localStorage.setItem(STORAGE_HABIT_ORDER_PREFIX + owner.id, JSON.stringify(fromServer));
    } catch {
      // Ignore storage quota issues
    }
    return fromServer;
  }
  try {
    const cachedRaw = localStorage.getItem(STORAGE_HABIT_ORDER_PREFIX + owner.id);
    if (cachedRaw) {
      const parsed = sanitizeHabitOrderClient(JSON.parse(cachedRaw));
      if (parsed) return parsed;
    }
  } catch {
    // Ignore malformed local cache
  }
  return [...DEFAULT_HABIT_ORDER];
}

async function saveHabitOrder(nextIds) {
  const owner = getHabitOrderOwner();
  if (!owner) return;
  const prevOrder = Array.isArray(owner.habitOrder) ? [...owner.habitOrder] : null;
  const sanitized = nextIds === null ? null : sanitizeHabitOrderClient(nextIds);
  owner.habitOrder = sanitized ? [...sanitized] : null;
  try {
    if (sanitized) {
      localStorage.setItem(STORAGE_HABIT_ORDER_PREFIX + owner.id, JSON.stringify(sanitized));
    } else {
      localStorage.removeItem(STORAGE_HABIT_ORDER_PREFIX + owner.id);
    }
  } catch {
    // Ignore storage quota issues
  }

  setSaveStatus("saving", "Saving");
  try {
    const result = await api(`/api/members/${encodeURIComponent(owner.id)}`, {
      method: "PATCH",
      body: JSON.stringify({ habitOrder: sanitized }),
    });
    appState.data = result.state;
    setSaveStatus("saved", "Saved");
  } catch (err) {
    owner.habitOrder = prevOrder;
    try {
      if (prevOrder) {
        localStorage.setItem(STORAGE_HABIT_ORDER_PREFIX + owner.id, JSON.stringify(prevOrder));
      } else {
        localStorage.removeItem(STORAGE_HABIT_ORDER_PREFIX + owner.id);
      }
    } catch {
      // Ignore storage quota issues
    }
    setSaveStatus("error", "Error");
    showToast(err.message || "Could not save habit order");
    renderAll();
  }
}

function getHabitIconSvg(id) {
  if (id === "workout") return ICONS.dumbbell;
  if (id === "noAlcohol") return ICONS.noAlcohol;
  if (id === "read") return ICONS.book;
  if (id === "water") return ICONS.droplet;
  return ICONS.leaf;
}

function bindPointerDragReorder({ container, itemSelector, idAttr, gap = 10, onReorder }) {
  if (!container) return;
  const rows = Array.from(container.querySelectorAll(itemSelector));
  if (rows.length < 2) return;
  rows.forEach((el) => {
    el.addEventListener("pointerdown", (ev) => {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      ev.preventDefault();
      ev.stopPropagation();

      const pid = ev.pointerId;
      const startY = ev.clientY;
      const fresh = Array.from(container.querySelectorAll(itemSelector));
      const dragIdx = fresh.indexOf(el);
      if (dragIdx < 0) return;

      const stride = el.getBoundingClientRect().height + gap;
      let curIdx = dragIdx;
      el.classList.add("is-dragging");
      try {
        el.setPointerCapture(pid);
      } catch {
        // Non-fatal
      }

      const onMove = (mEv) => {
        if (mEv.pointerId !== pid) return;
        const dy = Math.max(
          -dragIdx * stride,
          Math.min((fresh.length - 1 - dragIdx) * stride, mEv.clientY - startY)
        );
        el.style.transform = `translate3d(0, ${dy.toFixed(1)}px, 0) scale(1.03)`;
        const nextIdx = Math.max(
          0,
          Math.min(fresh.length - 1, Math.round(dragIdx + dy / stride))
        );
        if (nextIdx !== curIdx) {
          curIdx = nextIdx;
          triggerHaptic("light");
        }
        fresh.forEach((other, i) => {
          if (i === dragIdx) return;
          let shift = 0;
          if (dragIdx < curIdx && i > dragIdx && i <= curIdx) shift = -stride;
          else if (dragIdx > curIdx && i >= curIdx && i < dragIdx) shift = stride;
          other.style.transform = shift ? `translate3d(0, ${shift.toFixed(1)}px, 0)` : "";
        });
      };

      const finish = (eEv) => {
        if (eEv && eEv.pointerId !== pid) return;
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerup", finish);
        el.removeEventListener("pointercancel", finish);
        try {
          el.releasePointerCapture(pid);
        } catch {
          // Non-fatal
        }
        el.classList.remove("is-dragging");
        fresh.forEach((n) => {
          n.style.transform = "";
        });
        if (curIdx !== dragIdx) {
          const ids = fresh.map((n) => n.dataset[idAttr]);
          const [moved] = ids.splice(dragIdx, 1);
          ids.splice(curIdx, 0, moved);
          onReorder(ids, moved, curIdx);
        }
      };

      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerup", finish);
      el.addEventListener("pointercancel", finish);
    });
  });
}

/* ============================================================
   Rendering — Header
   ============================================================ */

function updateStickyMiniRing() {
  const btn = document.getElementById("stickyMiniRing");
  const topBar = document.querySelector(".top-bar");
  if (!btn || !topBar) return;
  if (appState.view !== "today" || !appState.data || !appState.selectedDay) {
    btn.classList.remove("is-visible", "is-complete");
    topBar.classList.remove("has-mini-ring");
    return;
  }
  const member = findMember(appState.selectedMemberId) || appState.data.members[0];
  if (!member) {
    btn.classList.remove("is-visible", "is-complete");
    topBar.classList.remove("has-mini-ring");
    return;
  }
  const stats = computeStatsForMember(member.id, appState.selectedDay);
  const r = 8.5;
  const sw = 2.8;
  const circ = 2 * Math.PI * r;
  const ratio = Math.min(1, Math.max(0, stats.completedCount / 5));
  const offset = circ * (1 - ratio);
  const strokeColor = stats.isComplete ? "var(--accent-emerald)" : "var(--accent-azure)";
  btn.innerHTML = `
    <svg class="mini-ring-svg" viewBox="0 0 22 22" aria-hidden="true">
      <circle class="ring-track" cx="11" cy="11" r="${r}" style="stroke-width:${sw}" />
      <circle
        class="ring-progress"
        cx="11"
        cy="11"
        r="${r}"
        stroke="${strokeColor}"
        stroke-dasharray="${circ.toFixed(2)}"
        stroke-dashoffset="${offset.toFixed(2)}"
        style="stroke-width:${sw}"
      />
    </svg>
    <span>Day ${appState.selectedDay} · ${stats.completedCount}/5</span>
  `;
  btn.classList.toggle("is-complete", Boolean(stats.isComplete));
  const show = Boolean(appState.heroScrolledOut);
  btn.classList.toggle("is-visible", show);
  topBar.classList.toggle("has-mini-ring", show);
}

function renderHeader() {
  const ch = appState.data.challenge;
  document.title = `${ch.title} · Day ${appState.selectedDay}`;

  const me = findMember(appState.meId) || appState.data.members[0];
  if (me) {
    const avatar = document.getElementById("meAvatar");
    avatar.innerHTML = renderAvatarInner(me);
    avatar.style.background = me.accent;
    document.getElementById("meName").textContent = me.name;
  }
  positionTabThumb();
  updateStickyMiniRing();
}

/* ============================================================
   Rendering — TODAY VIEW
   ============================================================ */

function buildRingSvg(doneCount, totalCount = 5, radius = 39, size = 96, strokeWidth = 9.5) {
  const circ = 2 * Math.PI * radius;
  const ratio = Math.min(1, Math.max(0, doneCount / totalCount));
  const offset = circ * (1 - ratio);
  const strokeColor = doneCount >= totalCount ? "var(--accent-emerald)" : "var(--accent-azure)";
  const cx = size / 2;
  return `
    <svg class="ring-svg" viewBox="0 0 ${size} ${size}" aria-hidden="true">
      <circle class="ring-track" cx="${cx}" cy="${cx}" r="${radius}" style="stroke-width:${strokeWidth}" />
      <circle
        class="ring-progress"
        cx="${cx}"
        cy="${cx}"
        r="${radius}"
        stroke="${strokeColor}"
        stroke-dasharray="${circ.toFixed(2)}"
        stroke-dashoffset="${offset.toFixed(2)}"
        style="stroke-width:${strokeWidth}"
      />
    </svg>
  `;
}

function renderTodayView() {
  const container = document.getElementById("view-today");
  const member = findMember(appState.selectedMemberId) || appState.data.members[0];
  const me = findMember(appState.meId);
  const day = appState.selectedDay;
  const ch = appState.data.challenge;
  const limit = ch.weeklyCheatMealLimit ?? 2;
  const entry = getEntry(member.id, day);
  const stats = computeStatsForMember(member.id, day);

  const isPeekingOther = Boolean(me && member.id !== me.id);
  const isReadOnly = isPeekingOther && !appState.allowEditOther;
  const readDone = Boolean(entry.readDone || Number(entry.pagesRead) >= 10);
  const waterDone = Boolean(entry.waterDone || Number(entry.waterLiters) >= 3);
  const waterPct = Math.min(100, Math.round((Number(entry.waterLiters) / 3) * 100));
  const pagesPct = Math.min(100, Math.round((Number(entry.pagesRead) / 10) * 100));

  const cheatPipsHtml = Array.from({ length: Math.max(limit, stats.weekCheats) })
    .map((_, i) => {
      const cls = i >= limit ? "is-over" : i < stats.weekCheats ? "is-used" : "";
      return `<span class="cheat-pip ${cls}"></span>`;
    })
    .join("");

  const pulseChipsHtml = appState.data.members
    .map((m) => {
      const mStats = computeStatsForMember(m.id, day);
      const circ = 2 * Math.PI * 19;
      const offset = circ * (1 - mStats.completedCount / 5);
      const ringColor = mStats.isComplete ? "var(--accent-emerald)" : m.accent;
      return `
        <button
          type="button"
          class="pulse-chip ${m.id === member.id ? "is-selected" : ""}"
          data-select-member="${escapeHtml(m.id)}"
          aria-label="${escapeHtml(m.name)}: ${mStats.completedCount} of 5"
        >
          <span class="pulse-ring-avatar">
            <svg viewBox="0 0 44 44" aria-hidden="true">
              <circle cx="22" cy="22" r="19" fill="none" stroke="var(--border-hairline)" stroke-width="3" />
              <circle
                cx="22"
                cy="22"
                r="19"
                fill="none"
                stroke="${ringColor}"
                stroke-width="3"
                stroke-linecap="round"
                stroke-dasharray="${circ.toFixed(2)}"
                stroke-dashoffset="${offset.toFixed(2)}"
              />
            </svg>
            <span class="pulse-avatar-core" style="background:${escapeHtml(m.accent)}">${renderAvatarInner(m)}</span>
          </span>
          <span class="pulse-name">${escapeHtml(m.name)}</span>
        </button>
      `;
    })
    .join("");

  const mindfulDone = Boolean(entry.mindfulEating && !(entry.cheatMealUsed && stats.cheatExceeded));
  const workoutTypes = getEntryWorkoutTypes(entry);
  const customWorkoutTags = workoutTypes.filter(
    (t) => !WORKOUT_TAGS.some((std) => std.toLowerCase() === t.toLowerCase())
  );
  const selectedWorkoutSummary = formatSelectedWorkouts(workoutTypes);
  const syncedWorkouts = Array.isArray(entry.workouts) ? entry.workouts : [];
  const totalSyncedMin = Math.round(
    syncedWorkouts.reduce((sum, w) => sum + (Number(w.durationMinutes) || 0), 0)
  );
  const totalSyncedCal = Math.round(
    syncedWorkouts.reduce((sum, w) => sum + (Number(w.activeCalories) || 0), 0)
  );
  const totalSyncedMiles = syncedWorkouts.reduce(
    (sum, w) => sum + (Number(w.distanceMiles) || 0),
    0
  );
  const hrValues = syncedWorkouts
    .map((w) => Number(w.avgHeartRate))
    .filter((n) => Number.isFinite(n) && n > 0);
  const overallAvgHr = hrValues.length
    ? Math.round(hrValues.reduce((s, n) => s + n, 0) / hrValues.length)
    : null;

  let exerciseSubtitle = "";
  if (selectedWorkoutSummary && totalSyncedMin > 0 && totalSyncedMin < 45 && !entry.workout) {
    exerciseSubtitle = `${selectedWorkoutSummary} · ${totalSyncedMin} / 45 min logged`;
  } else if (selectedWorkoutSummary && totalSyncedMin > 0) {
    exerciseSubtitle = `${selectedWorkoutSummary} · ${totalSyncedMin} min`;
  } else if (selectedWorkoutSummary) {
    exerciseSubtitle = selectedWorkoutSummary;
  } else if (totalSyncedMin > 0 && totalSyncedMin < 45 && !entry.workout) {
    exerciseSubtitle = `${totalSyncedMin} / 45 min logged`;
  } else if (totalSyncedMin > 0) {
    exerciseSubtitle = `${totalSyncedMin} min`;
  } else if (entry.workout) {
    exerciseSubtitle = "Done";
  }

  const showCustomWorkoutRow = !isReadOnly && appState.customWorkoutOpen;
  const disabledAttr = isReadOnly ? "disabled" : "";
  const roClass = isReadOnly ? "is-readonly" : "";

  const drawerKey = `${member.id}:${day}`;
  const isHealthDrawerOpen = Boolean(appState.workoutDrawerOpen[drawerKey]);
  const activeSessionIdx = syncedWorkouts.length
    ? Math.min(syncedWorkouts.length - 1, Math.max(0, Number(appState.workoutSessionIdx[drawerKey]) || 0))
    : 0;
  const activeW = syncedWorkouts[activeSessionIdx] || null;
  const showNativeHealthControls = Boolean(
    isNativeIos() && getAppleHealthPlugin() && !isReadOnly && me && member.id === me.id
  );
  const healthConnected = isHealthConnected();

  let healthFooterHtml = "";
  if (syncedWorkouts.length > 0 && activeW) {
    const partialBarHtml =
      !entry.workout && totalSyncedMin > 0 && totalSyncedMin < 45
        ? `
          <div class="health-progress-wrap">
            <div class="health-progress-head tabular">
              <span>${totalSyncedMin} / 45 min logged</span>
              <span class="is-rem">${45 - totalSyncedMin} min left</span>
            </div>
            <div class="health-progress-track">
              <div class="health-progress-fill" style="width:${Math.min(100, Math.round((totalSyncedMin / 45) * 100))}%;"></div>
            </div>
          </div>
        `
        : "";

    const summaryTopText =
      syncedWorkouts.length === 1
        ? `${escapeHtml(activeW.title || activeW.activityType)}${formatShortTime(activeW.startTime, ch.timeZone) ? ` <span>· ${escapeHtml(formatShortTime(activeW.startTime, ch.timeZone))}</span>` : ""}`
        : `${syncedWorkouts.length} workouts <span>· ${totalSyncedMin} min</span>`;

    const summaryParts = [];
    if (syncedWorkouts.length === 1) {
      if (activeW.durationMinutes > 0) summaryParts.push(`${Math.round(activeW.durationMinutes)} min`);
      if (activeW.distanceMiles != null && activeW.distanceMiles > 0) {
        summaryParts.push(`${Number(activeW.distanceMiles).toFixed(2)} mi`);
      }
      if (activeW.activeCalories != null && activeW.activeCalories > 0) {
        summaryParts.push(`${Math.round(activeW.activeCalories)} kcal`);
      }
      if (activeW.avgHeartRate != null && activeW.avgHeartRate > 0) {
        summaryParts.push(`${Math.round(activeW.avgHeartRate)} bpm`);
      }
    } else {
      if (totalSyncedCal > 0) summaryParts.push(`${totalSyncedCal} kcal total`);
      if (totalSyncedMiles > 0) summaryParts.push(`${totalSyncedMiles.toFixed(2)} mi`);
      if (overallAvgHr) summaryParts.push(`${overallAvgHr} bpm avg`);
    }

    const activeDurationMin = Math.round(Number(activeW.durationMinutes) || 0);
    const hasDistance = activeW.distanceMiles != null && Number(activeW.distanceMiles) > 0;
    const activePace = hasDistance ? formatPace(activeW.durationMinutes, activeW.distanceMiles) : "";
    const activeTimeRange = formatWorkoutTimeRange(activeW.startTime, activeW.endTime, ch.timeZone);
    const sourceLabel = activeW.source === "manual" ? "Manual" : activeW.deviceName || "Apple Watch";

    const stripHtml =
      syncedWorkouts.length > 1
        ? `
          <div class="session-meta-row tabular">
            <span id="sessionCounter">Session ${activeSessionIdx + 1} of ${syncedWorkouts.length}</span>
          </div>
          <div>
            <div class="session-strip-wrap">
              <button type="button" class="session-nav-btn is-left is-hidden" data-session-step="-1" aria-label="Previous session">
                ${ICONS.chevronLeft}
              </button>
              <div class="session-strip" id="sessionStrip">
                ${syncedWorkouts
                  .map(
                    (w, idx) =>
                      `<button type="button" class="session-pill tabular ${idx === activeSessionIdx ? "is-active" : ""}" data-session-idx="${idx}">${escapeHtml(w.chip || w.title || "Workout")} · ${Math.round(Number(w.durationMinutes) || 0)}m</button>`
                  )
                  .join("")}
              </div>
              <button type="button" class="session-nav-btn is-right is-hidden" data-session-step="1" aria-label="Next session">
                ${ICONS.chevronRight}
              </button>
            </div>
            <div class="session-scroll-track" aria-hidden="true">
              <div class="session-scroll-thumb" id="sessionScrollThumb"></div>
            </div>
          </div>
        `
        : "";

    const dailyTotalHtml =
      syncedWorkouts.length > 1
        ? `<div class="workout-daily-total tabular">Daily total: <strong>${totalSyncedMin} min</strong>${totalSyncedCal > 0 ? ` · <strong>${totalSyncedCal} kcal</strong>` : ""}${totalSyncedMiles > 0 ? ` · <strong>${totalSyncedMiles.toFixed(2)} mi</strong>` : ""}</div>`
        : "";

    healthFooterHtml = `
      <div class="health-footer">
        ${partialBarHtml}
        <button
          type="button"
          class="health-summary-bar"
          data-toggle-health-drawer="1"
          aria-expanded="${isHealthDrawerOpen}"
        >
          <div class="health-summary-meta">
            <div class="health-summary-top tabular">${summaryTopText}</div>
            ${summaryParts.length ? `<div class="health-summary-sub tabular">${escapeHtml(summaryParts.join(" · "))}</div>` : ""}
          </div>
          <span class="health-summary-action">
            <span>${isHealthDrawerOpen ? "Hide" : "Details"}</span>
            <svg class="health-summary-chevron ${isHealthDrawerOpen ? "is-open" : ""}" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 9.5l6 6 6-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </span>
        </button>
        <div class="health-drawer ${isHealthDrawerOpen ? "is-open" : ""}" id="healthDrawer">
          <div class="health-drawer-inner">
            <div class="health-drawer-content">
              ${stripHtml}
              <div class="workout-activity-head">
                <div>
                  <div class="workout-activity-title">${escapeHtml(activeW.title || activeW.activityType)}</div>
                  ${activeTimeRange ? `<div class="workout-activity-time tabular">${escapeHtml(activeTimeRange)}</div>` : ""}
                </div>
                <span class="workout-source-pill">${escapeHtml(sourceLabel)}</span>
              </div>
              <div class="workout-stat-grid">
                <div class="workout-stat-tile">
                  <div class="workout-stat-label">${ICONS.clock}<span>Duration</span></div>
                  <div class="workout-stat-value tabular">${activeDurationMin} min</div>
                  <div class="workout-stat-sub">${escapeHtml(activeW.source === "manual" ? "Logged" : "Recorded")}</div>
                </div>
                ${
                  hasDistance
                    ? `
                  <div class="workout-stat-tile">
                    <div class="workout-stat-label">${ICONS.route}<span>Distance</span></div>
                    <div class="workout-stat-value tabular">${Number(activeW.distanceMiles).toFixed(2)} mi</div>
                    <div class="workout-stat-sub tabular">${escapeHtml(activePace || "GPS route")}</div>
                  </div>
                `
                    : `
                  <div class="workout-stat-tile">
                    <div class="workout-stat-label">${ICONS.activity}<span>Activity</span></div>
                    <div class="workout-stat-value">${escapeHtml(activeW.activityType || activeW.chip || "Workout")}</div>
                    <div class="workout-stat-sub">${escapeHtml(activeW.chip || "Session")}</div>
                  </div>
                `
                }
                <div class="workout-stat-tile">
                  <div class="workout-stat-label">${ICONS.flame}<span>Calories</span></div>
                  <div class="workout-stat-value tabular">${activeW.activeCalories != null ? `${Math.round(activeW.activeCalories)} kcal` : "—"}</div>
                  <div class="workout-stat-sub">Active energy</div>
                </div>
                <div class="workout-stat-tile">
                  <div class="workout-stat-label">${ICONS.heartLine}<span>Heart Rate</span></div>
                  <div class="workout-stat-value tabular">${activeW.avgHeartRate != null ? `${Math.round(activeW.avgHeartRate)} bpm` : "—"}</div>
                  <div class="workout-stat-sub tabular">${activeW.maxHeartRate != null ? `Max ${Math.round(activeW.maxHeartRate)} bpm` : "Avg HR"}</div>
                </div>
              </div>
              ${dailyTotalHtml}
              <div class="workout-drawer-foot">
                <span class="workout-sync-note">Synced via Apple Health</span>
                ${
                  showNativeHealthControls
                    ? `<button type="button" class="mini-sync-btn" data-sync-health="1" ${appState.healthSyncInFlight ? "disabled" : ""}>${appState.healthSyncInFlight ? "Syncing..." : "Sync now"}</button>`
                    : ""
                }
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  } else if (showNativeHealthControls) {
    healthFooterHtml = `
      <div class="health-footer">
        <div class="health-connect-row">
          <div class="health-connect-left">
            <span class="health-badge">${ICONS.heartSolid}</span>
            <div class="health-connect-copy">
              <div class="health-connect-title">${healthConnected ? "Apple Health connected" : "Connect Apple Health"}</div>
              <div class="health-connect-sub">${healthConnected ? "No watch workouts yet today" : "Auto-sync workouts"}</div>
            </div>
          </div>
          ${
            healthConnected
              ? `<button type="button" class="mini-sync-btn" data-sync-health="1" ${appState.healthSyncInFlight ? "disabled" : ""}>${appState.healthSyncInFlight ? "Syncing..." : "Sync now"}</button>`
              : `<button type="button" class="health-connect-btn" id="connectAppleHealthBtn">Connect</button>`
          }
        </div>
      </div>
    `;
  }

  container.innerHTML = `
    ${
      isPeekingOther
        ? `
      <div class="peek-banner">
        <div class="peek-text">
          ${isReadOnly ? ICONS.lock : ICONS.eye}
          <span>${isReadOnly ? "Viewing" : "Editing"} <strong>${escapeHtml(member.name)}</strong></span>
        </div>
        <div class="peek-actions">
          <button type="button" class="chip-btn" id="toggleEditOtherBtn" style="height:32px;font-size:12px;">
            ${isReadOnly ? "Edit" : "Lock"}
          </button>
          <button type="button" class="soft-btn" id="returnToMeBtn" style="height:32px;font-size:12px;">
            Back to ${escapeHtml(me.name)}
          </button>
        </div>
      </div>
    `
        : ""
    }

    <div class="hero-card glass-card ${stats.isComplete ? "is-complete" : ""} ${appState.heroSlideDir === "left" ? "slide-from-right" : appState.heroSlideDir === "right" ? "slide-from-left" : ""}">
      <div class="hero-top-row">
        <button type="button" class="step-circle" id="prevDayBtn" aria-label="Previous day" ${day <= 1 ? "disabled" : ""}>
          ${ICONS.chevronLeft}
        </button>
        <button type="button" class="step-circle" id="nextDayBtn" aria-label="Next day" ${day >= ch.totalDays ? "disabled" : ""}>
          ${ICONS.chevronRight}
        </button>
        ${
          day !== ch.activeDay
            ? `<button type="button" class="soft-btn" id="jumpTodayBtn" style="height:30px;font-size:12px;">Today</button>`
            : `<span class="week-kicker tabular">Week ${stats.week}</span>`
        }
        ${
          !isReadOnly
            ? `<button
                type="button"
                class="clear-day-btn ${appState.confirmClearDay ? "is-confirm" : ""}"
                id="clearDayBtn"
                ${isDayEmpty(entry) ? "disabled" : ""}
              >${appState.confirmClearDay ? "Confirm clear?" : "Clear day"}</button>`
            : ""
        }
      </div>

      <div class="hero-body">
        <div class="hero-left">
          <h1 class="hero-day tabular">Day ${day}</h1>
          <div class="hero-date">${escapeHtml(formatDayDate(ch.startDate, day))}</div>
          <div class="hero-meta-line tabular">
            <span class="${stats.currentStreak > 0 ? "is-streak" : ""}">${stats.currentStreak}d streak</span>
            <span>·</span>
            <span class="${stats.cheatExceeded ? "is-warn" : ""}">${stats.weekCheats}/${limit} cheats${stats.cheatExceeded ? " (over)" : ""}</span>
          </div>
        </div>

        <div class="hero-ring ${appState.justCompletedKey === `${member.id}:${day}` ? "is-just-completed" : ""}">
          ${buildRingSvg(stats.completedCount, 5, 39, 96, 9.5)}
          ${
            appState.justCompletedKey === `${member.id}:${day}`
              ? `<div class="celebrate-sparkles" aria-hidden="true">${[0, 45, 90, 135, 180, 225, 270, 315]
                  .map((ang) => `<span class="celebrate-spark" style="--ang:${ang}deg"></span>`)
                  .join("")}</div>`
              : ""
          }
          <div class="ring-center">
            <span class="ring-score tabular">${stats.completedCount}<span class="ring-denom">/5</span></span>
            <span class="ring-label">${stats.isComplete ? "Done" : "Today"}</span>
          </div>
        </div>
      </div>
    </div>

    <div class="pulse-strip" aria-label="Crew daily pulse">
      ${pulseChipsHtml}
    </div>

    ${(() => {
      appState.heroSlideDir = null;
      const autoCol = isAutoCollapseEnabled();
      const workoutCanCol = autoCol && Boolean(entry.workout);
      const workoutCol = workoutCanCol && !appState.expandedCards[`${member.id}:${day}:workout`];
      const readCanCol = autoCol && readDone;
      const readCol = readCanCol && !appState.expandedCards[`${member.id}:${day}:read`];
      const waterCanCol = autoCol && waterDone;
      const waterCol = waterCanCol && !appState.expandedCards[`${member.id}:${day}:water`];
      const mindfulCanCol = autoCol && mindfulDone;
      const mindfulCol = mindfulCanCol && !appState.expandedCards[`${member.id}:${day}:mindful`];
      const popCls = (f) => (appState.lastPopField === f ? "is-pop" : "");
      const chevSvg = `<svg class="ticker-chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 9.5l6 6 6-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      const readSummary = `${Number(entry.pagesRead) || 0} / 10 pg${member.currentBook ? ` · ${member.currentBook}` : ""}`;
      const waterSummary = `${Number(entry.waterLiters || 0).toFixed(1)} / 3.0 L`;
      const mindfulSummary = entry.cheatMealUsed
        ? `Cheat meal · ${stats.weekCheats}/${limit} this week`
        : `On track · ${stats.weekCheats}/${limit} cheats`;

      const activeOrder = getEffectiveHabitOrder();
      const isReorder = Boolean(appState.reorderMode && !isReadOnly);
      const grabSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg>`;
      const rulesBarHtml = !isReadOnly
        ? `
          <div class="rules-bar">
            <span class="rules-bar-label">${isReorder ? "Drag to reorder" : "Daily Rules"}</span>
            <div class="rules-bar-actions">
              ${
                isReorder
                  ? `
                    <button type="button" class="reorder-pill-btn glass-control" id="resetReorderBtn">Reset</button>
                    <button type="button" class="reorder-pill-btn glass-control is-primary" id="doneReorderBtn">Done</button>
                  `
                  : `
                    <button type="button" class="reorder-pill-btn glass-control" id="enterReorderBtn">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
                      <span>Reorder</span>
                    </button>
                  `
              }
            </div>
          </div>
        `
        : "";

      const cardMap = {
        workout: `<!-- 1. 45-Min Exercise -->
      <article class="ticker-card glass-card ${roClass} ${workoutCol ? "is-collapsed" : ""}" style="--tile-accent: var(--accent-coral);" data-habit-card="workout">
        <div class="ticker-top ${workoutCanCol ? "is-collapsible" : ""}" ${workoutCanCol ? `data-collapse-card="workout" aria-expanded="${!workoutCol}"` : ""}>
          <div class="ticker-heading">
            <div class="ticker-icon">${ICONS.dumbbell}</div>
            <div>
              <h2 class="ticker-title">45-Min Exercise</h2>
              ${exerciseSubtitle ? `<p class="ticker-desc tabular">${escapeHtml(exerciseSubtitle)}</p>` : ""}
            </div>
          </div>
          <div class="ticker-top-right">
            ${workoutCanCol ? chevSvg : ""}
            <button
              type="button"
              class="check-toggle ${entry.workout ? "is-checked" : ""} ${popCls("workout")}"
              data-toggle="workout"
              aria-label="Toggle 45-minute exercise"
              aria-pressed="${entry.workout}"
              ${disabledAttr}
            >${ICONS.check}</button>
          </div>
        </div>
        <div class="ticker-collapse">
          <div class="ticker-collapse-inner">
            <div class="chip-row">
              ${WORKOUT_TAGS.map((tag) => {
                const active = workoutTypes.some((t) => t.toLowerCase() === tag.toLowerCase());
                return `<button type="button" class="chip-btn ${active ? "is-active" : ""}" data-workout-tag="${tag}" aria-pressed="${active}" ${disabledAttr}>${tag}</button>`;
              }).join("")}
              ${customWorkoutTags
                .map(
                  (tag) =>
                    `<button type="button" class="chip-btn is-active" data-remove-custom-workout="${escapeHtml(tag)}" aria-label="Remove ${escapeHtml(tag)}" ${disabledAttr}>${escapeHtml(tag)}${!isReadOnly ? `<span class="chip-custom-remove" aria-hidden="true">×</span>` : ""}</button>`
                )
                .join("")}
              <button type="button" class="chip-btn ${appState.customWorkoutOpen ? "is-active" : ""}" id="otherWorkoutBtn" ${disabledAttr}>Other</button>
            </div>
            ${
              showCustomWorkoutRow
                ? `
              <div class="custom-workout-row">
                <span class="book-row-label">Other</span>
                <input
                  type="text"
                  class="book-input"
                  id="customWorkoutInput"
                  maxlength="40"
                  placeholder="e.g. Swimming, Basketball, HIIT..."
                  value=""
                  aria-label="Custom workout name"
                />
                <button type="button" class="soft-btn custom-workout-save" id="saveCustomWorkoutBtn">Add</button>
              </div>
            `
                : ""
            }
            ${healthFooterHtml}
          </div>
        </div>
      </article>`,
        noAlcohol: `<!-- 2. No Alcohol -->
      <article class="ticker-card glass-card ${roClass}" style="--tile-accent: var(--accent-emerald);" data-habit-card="noAlcohol">
        <div class="ticker-top">
          <div class="ticker-heading">
            <div class="ticker-icon">${ICONS.noAlcohol}</div>
            <div>
              <h2 class="ticker-title">No Alcohol</h2>
              ${entry.noAlcohol ? `<p class="ticker-desc">Done</p>` : ""}
            </div>
          </div>
          <button
            type="button"
            class="check-toggle ${entry.noAlcohol ? "is-checked" : ""} ${popCls("noAlcohol")}"
            data-toggle="noAlcohol"
            aria-label="Toggle no alcohol"
            aria-pressed="${entry.noAlcohol}"
            ${disabledAttr}
          >${ICONS.check}</button>
        </div>
      </article>`,
        read: `<!-- 3. Read 10 Pages -->
      <article class="ticker-card glass-card ${roClass} ${readCol ? "is-collapsed" : ""}" style="--tile-accent: var(--accent-amber);" data-habit-card="read">
        <div class="ticker-top ${readCanCol ? "is-collapsible" : ""}" ${readCanCol ? `data-collapse-card="read" aria-expanded="${!readCol}"` : ""}>
          <div class="ticker-heading">
            <div class="ticker-icon">${ICONS.book}</div>
            <div>
              <h2 class="ticker-title">Read 10 Pages</h2>
              ${readDone ? `<p class="ticker-desc tabular">${escapeHtml(readSummary)}</p>` : ""}
            </div>
          </div>
          <div class="ticker-top-right">
            ${readCanCol ? chevSvg : ""}
            <button
              type="button"
              class="check-toggle ${readDone ? "is-checked" : ""} ${popCls("readDone")}"
              data-toggle="readDone"
              aria-label="Toggle 10 pages read"
              aria-pressed="${readDone}"
              ${disabledAttr}
            >${ICONS.check}</button>
          </div>
        </div>
        <div class="ticker-collapse">
          <div class="ticker-collapse-inner">
            <div class="meter-row">
              <div class="big-readout tabular" id="pagesReadout">${Number(entry.pagesRead) || 0}<span>/ 10 pg</span></div>
              <div class="ctrl-group">
                <button type="button" class="ctrl-btn" data-pages-delta="-1" aria-label="Minus 1 page" ${disabledAttr}>−1</button>
                <button type="button" class="ctrl-btn" data-pages-delta="1" aria-label="Plus 1 page" ${disabledAttr}>+1</button>
                <button type="button" class="ctrl-btn is-accent" data-pages-delta="5" aria-label="Plus 5 pages" ${disabledAttr}>+5</button>
              </div>
            </div>
            <div class="slider-wrap">
              <input
                type="range"
                id="pagesSlider"
                class="glass-slider"
                min="0"
                max="10"
                step="1"
                value="${Math.min(10, Number(entry.pagesRead) || 0)}"
                style="--pct:${pagesPct}%"
                aria-label="Pages read slider"
                ${disabledAttr}
              />
            </div>
            <div class="book-row">
              <span class="book-row-label">Reading</span>
              <input
                type="text"
                class="book-input"
                id="currentBookInput"
                maxlength="80"
                placeholder="${isReadOnly ? (member.currentBook ? "" : "None") : "Book title"}"
                value="${escapeHtml(member.currentBook || "")}"
                aria-label="Currently reading book"
                ${isReadOnly ? "readonly" : ""}
              />
            </div>
          </div>
        </div>
      </article>`,
        water: `<!-- 4. Drink 3 L Water -->
      <article class="ticker-card glass-card ${roClass} ${waterCol ? "is-collapsed" : ""}" style="--tile-accent: var(--accent-azure);" data-habit-card="water">
        <div class="water-liquid" id="waterLiquid" style="height:${waterPct}%;" aria-hidden="true"></div>
        <div class="ticker-top ${waterCanCol ? "is-collapsible" : ""}" ${waterCanCol ? `data-collapse-card="water" aria-expanded="${!waterCol}"` : ""}>
          <div class="ticker-heading">
            <div class="ticker-icon">${ICONS.droplet}</div>
            <div>
              <h2 class="ticker-title">Drink 3 L Water</h2>
              ${waterDone ? `<p class="ticker-desc tabular">${escapeHtml(waterSummary)}</p>` : ""}
            </div>
          </div>
          <div class="ticker-top-right">
            ${waterCanCol ? chevSvg : ""}
            <button
              type="button"
              class="check-toggle ${waterDone ? "is-checked" : ""} ${popCls("waterDone")}"
              data-toggle="waterDone"
              aria-label="Toggle 3 liters of water"
              aria-pressed="${waterDone}"
              ${disabledAttr}
            >${ICONS.check}</button>
          </div>
        </div>
        <div class="ticker-collapse">
          <div class="ticker-collapse-inner">
            <div class="meter-row">
              <div class="big-readout tabular" id="waterReadout">${Number(entry.waterLiters || 0).toFixed(1)}<span>/ 3.0 L</span></div>
              <div class="ctrl-group">
                <button type="button" class="ctrl-btn" data-water-delta="-0.5" aria-label="Minus 0.5 liters" ${disabledAttr}>−0.5</button>
                <button type="button" class="ctrl-btn is-accent" data-water-delta="0.5" aria-label="Plus 0.5 liters" ${disabledAttr}>+0.5 L</button>
                <button type="button" class="ctrl-btn" data-water-set="3" ${disabledAttr}>3 L</button>
              </div>
            </div>
            <div class="slider-wrap">
              <input
                type="range"
                id="waterSlider"
                class="glass-slider"
                min="0"
                max="3"
                step="0.25"
                value="${Math.min(3, Number(entry.waterLiters) || 0)}"
                style="--pct:${waterPct}%"
                aria-label="Water liters slider"
                ${disabledAttr}
              />
            </div>
          </div>
        </div>
      </article>`,
        mindful: `<!-- 5. Mindful Eating -->
      <article class="ticker-card glass-card ${roClass} ${mindfulCol ? "is-collapsed" : ""}" style="--tile-accent: var(--accent-indigo);" data-habit-card="mindful">
        <div class="ticker-top ${mindfulCanCol ? "is-collapsible" : ""}" ${mindfulCanCol ? `data-collapse-card="mindful" aria-expanded="${!mindfulCol}"` : ""}>
          <div class="ticker-heading">
            <div class="ticker-icon">${ICONS.leaf}</div>
            <div>
              <h2 class="ticker-title">Mindful Eating</h2>
              ${mindfulDone ? `<p class="ticker-desc tabular">${escapeHtml(mindfulSummary)}</p>` : ""}
            </div>
          </div>
          <div class="ticker-top-right">
            ${mindfulCanCol ? chevSvg : ""}
            <button
              type="button"
              class="check-toggle ${entry.mindfulEating ? "is-checked" : ""} ${popCls("mindfulEating")}"
              data-toggle="mindfulEating"
              aria-label="Toggle mindful eating"
              aria-pressed="${entry.mindfulEating}"
              ${disabledAttr}
            >${ICONS.check}</button>
          </div>
        </div>
        <div class="ticker-collapse">
          <div class="ticker-collapse-inner">
            <div class="cheat-box">
              <div class="cheat-info">
                <div class="cheat-title-line tabular">Cheat meal</div>
                <span class="cheat-sub tabular">
                  <span class="cheat-pips">${cheatPipsHtml}</span> ${stats.weekCheats}/${limit} this week
                </span>
              </div>
              <button
                type="button"
                class="ios-switch ${entry.cheatMealUsed ? (stats.cheatExceeded ? "is-on is-over" : "is-on") : ""}"
                id="cheatSwitch"
                role="switch"
                aria-label="Used a cheat meal today"
                aria-checked="${entry.cheatMealUsed}"
                ${disabledAttr}
              >
                <span class="switch-track" aria-hidden="true"></span>
              </button>
            </div>

            ${
              stats.cheatExceeded && entry.cheatMealUsed
                ? `<div class="cheat-warning">${stats.weekCheats}/${limit} cheat meals in Week ${stats.week} — pauses today's mindful check.</div>`
                : ""
            }
          </div>
        </div>
      </article>`,
      };

      const stackInner = isReorder
        ? activeOrder
            .map((hid) => {
              const meta = HABIT_META[hid];
              return `
                <div class="ticker-card glass-card is-reorder-row" style="--tile-accent: ${meta.accent};" data-reorder-id="${hid}">
                  <div class="reorder-row-left">
                    <div class="ticker-icon" style="width:34px;height:34px;border-radius:11px;">${getHabitIconSvg(hid)}</div>
                    <span class="reorder-row-title">${escapeHtml(meta.label)}</span>
                  </div>
                  <div class="reorder-grab-handle" aria-hidden="true">${grabSvg}</div>
                </div>
              `;
            })
            .join("")
        : activeOrder.map((hid) => cardMap[hid] || "").join("");

      return `
    ${rulesBarHtml}
    <div class="ticker-stack" id="habitReorderStack">${stackInner}</div>`;
    })()}

    ${
      appState.reorderMode && !isReadOnly
        ? ""
        : `<div class="note-card glass-card">
      ${ICONS.note}
      <input
        type="text"
        class="note-input"
        id="dailyNoteInput"
        maxlength="280"
        placeholder="${isReadOnly ? `No note from ${escapeHtml(member.name)} yet` : `Add a note for Day ${day}...`}"
        value="${escapeHtml(entry.note || "")}"
        ${isReadOnly ? "readonly" : ""}
      />
    </div>`
    }
  `;

  // Bindings
  container.querySelector("#returnToMeBtn")?.addEventListener("click", () => {
    appState.selectedMemberId = appState.meId;
    appState.allowEditOther = false;
    appState.customWorkoutOpen = false;
    appState.reorderMode = false;
    renderAll();
  });

  container.querySelector("#toggleEditOtherBtn")?.addEventListener("click", () => {
    appState.allowEditOther = !appState.allowEditOther;
    appState.customWorkoutOpen = false;
    renderTodayView();
    showToast(appState.allowEditOther ? `Editing ${member.name}'s log` : `Locked ${member.name}'s log`);
  });

  const maybeSilentSyncForDay = () => {
    if (isNativeIos() && getAppleHealthPlugin() && isHealthConnected() && appState.meId && appState.selectedMemberId === appState.meId) {
      syncAppleHealthForDay(appState.selectedDay, { silent: true });
    }
  };

  const navigateDay = (delta) => {
    const nextDay = Math.max(1, Math.min(ch.totalDays, appState.selectedDay + delta));
    if (nextDay === appState.selectedDay) return;
    appState.heroSlideDir = delta > 0 ? "left" : "right";
    appState.selectedDay = nextDay;
    appState.customWorkoutOpen = false;
    appState.confirmClearDay = false;
    clearTimeout(appState.confirmClearTimer);
    triggerHaptic("light");
    syncUrlState();
    renderAll();
    maybeSilentSyncForDay();
  };

  container.querySelector("#prevDayBtn")?.addEventListener("click", () => navigateDay(-1));
  container.querySelector("#nextDayBtn")?.addEventListener("click", () => navigateDay(1));

  // Horizontal swipe on Hero card to change day
  const heroCardEl = container.querySelector(".hero-card");
  if (heroCardEl) {
    if (appState.heroObserver) {
      appState.heroObserver.disconnect();
      appState.heroObserver = null;
    }
    if ("IntersectionObserver" in window) {
      appState.heroObserver = new IntersectionObserver(
        (entries) => {
          const entryObs = entries[0];
          appState.heroScrolledOut = !entryObs.isIntersecting;
          updateStickyMiniRing();
        },
        { threshold: 0, rootMargin: "-64px 0px 0px 0px" }
      );
      appState.heroObserver.observe(heroCardEl);
    }

    let swipeStartX = 0;
    let swipeStartY = 0;
    let swipeLocked = false;
    let swipeRejected = false;
    let swipeDx = 0;

    heroCardEl.addEventListener(
      "touchstart",
      (ev) => {
        if (ev.touches.length !== 1 || ev.target.closest("button, input, a")) {
          swipeRejected = true;
          return;
        }
        swipeStartX = ev.touches[0].clientX;
        swipeStartY = ev.touches[0].clientY;
        swipeLocked = false;
        swipeRejected = false;
        swipeDx = 0;
      },
      { passive: true }
    );
    heroCardEl.addEventListener(
      "touchmove",
      (ev) => {
        if (swipeRejected || ev.touches.length !== 1) return;
        const dx = ev.touches[0].clientX - swipeStartX;
        const dy = ev.touches[0].clientY - swipeStartY;
        if (!swipeLocked) {
          if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            swipeLocked = true;
            heroCardEl.classList.add("is-swiping");
          } else if (Math.abs(dy) > 14) {
            swipeRejected = true;
            return;
          } else {
            return;
          }
        }
        swipeDx = dx;
        const clamped = Math.max(-72, Math.min(72, dx * 0.55));
        heroCardEl.style.transform = `translateX(${clamped}px)`;
      },
      { passive: true }
    );
    const finishSwipe = () => {
      if (!swipeLocked) return;
      heroCardEl.classList.remove("is-swiping");
      heroCardEl.style.transform = "";
      const threshold = 52;
      if (swipeDx < -threshold && appState.selectedDay < ch.totalDays) {
        navigateDay(1);
      } else if (swipeDx > threshold && appState.selectedDay > 1) {
        navigateDay(-1);
      }
      swipeLocked = false;
      swipeDx = 0;
    };
    heroCardEl.addEventListener("touchend", finishSwipe, { passive: true });
    heroCardEl.addEventListener("touchcancel", finishSwipe, { passive: true });
  }

  container.querySelector("#jumpTodayBtn")?.addEventListener("click", () => {
    appState.selectedDay = ch.activeDay;
    appState.customWorkoutOpen = false;
    appState.confirmClearDay = false;
    clearTimeout(appState.confirmClearTimer);
    syncUrlState();
    renderAll();
    maybeSilentSyncForDay();
  });

  container.querySelector("#clearDayBtn")?.addEventListener("click", async () => {
    if (isDayEmpty(entry)) return;
    if (!appState.confirmClearDay) {
      appState.confirmClearDay = true;
      renderTodayView();
      clearTimeout(appState.confirmClearTimer);
      appState.confirmClearTimer = setTimeout(() => {
        appState.confirmClearDay = false;
        if (appState.view === "today") renderTodayView();
      }, 4000);
      return;
    }
    appState.confirmClearDay = false;
    appState.customWorkoutOpen = false;
    clearTimeout(appState.confirmClearTimer);
    ["workout", "read", "water", "mindful"].forEach((hid) => {
      delete appState.expandedCards[`${member.id}:${day}:${hid}`];
    });
    await patchEntry(member.id, day, {
      workout: false,
      workoutNote: "",
      workoutTypes: [],
      workouts: [],
      noAlcohol: false,
      pagesRead: 0,
      readDone: false,
      waterLiters: 0,
      waterDone: false,
      mindfulEating: false,
      cheatMealUsed: false,
      note: "",
    });
    showToast(`Day ${day} cleared`);
  });

  container.querySelectorAll("[data-select-member]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextId = btn.dataset.selectMember;
      appState.selectedMemberId = nextId;
      appState.allowEditOther = false;
      appState.customWorkoutOpen = false;
      appState.reorderMode = false;
      renderAll();
    });
  });

  // Reorder Mode controls (active only when viewing own editable log)
  container.querySelector("#enterReorderBtn")?.addEventListener("click", () => {
    appState.reorderMode = true;
    triggerHaptic("medium");
    showToast("Drag any habit row to reorder");
    renderTodayView();
  });
  container.querySelector("#doneReorderBtn")?.addEventListener("click", () => {
    appState.reorderMode = false;
    triggerHaptic("success");
    showToast("Habit order saved");
    renderTodayView();
  });
  container.querySelector("#resetReorderBtn")?.addEventListener("click", () => {
    triggerHaptic("light");
    saveHabitOrder(null);
    renderTodayView();
  });

  if (appState.reorderMode && !isReadOnly) {
    bindPointerDragReorder({
      container: container.querySelector("#habitReorderStack"),
      itemSelector: "[data-reorder-id]",
      idAttr: "reorderId",
      gap: 10,
      onReorder: (nextIds) => {
        triggerHaptic("medium");
        saveHabitOrder(nextIds);
        renderTodayView();
      },
    });
  }

  // Long-press (~380ms) on any habit card header enters Reorder Mode
  let swallowLongPressClick = false;
  if (!appState.reorderMode && !isReadOnly) {
    container.querySelectorAll("[data-habit-card] .ticker-top").forEach((hdr) => {
      let pressTimer = null;
      let startX = 0;
      let startY = 0;
      const cardEl = hdr.closest("[data-habit-card]");
      const cancelPress = () => {
        clearTimeout(pressTimer);
        pressTimer = null;
        cardEl?.classList.remove("is-hold-active");
      };
      hdr.addEventListener("pointerdown", (ev) => {
        if (ev.target.closest("button, input, .check-toggle")) return;
        startX = ev.clientX;
        startY = ev.clientY;
        cardEl?.classList.add("is-hold-active");
        pressTimer = setTimeout(() => {
          pressTimer = null;
          swallowLongPressClick = true;
          cardEl?.classList.remove("is-hold-active");
          appState.reorderMode = true;
          triggerHaptic("medium");
          showToast("Reorder Mode active — drag to move");
          renderTodayView();
        }, 380);
      });
      hdr.addEventListener("pointermove", (ev) => {
        if (!pressTimer) return;
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) cancelPress();
      });
      hdr.addEventListener("pointerup", cancelPress);
      hdr.addEventListener("pointercancel", cancelPress);
    });
  }

  // Expand/collapse completed habit cards (active even in read-only peek mode)
  container.querySelectorAll("[data-collapse-card]").forEach((headerEl) => {
    headerEl.addEventListener("click", (ev) => {
      if (swallowLongPressClick) {
        swallowLongPressClick = false;
        return;
      }
      if (ev.target.closest(".check-toggle")) return;
      const habitId = headerEl.dataset.collapseCard;
      const cardKey = `${member.id}:${day}:${habitId}`;
      const cardEl = headerEl.closest(".ticker-card");
      const currentlyExpanded = Boolean(appState.expandedCards[cardKey]);
      appState.expandedCards[cardKey] = !currentlyExpanded;
      const nowCollapsed = currentlyExpanded;
      cardEl?.classList.toggle("is-collapsed", nowCollapsed);
      headerEl.setAttribute("aria-expanded", String(!nowCollapsed));
      triggerHaptic("light");
    });
  });

  // Apple Health drawer & horizontal session strip controls (active even in read-only peek mode)
  const sessionStrip = container.querySelector("#sessionStrip");
  const sessionThumb = container.querySelector("#sessionScrollThumb");
  const leftNavBtn = container.querySelector('[data-session-step="-1"]');
  const rightNavBtn = container.querySelector('[data-session-step="1"]');

  const updateStripAffordances = (strip) => {
    if (!strip) return;
    const maxScroll = Math.max(0, strip.scrollWidth - strip.clientWidth);
    const hasLeft = strip.scrollLeft > 4;
    const hasRight = maxScroll - strip.scrollLeft > 4;
    strip.classList.remove("has-fade-left", "has-fade-right", "has-fade-both");
    if (hasLeft && hasRight) strip.classList.add("has-fade-both");
    else if (hasLeft) strip.classList.add("has-fade-left");
    else if (hasRight) strip.classList.add("has-fade-right");
    leftNavBtn?.classList.toggle("is-hidden", !hasLeft);
    rightNavBtn?.classList.toggle("is-hidden", !hasRight);
    if (sessionThumb) {
      if (maxScroll <= 2) {
        sessionThumb.style.width = "100%";
        sessionThumb.style.left = "0%";
      } else {
        const widthPct = Math.max(22, Math.round((strip.clientWidth / strip.scrollWidth) * 100));
        const leftPct = (strip.scrollLeft / maxScroll) * (100 - widthPct);
        sessionThumb.style.width = `${widthPct}%`;
        sessionThumb.style.left = `${leftPct}%`;
      }
    }
  };

  if (sessionStrip) {
    sessionStrip.addEventListener("scroll", () => updateStripAffordances(sessionStrip), { passive: true });
    requestAnimationFrame(() => updateStripAffordances(sessionStrip));
  }

  container.querySelectorAll("[data-session-step]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!sessionStrip) return;
      const dir = Number(btn.dataset.sessionStep) || 1;
      sessionStrip.scrollBy({ left: dir * 160, behavior: "smooth" });
      setTimeout(() => updateStripAffordances(sessionStrip), 220);
    });
  });

  container.querySelectorAll("[data-session-idx]").forEach((pill) => {
    pill.addEventListener("click", () => {
      const nextIdx = Number(pill.dataset.sessionIdx);
      if (!Number.isFinite(nextIdx)) return;
      const prevLeft = sessionStrip ? sessionStrip.scrollLeft : 0;
      appState.workoutSessionIdx[drawerKey] = nextIdx;
      appState.expandedCards[`${member.id}:${day}:workout`] = true;
      triggerHaptic("light");
      renderTodayView();
      const nextStrip = container.querySelector("#sessionStrip");
      if (nextStrip) {
        nextStrip.scrollLeft = prevLeft;
        const activePill = nextStrip.querySelector(`[data-session-idx="${nextIdx}"]`);
        activePill?.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: "smooth" });
        requestAnimationFrame(() => {
          const thumb = container.querySelector("#sessionScrollThumb");
          const lBtn = container.querySelector('[data-session-step="-1"]');
          const rBtn = container.querySelector('[data-session-step="1"]');
          const maxScroll = Math.max(0, nextStrip.scrollWidth - nextStrip.clientWidth);
          const hasLeft = nextStrip.scrollLeft > 4;
          const hasRight = maxScroll - nextStrip.scrollLeft > 4;
          nextStrip.classList.remove("has-fade-left", "has-fade-right", "has-fade-both");
          if (hasLeft && hasRight) nextStrip.classList.add("has-fade-both");
          else if (hasLeft) nextStrip.classList.add("has-fade-left");
          else if (hasRight) nextStrip.classList.add("has-fade-right");
          lBtn?.classList.toggle("is-hidden", !hasLeft);
          rBtn?.classList.toggle("is-hidden", !hasRight);
          if (thumb) {
            const widthPct = maxScroll <= 2 ? 100 : Math.max(22, Math.round((nextStrip.clientWidth / nextStrip.scrollWidth) * 100));
            const leftPct = maxScroll <= 2 ? 0 : (nextStrip.scrollLeft / maxScroll) * (100 - widthPct);
            thumb.style.width = `${widthPct}%`;
            thumb.style.left = `${leftPct}%`;
          }
        });
      }
    });
  });

  container.querySelector("[data-toggle-health-drawer]")?.addEventListener("click", (e) => {
    const nextOpen = !Boolean(appState.workoutDrawerOpen[drawerKey]);
    appState.workoutDrawerOpen[drawerKey] = nextOpen;
    if (nextOpen) {
      appState.expandedCards[`${member.id}:${day}:workout`] = true;
    }
    triggerHaptic("light");
    const btn = e.currentTarget;
    btn.setAttribute("aria-expanded", String(nextOpen));
    const actionLabel = btn.querySelector(".health-summary-action span");
    if (actionLabel) actionLabel.textContent = nextOpen ? "Hide" : "Details";
    btn.querySelector(".health-summary-chevron")?.classList.toggle("is-open", nextOpen);
    container.querySelector("#healthDrawer")?.classList.toggle("is-open", nextOpen);
    if (nextOpen && sessionStrip) {
      requestAnimationFrame(() => updateStripAffordances(sessionStrip));
      setTimeout(() => updateStripAffordances(sessionStrip), 300);
    }
  });

  if (isReadOnly) return;

  container.querySelector("#connectAppleHealthBtn")?.addEventListener("click", () => {
    connectAppleHealth();
  });

  container.querySelectorAll("[data-sync-health]").forEach((btn) => {
    btn.addEventListener("click", () => {
      syncAppleHealthForDay(day, { silent: false });
    });
  });

  container.querySelectorAll("[data-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const field = btn.dataset.toggle;
      const cur = field === "readDone" ? readDone : field === "waterDone" ? waterDone : Boolean(entry[field]);
      const habitMap = { workout: "workout", readDone: "read", waterDone: "water", mindfulEating: "mindful" };
      if (habitMap[field] && !cur) {
        delete appState.expandedCards[`${member.id}:${day}:${habitMap[field]}`];
      }
      if (!cur) {
        appState.lastPopField = field;
        setTimeout(() => {
          if (appState.lastPopField === field) appState.lastPopField = null;
        }, 320);
      }
      triggerHaptic("light");
      patchEntry(member.id, day, { [field]: !cur });
    });
  });

  container.querySelectorAll("[data-workout-tag]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const tag = btn.dataset.workoutTag;
      const exists = workoutTypes.some((t) => t.toLowerCase() === tag.toLowerCase());
      const nextTypes = exists
        ? workoutTypes.filter((t) => t.toLowerCase() !== tag.toLowerCase())
        : [...workoutTypes, tag];
      appState.customWorkoutOpen = false;
      appState.expandedCards[`${member.id}:${day}:workout`] = true;
      triggerHaptic("light");
      patchEntry(member.id, day, {
        workout: nextTypes.length > 0 ? true : entry.workout,
        workoutTypes: nextTypes,
        workoutNote: nextTypes.join(" + ").slice(0, 160),
      });
    });
  });

  container.querySelectorAll("[data-remove-custom-workout]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.removeCustomWorkout;
      const nextTypes = workoutTypes.filter((t) => t.toLowerCase() !== target.toLowerCase());
      appState.expandedCards[`${member.id}:${day}:workout`] = true;
      triggerHaptic("light");
      patchEntry(member.id, day, {
        workout: nextTypes.length > 0 ? true : entry.workout,
        workoutTypes: nextTypes,
        workoutNote: nextTypes.join(" + ").slice(0, 160),
      });
    });
  });

  container.querySelector("#otherWorkoutBtn")?.addEventListener("click", () => {
    appState.customWorkoutOpen = !appState.customWorkoutOpen;
    if (appState.customWorkoutOpen) {
      appState.expandedCards[`${member.id}:${day}:workout`] = true;
    }
    renderTodayView();
    if (appState.customWorkoutOpen) {
      setTimeout(() => container.querySelector("#customWorkoutInput")?.focus(), 20);
    }
  });

  const customWorkoutInput = container.querySelector("#customWorkoutInput");
  const saveCustomWorkoutBtn = container.querySelector("#saveCustomWorkoutBtn");
  if (customWorkoutInput) {
    let committingCustom = false;
    const commitCustomWorkout = () => {
      if (committingCustom) return;
      committingCustom = true;
      const val = customWorkoutInput.value.trim().slice(0, 40);
      appState.customWorkoutOpen = false;
      if (val) {
        const exists = workoutTypes.some((t) => t.toLowerCase() === val.toLowerCase());
        const nextTypes = exists ? workoutTypes : [...workoutTypes, val];
        appState.expandedCards[`${member.id}:${day}:workout`] = true;
        triggerHaptic("light");
        patchEntry(member.id, day, {
          workout: true,
          workoutTypes: nextTypes,
          workoutNote: nextTypes.join(" + ").slice(0, 160),
        });
      } else {
        renderTodayView();
      }
    };
    saveCustomWorkoutBtn?.addEventListener("mousedown", (e) => {
      e.preventDefault();
    });
    saveCustomWorkoutBtn?.addEventListener("click", commitCustomWorkout);
    customWorkoutInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commitCustomWorkout();
      }
    });
    customWorkoutInput.addEventListener("blur", commitCustomWorkout);
  }

  container.querySelectorAll("[data-pages-delta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const delta = Number(btn.dataset.pagesDelta);
      const nextPages = Math.max(0, Math.min(500, (Number(entry.pagesRead) || 0) + delta));
      patchEntry(member.id, day, { pagesRead: nextPages });
    });
  });

  container.querySelectorAll("[data-water-delta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const delta = Number(btn.dataset.waterDelta);
      const nextLiters = Math.max(0, Math.min(6, Math.round(((Number(entry.waterLiters) || 0) + delta) * 10) / 10));
      patchEntry(member.id, day, { waterLiters: nextLiters });
    });
  });

  container.querySelectorAll("[data-water-set]").forEach((btn) => {
    btn.addEventListener("click", () => {
      patchEntry(member.id, day, { waterLiters: Number(btn.dataset.waterSet) });
    });
  });

  // Live interactive sliders (Pages & Water)
  const pagesSlider = container.querySelector("#pagesSlider");
  if (pagesSlider) {
    pagesSlider.addEventListener("input", () => {
      const val = Number(pagesSlider.value);
      pagesSlider.style.setProperty("--pct", `${Math.min(100, Math.round((val / 10) * 100))}%`);
      const readout = container.querySelector("#pagesReadout");
      if (readout) readout.innerHTML = `${val}<span>/ 10 pg</span>`;
    });
    pagesSlider.addEventListener("change", () => {
      patchEntry(member.id, day, { pagesRead: Number(pagesSlider.value) });
    });
  }

  const waterSlider = container.querySelector("#waterSlider");
  if (waterSlider) {
    waterSlider.addEventListener("input", () => {
      const val = Math.round(Number(waterSlider.value) * 10) / 10;
      const pct = Math.min(100, Math.round((val / 3) * 100));
      waterSlider.style.setProperty("--pct", `${pct}%`);
      const readout = container.querySelector("#waterReadout");
      if (readout) readout.innerHTML = `${val.toFixed(1)}<span>/ 3.0 L</span>`;
      const liquid = container.querySelector("#waterLiquid");
      if (liquid) liquid.style.height = `${pct}%`;
    });
    waterSlider.addEventListener("change", () => {
      patchEntry(member.id, day, { waterLiters: Math.round(Number(waterSlider.value) * 10) / 10 });
    });
  }

  const bookInput = container.querySelector("#currentBookInput");
  if (bookInput) {
    const commitBook = async () => {
      const val = bookInput.value.trim();
      if (val === (member.currentBook || "")) return;
      setSaveStatus("saving", "Saving");
      try {
        const res = await api(`/api/members/${encodeURIComponent(member.id)}`, {
          method: "PATCH",
          body: JSON.stringify({ currentBook: val }),
        });
        appState.data = res.state;
        setSaveStatus("saved", "Saved");
        renderAll();
      } catch (err) {
        setSaveStatus("error", "Error");
        showToast(err.message);
      }
    };
    bookInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") bookInput.blur();
    });
    bookInput.addEventListener("blur", commitBook);
  }

  // Single clear mental model: turning Cheat Meal ON auto-marks Mindful Eating
  // if within the weekly 2/week allowance (and flags over-budget otherwise).
  container.querySelector("#cheatSwitch")?.addEventListener("click", () => {
    const turningOn = !entry.cheatMealUsed;
    const patch = { cheatMealUsed: turningOn };
    if (turningOn && stats.weekCheats < limit) {
      patch.mindfulEating = true;
    }
    patchEntry(member.id, day, patch);
  });

  const noteInput = container.querySelector("#dailyNoteInput");
  if (noteInput) {
    const commitNote = () => {
      const val = noteInput.value.trim();
      if (val !== (entry.note || "")) {
        patchEntry(member.id, day, { note: val });
      }
    };
    noteInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") noteInput.blur();
    });
    noteInput.addEventListener("blur", commitNote);
  }
}

/* ============================================================
   Rendering — 75 DAYS VIEW (Stacked Per-Week Mobile Cards)
   ============================================================ */

function renderCalendarView() {
  const container = document.getElementById("view-calendar");
  const member = findMember(appState.calendarMemberId) || appState.data.members[0];
  const ch = appState.data.challenge;
  const limit = ch.weeklyCheatMealLimit ?? 2;
  const stats = computeStatsForMember(member.id, ch.activeDay);

  const memberPills = appState.data.members
    .map(
      (m) => `
      <button type="button" class="member-pill ${m.id === member.id ? "is-active" : ""}" data-cal-member="${escapeHtml(m.id)}">
        <span class="avatar-xs" style="background:${escapeHtml(m.accent)}">${renderAvatarInner(m)}</span>
        <span>${escapeHtml(m.name)}</span>
      </button>
    `
    )
    .join("");

  const weekCards = [];
  for (let w = 1; w <= 11; w += 1) {
    const { start, end } = getWeekDayRange(w);
    const weekCheats = getWeeklyCheatCount(member.id, w);
    const pips = Array.from({ length: Math.max(limit, weekCheats) })
      .map((_, i) => `<span class="cheat-pip ${i >= limit ? "is-over" : i < weekCheats ? "is-used" : ""}"></span>`)
      .join("");

    const tiles = [];
    for (let d = start; d <= end; d += 1) {
      const e = getEntry(member.id, d);
      const count = getDayTickersCount(e, weekCheats, limit);
      const complete = isDayComplete(e, weekCheats, limit);
      const overCheat = Boolean(e.cheatMealUsed && weekCheats > limit);
      const stateClass = complete
        ? "is-complete"
        : overCheat
        ? "is-over"
        : count > 0
        ? "is-partial"
        : "";
      const activeClass = d === appState.selectedDay ? "is-active" : "";
      const dots = Array.from({ length: 5 })
        .map((_, idx) => `<span class="tile-dot ${idx < count ? "is-on" : ""}"></span>`)
        .join("");

      tiles.push(`
        <button type="button" class="day-tile tabular ${stateClass} ${activeClass}" data-open-day="${d}" aria-label="Day ${d}: ${count} of 5 complete">
          ${e.cheatMealUsed ? `<span class="tile-cheat-mark"></span>` : ""}
          <span>${d}</span>
          <span class="tile-dots">${dots}</span>
        </button>
      `);
    }

    weekCards.push(`
      <article class="week-card glass-card">
        <div class="week-head">
          <div>
            <span class="week-title">Week ${w}</span>
            <span class="week-range">${escapeHtml(formatShortDate(ch.startDate, start))} – ${escapeHtml(formatShortDate(ch.startDate, end))}</span>
          </div>
          <div class="week-cheat-badge tabular">
            <span class="cheat-pips">${pips}</span>
            <span>${weekCheats}/${limit}</span>
          </div>
        </div>
        <div class="day-grid-7">${tiles.join("")}</div>
      </article>
    `);
  }

  const overallPct = Math.round((stats.perfectDays / 75) * 100);
  const daysLeft = Math.max(0, 75 - stats.perfectDays);

  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">75 Days</h1>
    </div>

    <div class="member-scroller">${memberPills}</div>

    <div class="overall-card glass-card">
      <div class="overall-head">
        <span class="overall-label">Overall Progress</span>
        <span class="overall-pct tabular">${stats.perfectDays} / 75 · ${overallPct}%</span>
      </div>
      <div class="overall-track" role="progressbar" aria-valuenow="${stats.perfectDays}" aria-valuemin="0" aria-valuemax="75">
        <div class="overall-fill" style="width:${overallPct}%"></div>
        <span class="overall-tick" style="left:33.33%"></span>
        <span class="overall-tick" style="left:66.66%"></span>
      </div>
      <div class="overall-foot tabular">
        <span>${daysLeft} ${daysLeft === 1 ? "day" : "days"} remaining</span>
        <span>Ends ${escapeHtml(formatShortDate(ch.startDate, 75))}</span>
      </div>
    </div>

    <div class="stat-strip glass-card">
      <div class="stat-cell">
        <span class="stat-cell-label">Streak</span>
        <span class="stat-cell-val tabular">${stats.currentStreak}<span>d</span></span>
      </div>
      <div class="stat-cell">
        <span class="stat-cell-label">Water</span>
        <span class="stat-cell-val tabular">${stats.totalWater}<span>L</span></span>
      </div>
      <div class="stat-cell">
        <span class="stat-cell-label">Pages</span>
        <span class="stat-cell-val tabular">${stats.totalPages}</span>
      </div>
    </div>

    <div class="legend-bar">
      <span class="legend-item"><span class="legend-swatch complete"></span>5/5 Done</span>
      <span class="legend-item"><span class="legend-swatch partial"></span>In progress</span>
      <span class="legend-item"><span class="legend-swatch empty"></span>Open</span>
      <span class="legend-item"><span class="cheat-pip is-used"></span>Cheat meal</span>
    </div>

    <div class="week-stack">${weekCards.join("")}</div>
  `;

  container.querySelectorAll("[data-cal-member]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.calendarMemberId = btn.dataset.calMember;
      renderCalendarView();
    });
  });

  container.querySelectorAll("[data-open-day]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.selectedMemberId = member.id;
      appState.selectedDay = Number(btn.dataset.openDay);
      appState.allowEditOther = false;
      setView("today");
    });
  });
}

/* ============================================================
   Rendering — CREW VIEW (Single-Column Mobile Stack)
   ============================================================ */

function renderCrewView() {
  const container = document.getElementById("view-crew");
  const day = appState.selectedDay;
  const ch = appState.data.challenge;
  const limit = ch.weeklyCheatMealLimit ?? 2;
  const me = findMember(appState.meId);
  const sortMode = appState.crewSort || "today";

  const ranked = appState.data.members
    .map((m) => {
      const e = getEntry(m.id, day);
      const stats = computeStatsForMember(m.id, day);
      return { member: m, entry: e, stats };
    })
    .sort((a, b) => {
      if (sortMode === "streak") {
        return (
          b.stats.currentStreak - a.stats.currentStreak ||
          b.stats.completedCount - a.stats.completedCount ||
          a.member.name.localeCompare(b.member.name)
        );
      }
      if (sortMode === "days") {
        return (
          b.stats.perfectDays - a.stats.perfectDays ||
          b.stats.currentStreak - a.stats.currentStreak ||
          a.member.name.localeCompare(b.member.name)
        );
      }
      return (
        b.stats.completedCount - a.stats.completedCount ||
        b.stats.currentStreak - a.stats.currentStreak ||
        a.member.name.localeCompare(b.member.name)
      );
    });

  const formatMetric = (stats) => {
    if (sortMode === "streak") return `${stats.currentStreak}d`;
    if (sortMode === "days") return `${stats.perfectDays}/${ch.totalDays || 75}`;
    return `${stats.completedCount}/5`;
  };

  const podiumItems = ranked.slice(0, Math.min(3, ranked.length));
  const restItems = ranked.slice(podiumItems.length);

  const leaderboardHtml = `
    <section class="leaderboard-card glass-card" aria-label="Crew leaderboard">
      <div class="lb-head">
        <h2 class="lb-title">Leaderboard</h2>
        <div class="lb-seg" role="tablist" aria-label="Sort leaderboard">
          <button type="button" role="tab" aria-selected="${sortMode === "today"}" class="${sortMode === "today" ? "is-active" : ""}" data-crew-sort="today">Today</button>
          <button type="button" role="tab" aria-selected="${sortMode === "streak"}" class="${sortMode === "streak" ? "is-active" : ""}" data-crew-sort="streak">Streak</button>
          <button type="button" role="tab" aria-selected="${sortMode === "days"}" class="${sortMode === "days" ? "is-active" : ""}" data-crew-sort="days">75 Days</button>
        </div>
      </div>

      <div class="lb-podium">
        ${podiumItems
          .map(({ member: m, stats }, idx) => {
            const rank = idx + 1;
            const isMe = Boolean(me && me.id === m.id);
            const circ = 2 * Math.PI * 19;
            const offset = circ * (1 - stats.completedCount / 5);
            const ringColor = stats.isComplete ? "var(--accent-emerald)" : m.accent;
            return `
              <button type="button" class="lb-podium-slot ${isMe ? "is-me" : ""}" data-inspect-member="${escapeHtml(m.id)}">
                <span class="lb-medal rank-${rank} tabular">#${rank}</span>
                <span class="lb-avatar-ring">
                  <svg viewBox="0 0 44 44" aria-hidden="true">
                    <circle cx="22" cy="22" r="19" fill="none" stroke="var(--border-hairline)" stroke-width="3" />
                    <circle cx="22" cy="22" r="19" fill="none" stroke="${ringColor}" stroke-width="3" stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" />
                  </svg>
                  <span class="lb-avatar-core" style="background:${escapeHtml(m.accent)}">${renderAvatarInner(m)}</span>
                </span>
                <span class="lb-podium-name">${escapeHtml(m.name)}</span>
                <span class="lb-podium-val tabular">${escapeHtml(formatMetric(stats))}</span>
              </button>
            `;
          })
          .join("")}
      </div>

      ${
        restItems.length
          ? `
        <div class="lb-rows">
          ${restItems
            .map(({ member: m, stats }, idx) => {
              const rank = podiumItems.length + idx + 1;
              const isMe = Boolean(me && me.id === m.id);
              return `
                <button type="button" class="lb-row ${isMe ? "is-me" : ""}" data-inspect-member="${escapeHtml(m.id)}">
                  <span class="lb-row-left">
                    <span class="lb-rank-num tabular">#${rank}</span>
                    <span class="avatar-xs" style="background:${escapeHtml(m.accent)}">${renderAvatarInner(m)}</span>
                    <span class="lb-row-name">${escapeHtml(m.name)}</span>
                    ${isMe ? `<span class="you-tag">You</span>` : ""}
                  </span>
                  <span class="lb-row-val tabular">${escapeHtml(formatMetric(stats))}</span>
                </button>
              `;
            })
            .join("")}
        </div>
      `
          : ""
      }
    </section>
  `;

  const cards = ranked
    .map(({ member: m, entry: e, stats }, idx) => {
      const rank = idx + 1;
      const readOk = Boolean(e.readDone || Number(e.pagesRead) >= 10);
      const waterOk = Boolean(e.waterDone || Number(e.waterLiters) >= 3);
      const mindfulOk = Boolean(e.mindfulEating && !(e.cheatMealUsed && stats.cheatExceeded));
      const isMe = me && me.id === m.id;

      const chips = [
        { label: "Exercise", on: e.workout, color: "var(--accent-coral)" },
        { label: "No Alcohol", on: e.noAlcohol, color: "var(--accent-emerald)" },
        { label: "10 Pages", on: readOk, color: "var(--accent-amber)" },
        { label: "3 L Water", on: waterOk, color: "var(--accent-azure)" },
        { label: "Mindful", on: mindfulOk, color: "var(--accent-indigo)" },
      ];

      return `
        <article class="crew-card glass-card ${isMe ? "is-me" : ""}">
          <div class="crew-head">
            <div class="crew-identity">
              <div class="avatar-md" style="background:${escapeHtml(m.accent)}">${renderAvatarInner(m)}</div>
              <div style="min-width:0;">
                <div class="crew-name-row">
                  <span class="rank-pill rank-${rank} tabular">#${rank}</span>
                  <span class="crew-name">${escapeHtml(m.name)}</span>
                  ${isMe ? `<span class="you-tag">You</span>` : ""}
                </div>
                <div class="crew-meta tabular">
                  ${stats.currentStreak}d streak · ${stats.weekCheats}/${limit} cheats
                </div>
              </div>
            </div>
            <div class="crew-ring-mini">
              ${buildRingSvg(stats.completedCount, 5, 19, 46, 4.5)}
              <span class="tabular">${stats.completedCount}/5</span>
            </div>
          </div>

          <div class="habit-chips">
            ${chips
              .map(
                (c) => `<span class="habit-chip ${c.on ? "is-on" : ""}" style="--chip-color:${c.color}">${c.label}</span>`
              )
              .join("")}
          </div>

          ${
            m.currentBook
              ? `<div class="crew-book-line">${ICONS.book.replace('icon-22', 'icon-16')}<span>${escapeHtml(m.currentBook)}</span></div>`
              : ""
          }
          ${e.note ? `<p class="crew-note">“${escapeHtml(e.note)}”</p>` : ""}

          <div class="crew-actions">
            <button type="button" class="crew-action-btn is-primary" data-inspect-member="${escapeHtml(m.id)}">
              ${isMe ? "" : ICONS.eye}
              <span>${isMe ? `Open Day ${day}` : `Peek Day ${day}`}</span>
            </button>
            <button type="button" class="crew-action-btn" data-cheer-member="${escapeHtml(m.id)}">
              <span>Cheer</span>
            </button>
          </div>
        </article>
      `;
    })
    .join("");

  const cheers = (appState.data.cheers || []).slice(0, 8);
  const activitySection = cheers.length
    ? `
    <div class="activity-card glass-card">
      <h2 class="activity-title">Recent Cheers</h2>
      <div class="activity-list">
        ${cheers
          .map((c) => {
            const from = findMember(c.fromMemberId);
            const to = findMember(c.toMemberId);
            if (!from || !to) return "";
            return `
              <div class="activity-item">
                <span class="avatar-xs" style="background:${escapeHtml(from.accent)};margin-top:2px;">${renderAvatarInner(from)}</span>
                <div class="activity-body">
                  <strong>${escapeHtml(from.name)}</strong> cheered <strong>${escapeHtml(to.name)}</strong>
                  <div style="color:var(--ink-2);margin-top:2px;">${escapeHtml(c.message)}</div>
                </div>
                <span class="activity-time tabular">${escapeHtml(relativeTime(c.createdAt))}</span>
              </div>
            `;
          })
          .join("")}
      </div>
    </div>
    `
    : "";

  container.innerHTML = `
    <div class="page-header-row">
      <div>
        <h1 class="page-title">Crew</h1>
        <p class="page-sub tabular">${appState.data.members.length} members · Day ${day}</p>
      </div>
      <button type="button" class="soft-btn" id="addFriendBtn" style="height:40px;padding:0 14px;" aria-label="Add crew member">
        ${ICONS.plus}
        <span>Add member</span>
      </button>
    </div>

    ${leaderboardHtml}
    <div class="crew-list">${cards}</div>
    ${activitySection}
  `;

  container.querySelectorAll("[data-crew-sort]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.crewSort = btn.dataset.crewSort;
      triggerHaptic("light");
      renderCrewView();
    });
  });

  container.querySelector("#addFriendBtn")?.addEventListener("click", () => {
    openSettingsSheet(false);
    setTimeout(() => document.getElementById("newMemberName")?.focus(), 120);
  });

  container.querySelectorAll("[data-inspect-member]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.selectedMemberId = btn.dataset.inspectMember;
      appState.allowEditOther = false;
      setView("today");
    });
  });

  container.querySelectorAll("[data-cheer-member]").forEach((btn) => {
    btn.addEventListener("click", () => openCheerSheet(btn.dataset.cheerMember));
  });
}

/* ============================================================
   Sheets — First-Go Rename Onboarding, Cheer, Settings
   ============================================================ */

function isAnyModalOpen() {
  const sheetOpen = !document.getElementById("sheetBackdrop")?.classList.contains("hidden");
  const cropOpen = !document.getElementById("photoCropBackdrop")?.classList.contains("hidden");
  const gateOpen = !document.getElementById("passcodeGate")?.classList.contains("hidden");
  return sheetOpen || cropOpen || gateOpen;
}

function lockBodyScroll() {
  if (appState.bodyScrollLocked) return;
  appState.lockedScrollY = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0;
  appState.bodyScrollLocked = true;
  document.documentElement.classList.add("sheet-open");
  document.body.classList.add("sheet-open");
  document.body.style.top = `-${appState.lockedScrollY}px`;
}

function unlockBodyScrollIfNoModals() {
  if (!appState.bodyScrollLocked || isAnyModalOpen()) return;
  const restoreY = appState.lockedScrollY;
  appState.bodyScrollLocked = false;
  document.documentElement.classList.remove("sheet-open");
  document.body.classList.remove("sheet-open");
  document.body.style.top = "";
  window.scrollTo(0, restoreY);
}

function openSheet(title, subtitle, bodyHtml, { preserveScroll = false, onBeforeClose = null } = {}) {
  const backdrop = document.getElementById("sheetBackdrop");
  const sheetBody = document.getElementById("sheetBody");
  const wasHidden = backdrop.classList.contains("hidden");
  const prevScrollTop = preserveScroll && !wasHidden ? sheetBody.scrollTop : 0;

  if (wasHidden) {
    appState.lastSheetTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }
  appState.onSheetBeforeClose = onBeforeClose;

  document.getElementById("sheetTitle").textContent = title;
  const subEl = document.getElementById("sheetSubtitle");
  subEl.textContent = subtitle || "";
  subEl.classList.toggle("hidden", !subtitle);
  sheetBody.innerHTML = bodyHtml;
  lockBodyScroll();
  backdrop.classList.remove("hidden");
  sheetBody.scrollTop = prevScrollTop;
}

function closeSheet() {
  const beforeClose = appState.onSheetBeforeClose;
  appState.onSheetBeforeClose = null;
  if (typeof beforeClose === "function") {
    try {
      beforeClose();
    } catch {}
  }
  document.getElementById("sheetBackdrop").classList.add("hidden");
  unlockBodyScrollIfNoModals();
  appState.lastSheetTrigger?.focus?.({ preventScroll: true });
  appState.lastSheetTrigger = null;
}

function openIdentitySheet(isFirstRun = false) {
  let pickedId = appState.meId || appState.data.members[0]?.id;
  let isNewMode = false;
  let pickedAccent = findMember(pickedId)?.accent || ACCENTS[0];
  let draftName = findMember(pickedId)?.name === "You" ? "" : findMember(pickedId)?.name || "";
  let draftAvatar = findMember(pickedId)?.avatarDataUrl || null;
  let draftBook = findMember(pickedId)?.currentBook || "";
  let newModeRawPhoto = null;
  let nameDebounceTimer = null;
  let bookDebounceTimer = null;
  let saveChain = Promise.resolve();
  let sheetClosed = false;

  const setProfileSaveNote = (text, state = "") => {
    const hint = document.getElementById("profileSaveHint");
    if (!hint) return;
    hint.textContent = text;
    hint.classList.remove("is-saving", "is-saved", "is-error");
    if (state) hint.classList.add(`is-${state}`);
  };

  const syncTileInPlace = (targetId) => {
    const updated = findMember(targetId);
    if (!updated) return;
    const tile = Array.from(document.querySelectorAll("[data-pick-tile]")).find(
      (el) => el.dataset.pickTile === targetId
    );
    if (!tile) return;
    const nameEl = tile.querySelector(".identity-tile-name");
    if (nameEl) nameEl.textContent = updated.name;
    const avatarEl = tile.querySelector(".avatar-sm");
    if (avatarEl) {
      avatarEl.style.background = updated.accent;
      avatarEl.innerHTML = renderAvatarInner(updated);
    }
  };

  const queueMemberSave = (targetId, patch, { toastMsg = null, rerenderSheet = false } = {}) => {
    if (!targetId) return saveChain;
    const keys = Object.keys(patch || {});
    if (keys.length === 0) return saveChain;
    setProfileSaveNote("Saving...", "saving");
    setSaveStatus("saving", "Saving");

    const run = async () => {
      try {
        const res = await api(`/api/members/${encodeURIComponent(targetId)}`, {
          method: "PATCH",
          body: JSON.stringify(patch),
        });
        appState.data = res.state;
        setSaveStatus("saved", "Saved");
        renderAll();
        if (toastMsg) showToast(toastMsg);

        const sheetOpen = !sheetClosed && !document.getElementById("sheetBackdrop")?.classList.contains("hidden");
        if (sheetOpen) {
          if (rerenderSheet) {
            renderContent({ preserveScroll: true });
          } else {
            syncTileInPlace(targetId);
          }
          setProfileSaveNote("Saved", "saved");
        }
      } catch (err) {
        setSaveStatus("error", "Error");
        setProfileSaveNote("Save failed", "error");
        showToast(err.message);
      }
    };

    saveChain = saveChain.then(run, run);
    return saveChain;
  };

  const flushPendingTextSaves = (targetId = pickedId, { restoreIfEmpty = false } = {}) => {
    clearTimeout(nameDebounceTimer);
    clearTimeout(bookDebounceTimer);
    nameDebounceTimer = null;
    bookDebounceTimer = null;
    if (isNewMode || !targetId) return;
    const target = findMember(targetId);
    if (!target) return;

    const patch = {};
    const trimmedName = draftName.trim();
    if (!trimmedName) {
      if (restoreIfEmpty && target.name !== "You") {
        draftName = target.name;
        const nameInput = document.getElementById("onboardNameInput");
        if (nameInput) nameInput.value = target.name;
      }
    } else if (trimmedName !== target.name) {
      patch.name = trimmedName;
    }

    const trimmedBook = draftBook.trim();
    if (trimmedBook !== (target.currentBook || "")) {
      patch.currentBook = trimmedBook;
    }

    if (Object.keys(patch).length > 0) {
      queueMemberSave(targetId, patch, { rerenderSheet: false });
    }
  };

  const renderContent = ({ preserveScroll = false } = {}) => {
    const members = appState.data.members;
    const tiles = members
      .map(
        (m) => `
        <button type="button" class="identity-tile ${!isNewMode && m.id === pickedId ? "is-selected" : ""}" data-pick-tile="${escapeHtml(m.id)}">
          <span class="avatar-sm" style="background:${escapeHtml(m.accent)}">${renderAvatarInner(m)}</span>
          <span style="min-width:0;">
            <span class="identity-tile-name">${escapeHtml(m.name)}</span>
            <span class="identity-tile-sub">${m.id === appState.meId ? "Active" : "Select"}</span>
          </span>
        </button>
      `
      )
      .join("");

    const addTile = `
      <button type="button" class="identity-tile ${isNewMode ? "is-selected" : ""}" id="pickNewBtn">
        <span class="avatar-sm" style="background:var(--glass-bg-sub);color:var(--ink-1);border:1px solid var(--border-hairline);">${ICONS.plus}</span>
        <span>
          <span class="identity-tile-name">I'm new</span>
          <span class="identity-tile-sub">Add profile</span>
        </span>
      </button>
    `;

    const displayLabel = draftName.trim() || (isNewMode ? "New Member" : findMember(pickedId)?.name || "You");
    const previewInitial = (displayLabel.trim()[0] || "?").toUpperCase();
    const previewInner = draftAvatar
      ? `<img class="avatar-img" src="${escapeHtml(draftAvatar)}" alt="Preview" />`
      : escapeHtml(previewInitial);

    const footerBtnHtml = isNewMode
      ? `<button type="button" class="primary-btn is-full" id="confirmIdentityBtn">Create Profile</button>`
      : isFirstRun
      ? `<button type="button" class="primary-btn is-full" id="confirmIdentityBtn">Start as ${escapeHtml(displayLabel)}</button>`
      : `<button type="button" class="soft-btn is-full" id="closeProfileDoneBtn">Done</button>`;

    openSheet(
      isFirstRun ? "Welcome to 75 Soft" : "Profile",
      isFirstRun ? "Pick your name to start." : "",
      `
        <div class="identity-grid">${tiles}${addTile}</div>

        <div class="settings-section">
          ${
            !isNewMode
              ? `<div class="profile-card-head">
                   <h3>Profile details</h3>
                   <span class="profile-save-hint" id="profileSaveHint">Saves automatically</span>
                 </div>`
              : ""
          }
          <div class="photo-picker-row">
            <span class="avatar-lg" id="onboardAvatarPreview" style="background:${escapeHtml(pickedAccent)}">${previewInner}</span>
            <div class="photo-picker-actions">
              <span class="field-label">Profile photo</span>
              <div class="photo-btn-group">
                <label class="soft-btn" style="cursor:pointer;">
                  ${draftAvatar ? "Change photo" : "Add photo"}
                  <input type="file" accept="image/*" id="onboardPhotoInput" class="hidden" />
                </label>
                ${
                  draftAvatar
                    ? `<button type="button" class="chip-btn" id="resizePhotoBtn" style="height:36px;">Resize</button>
                       <button type="button" class="danger-btn" id="removePhotoBtn">Remove</button>`
                    : ""
                }
              </div>
            </div>
          </div>

          <div class="field-group">
            <label class="field-label" for="onboardNameInput">Your name</label>
            <input
              type="text"
              class="field-input"
              id="onboardNameInput"
              maxlength="32"
              placeholder="e.g. Alex"
              value="${escapeHtml(draftName)}"
              autocomplete="given-name"
            />
          </div>
          <div class="field-group">
            <label class="field-label" for="onboardBookInput">Currently reading (optional)</label>
            <input
              type="text"
              class="field-input"
              id="onboardBookInput"
              maxlength="80"
              placeholder="e.g. Atomic Habits"
              value="${escapeHtml(draftBook)}"
            />
          </div>
          <div class="field-group">
            <span class="field-label">Ring color</span>
            <div class="swatch-row">
              ${ACCENTS.map(
                (hex) => `<button type="button" class="swatch-dot ${pickedAccent.toLowerCase() === hex.toLowerCase() ? "is-active" : ""}" style="background:${hex}" data-onboard-swatch="${hex}" aria-label="Color ${hex}"></button>`
              ).join("")}
            </div>
          </div>
        </div>

        ${footerBtnHtml}
      `,
      {
        preserveScroll,
        onBeforeClose() {
          sheetClosed = true;
          flushPendingTextSaves(pickedId);
        },
      }
    );

    const body = document.getElementById("sheetBody");
    const input = body.querySelector("#onboardNameInput");
    const bookInput = body.querySelector("#onboardBookInput");
    const cta = body.querySelector("#confirmIdentityBtn");

    input?.addEventListener("input", () => {
      draftName = input.value;
      const nextLabel = draftName.trim() || (isNewMode ? "New Member" : findMember(pickedId)?.name || "You");
      if (cta && !isNewMode && isFirstRun) {
        cta.textContent = `Start as ${nextLabel}`;
      }
      if (!draftAvatar) {
        const prev = body.querySelector("#onboardAvatarPreview");
        if (prev) prev.textContent = (nextLabel[0] || "?").toUpperCase();
      }
      if (!isNewMode) {
        const tile = Array.from(body.querySelectorAll("[data-pick-tile]")).find(
          (el) => el.dataset.pickTile === pickedId
        );
        const tileName = tile?.querySelector(".identity-tile-name");
        if (tileName) tileName.textContent = nextLabel;

        const targetId = pickedId;
        clearTimeout(nameDebounceTimer);
        const cleaned = draftName.trim();
        if (cleaned && cleaned !== findMember(targetId)?.name) {
          setProfileSaveNote("Saving...", "saving");
          nameDebounceTimer = setTimeout(() => {
            if (!sheetClosed && !isNewMode && pickedId === targetId) {
              queueMemberSave(targetId, { name: cleaned }, { rerenderSheet: false });
            }
          }, 550);
        }
      }
    });

    input?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        input.blur();
      }
    });

    input?.addEventListener("blur", () => {
      if (!isNewMode) {
        flushPendingTextSaves(pickedId, { restoreIfEmpty: true });
      }
    });

    bookInput?.addEventListener("input", (e) => {
      draftBook = e.target.value;
      if (!isNewMode) {
        const targetId = pickedId;
        clearTimeout(bookDebounceTimer);
        const cleaned = draftBook.trim();
        if (cleaned !== (findMember(targetId)?.currentBook || "")) {
          setProfileSaveNote("Saving...", "saving");
          bookDebounceTimer = setTimeout(() => {
            if (!sheetClosed && !isNewMode && pickedId === targetId) {
              queueMemberSave(targetId, { currentBook: cleaned }, { rerenderSheet: false });
            }
          }, 550);
        }
      }
    });

    bookInput?.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        bookInput.blur();
      }
    });

    bookInput?.addEventListener("blur", () => {
      if (!isNewMode) {
        flushPendingTextSaves(pickedId);
      }
    });

    const handlePhotoApplied = (croppedDataUrl, rawDataUrl) => {
      draftAvatar = croppedDataUrl;
      if (isNewMode) {
        newModeRawPhoto = rawDataUrl;
        renderContent({ preserveScroll: true });
        return;
      }
      const targetId = pickedId;
      appState.rawPhotoCache[targetId] = rawDataUrl;
      renderContent({ preserveScroll: true });
      queueMemberSave(targetId, { avatarDataUrl: croppedDataUrl }, { toastMsg: "Photo saved", rerenderSheet: true });
    };

    body.querySelector("#onboardPhotoInput")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      openPhotoCropModal(file, {
        accent: pickedAccent,
        onApply: handlePhotoApplied,
      });
    });

    body.querySelector("#resizePhotoBtn")?.addEventListener("click", () => {
      const source = (!isNewMode ? appState.rawPhotoCache[pickedId] : newModeRawPhoto) || draftAvatar;
      if (!source) return;
      openPhotoCropModal(source, {
        accent: pickedAccent,
        onApply: handlePhotoApplied,
      });
    });

    body.querySelector("#removePhotoBtn")?.addEventListener("click", () => {
      draftAvatar = null;
      if (isNewMode) {
        newModeRawPhoto = null;
        renderContent({ preserveScroll: true });
        return;
      }
      const targetId = pickedId;
      delete appState.rawPhotoCache[targetId];
      renderContent({ preserveScroll: true });
      queueMemberSave(targetId, { avatarDataUrl: null }, { toastMsg: "Photo removed", rerenderSheet: true });
    });

    body.querySelectorAll("[data-pick-tile]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextId = btn.dataset.pickTile;
        if (!isNewMode && nextId === pickedId) return;
        flushPendingTextSaves(pickedId);
        isNewMode = false;
        pickedId = nextId;
        const m = findMember(pickedId);
        pickedAccent = m?.accent || ACCENTS[0];
        draftName = m?.name === "You" ? "" : m?.name || "";
        draftAvatar = m?.avatarDataUrl || null;
        draftBook = m?.currentBook || "";
        newModeRawPhoto = null;
        if (!isFirstRun && m) {
          appState.meId = pickedId;
          appState.selectedMemberId = pickedId;
          appState.calendarMemberId = pickedId;
          appState.allowEditOther = false;
          localStorage.setItem(STORAGE_ME_KEY, pickedId);
          renderAll();
          showToast(`Switched to ${m.name}`);
        }
        renderContent({ preserveScroll: true });
      });
    });

    body.querySelector("#pickNewBtn")?.addEventListener("click", () => {
      flushPendingTextSaves(pickedId);
      isNewMode = true;
      pickedAccent = ACCENTS[appState.data.members.length % ACCENTS.length];
      draftName = "";
      draftAvatar = null;
      draftBook = "";
      newModeRawPhoto = null;
      renderContent({ preserveScroll: true });
      setTimeout(() => document.getElementById("onboardNameInput")?.focus(), 40);
    });

    body.querySelectorAll("[data-onboard-swatch]").forEach((dot) => {
      dot.addEventListener("click", () => {
        pickedAccent = dot.dataset.onboardSwatch;
        body.querySelectorAll("[data-onboard-swatch]").forEach((d) => d.classList.toggle("is-active", d === dot));
        const prev = body.querySelector("#onboardAvatarPreview");
        if (prev) prev.style.background = pickedAccent;
        if (!isNewMode) {
          queueMemberSave(pickedId, { accent: pickedAccent }, { rerenderSheet: false });
        }
      });
    });

    body.querySelector("#closeProfileDoneBtn")?.addEventListener("click", () => {
      closeSheet();
    });

    cta?.addEventListener("click", async () => {
      const cleaned = draftName.trim();
      cta.disabled = true;
      try {
        if (isNewMode) {
          if (!cleaned) {
            showToast("Enter your name first");
            input?.focus();
            cta.disabled = false;
            return;
          }
          const res = await api("/api/members", {
            method: "POST",
            body: JSON.stringify({ name: cleaned, accent: pickedAccent, avatarDataUrl: draftAvatar, currentBook: draftBook.trim() }),
          });
          appState.data = res.state;
          if (newModeRawPhoto) {
            appState.rawPhotoCache[res.member.id] = newModeRawPhoto;
          }
          appState.meId = res.member.id;
          appState.selectedMemberId = res.member.id;
          appState.calendarMemberId = res.member.id;
          localStorage.setItem(STORAGE_ME_KEY, res.member.id);
          appState.allowEditOther = false;
          sheetClosed = true;
          closeSheet();
          renderAll();
          showToast(`Welcome, ${res.member.name}`);
          return;
        }

        // isFirstRun existing profile confirmation
        flushPendingTextSaves(pickedId, { restoreIfEmpty: true });
        await saveChain;
        const target = findMember(pickedId);
        appState.meId = pickedId;
        appState.selectedMemberId = pickedId;
        appState.calendarMemberId = pickedId;
        appState.allowEditOther = false;
        localStorage.setItem(STORAGE_ME_KEY, pickedId);
        sheetClosed = true;
        closeSheet();
        renderAll();
        showToast(`Signed in as ${target?.name || "You"}`);
      } catch (err) {
        showToast(err.message);
      } finally {
        cta.disabled = false;
      }
    });
  };

  renderContent();
}

function openCheerSheet(toMemberId) {
  const toMember = findMember(toMemberId);
  const fromMember = findMember(appState.meId) || appState.data.members[0];
  if (!toMember || !fromMember) return;

  openSheet(
    `Cheer ${toMember.name}`,
    `Sending as ${fromMember.name} · Day ${appState.selectedDay}`,
    `
      <div class="chip-row">
        ${CHEER_PRESETS.map(
          (p) => `<button type="button" class="chip-btn" data-cheer-preset="${escapeHtml(p)}">${escapeHtml(p)}</button>`
        ).join("")}
      </div>
      <input type="text" class="field-input" id="cheerMsgInput" maxlength="140" placeholder="Write a quick note..." />
      <button type="button" class="primary-btn is-full" id="sendCheerBtn">Send Cheer</button>
    `
  );

  const body = document.getElementById("sheetBody");
  body.querySelectorAll("[data-cheer-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      body.querySelector("#cheerMsgInput").value = btn.dataset.cheerPreset;
    });
  });

  body.querySelector("#sendCheerBtn")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const message = body.querySelector("#cheerMsgInput").value.trim() || "Sending a boost!";
    btn.disabled = true;
    try {
      const res = await api("/api/cheers", {
        method: "POST",
        body: JSON.stringify({
          fromMemberId: fromMember.id,
          toMemberId: toMember.id,
          day: appState.selectedDay,
          message,
        }),
      });
      appState.data = res.state;
      closeSheet();
      renderAll();
      showToast(`Cheered ${toMember.name}`);
    } catch (err) {
      showToast(err.message);
    } finally {
      btn.disabled = false;
    }
  });
}

function openSettingsSheet(preserveScroll = false) {
  const ch = appState.data.challenge;
  const sheets = appState.data.sheetsSync || {};
  const curTheme = document.documentElement.getAttribute("data-theme") || "light";
  const todayIso = new Date().toISOString().slice(0, 10);

  const manageRows = appState.data.members
    .map(
      (m) => `
      <div class="crew-manage-row">
        <label class="avatar-upload-btn" style="background:${escapeHtml(m.accent)}" title="Change ${escapeHtml(m.name)}'s photo">
          ${renderAvatarInner(m)}
          <input type="file" accept="image/*" class="hidden" data-member-photo="${escapeHtml(m.id)}" />
        </label>
        <input type="text" class="field-input" value="${escapeHtml(m.name)}" data-rename-input="${escapeHtml(m.id)}" maxlength="32" />
        <button type="button" class="soft-btn" data-save-member="${escapeHtml(m.id)}">Save</button>
        ${
          appState.data.members.length > 1
            ? `<button type="button" class="danger-btn" data-del-member="${escapeHtml(m.id)}">Remove</button>`
            : ""
        }
      </div>
    `
    )
    .join("");

  const syncStatusClass =
    sheets.lastSyncStatus === "ok"
      ? "is-ok"
      : sheets.lastSyncStatus === "error"
      ? "is-error"
      : "";
  const syncStatusText =
    sheets.lastSyncStatus === "ok" && sheets.lastSyncedAt
      ? `Last synced Day ${sheets.lastSyncedDay} · ${relativeTime(sheets.lastSyncedAt)}`
      : sheets.lastSyncStatus === "error" && sheets.lastSyncError
      ? `Last error: ${sheets.lastSyncError}`
      : sheets.webhookUrl
      ? "Ready to sync — tap Sync Now to test."
      : "Not connected yet — add your Apps Script URL below.";

  openSheet(
    "Settings",
    "",
    `
      <div class="settings-section">
        <h3>Appearance</h3>
        <div class="ios-seg">
          <button type="button" class="${curTheme === "light" ? "is-active" : ""}" data-set-theme="light">Light Glass</button>
          <button type="button" class="${curTheme === "dark" ? "is-active" : ""}" data-set-theme="dark">Dark Glass</button>
        </div>
        <div class="toggle-line" style="margin-top:8px;">
          <span>Auto-collapse completed habits</span>
          <button
            type="button"
            class="ios-switch ${isAutoCollapseEnabled() ? "is-on" : ""}"
            id="autoCollapseSwitch"
            role="switch"
            aria-label="Auto-collapse completed habits"
            aria-checked="${isAutoCollapseEnabled()}"
            style="${isAutoCollapseEnabled() ? "--accent-amber: var(--accent-azure);" : ""}"
          ><span class="switch-track"></span></button>
        </div>
      </div>

      <div class="settings-section">
        <h3>Challenge Schedule</h3>
        <div class="field-group">
          <label class="field-label" for="chTitleInput">Title</label>
          <input type="text" class="field-input" id="chTitleInput" value="${escapeHtml(ch.title)}" maxlength="48" />
        </div>
        <div class="field-group">
          <label class="field-label" for="chStartInput">Start date</label>
          <input type="date" class="field-input tabular" id="chStartInput" value="${escapeHtml(ch.startDate)}" />
          <div class="chip-row" style="margin-top:2px;">
            <button type="button" class="chip-btn" data-start-preset="2026-12-28">Dec 28</button>
            <button type="button" class="chip-btn" data-start-preset="2027-01-01">Jan 1</button>
            <button type="button" class="chip-btn" data-start-preset="${todayIso}">Today</button>
          </div>
          <div class="schedule-preview tabular" id="schedulePreview">
            ${escapeHtml(formatFullRange(ch.startDate))}
            <span>75 consecutive days · starts ${escapeHtml(formatDayDate(ch.startDate, 1))}</span>
          </div>
        </div>
        <div class="field-group">
          <label class="field-label" for="chTzInput">Timezone</label>
          <select class="field-input" id="chTzInput">
            ${TIME_ZONES.map(
              (tz) => `<option value="${tz.id}" ${(ch.timeZone || "America/Chicago") === tz.id ? "selected" : ""}>${tz.label}</option>`
            ).join("")}
          </select>
        </div>
        <div class="toggle-line">
          <span>Auto-advance day</span>
          <button
            type="button"
            class="ios-switch ${ch.autoSyncDay !== false ? "is-on" : ""}"
            id="autoSyncDaySwitch"
            role="switch"
            aria-checked="${ch.autoSyncDay !== false}"
            style="${ch.autoSyncDay !== false ? "--accent-amber: var(--accent-azure);" : ""}"
          ><span class="switch-track"></span></button>
        </div>
        <div class="field-group">
          <label class="field-label" for="chActiveDayInput">Active day</label>
          <input type="number" class="field-input tabular" id="chActiveDayInput" min="1" max="75" value="${ch.activeDay}" />
        </div>
        <button type="button" class="primary-btn is-full" id="saveChallengeBtn">Save Schedule</button>
      </div>

      <div class="settings-section">
        <h3>Google Sheets Sync</h3>
        ${
          sheets.spreadsheetUrl
            ? `<a href="${escapeHtml(sheets.spreadsheetUrl)}" target="_blank" rel="noopener noreferrer" class="soft-btn" style="text-decoration:none;height:40px;width:100%;">Open Google Sheet ↗</a>`
            : ""
        }
        <div class="field-group">
          <label class="field-label" for="sheetsUrlInput">Google Sheet sync URL</label>
          <input
            type="url"
            class="field-input"
            id="sheetsUrlInput"
            placeholder="https://script.google.com/macros/s/.../exec"
            value="${escapeHtml(sheets.webhookUrl || "")}"
          />
        </div>
        <div class="sheets-secret-row">
          <div class="field-group">
            <label class="field-label" for="sheetsSecretInput">Shared secret</label>
            <input
              type="password"
              class="field-input"
              id="sheetsSecretInput"
              placeholder="${sheets.hasSecret ? "Saved" : "Optional secret"}"
            />
          </div>
          <div class="field-group">
            <label class="field-label" for="sheetsTimeInput">Sync (${escapeHtml(shortTzLabel(ch.timeZone || "America/Chicago"))})</label>
            <input type="time" class="field-input tabular" id="sheetsTimeInput" value="${escapeHtml(sheets.endOfDayTime || "23:59")}" />
          </div>
        </div>
        <div class="toggle-line">
          <span>Auto-sync at ${escapeHtml(formatTime12h(sheets.endOfDayTime || "23:59"))} ${escapeHtml(shortTzLabel(ch.timeZone || "America/Chicago"))}</span>
          <button
            type="button"
            class="ios-switch ${sheets.autoSyncEnabled ? "is-on" : ""}"
            id="sheetsAutoSwitch"
            role="switch"
            aria-checked="${Boolean(sheets.autoSyncEnabled)}"
            style="${sheets.autoSyncEnabled ? "--accent-amber: var(--accent-emerald);" : ""}"
          ><span class="switch-track"></span></button>
        </div>
        <div class="sync-status ${syncStatusClass}">${escapeHtml(syncStatusText)}</div>
        <div class="backup-grid">
          <button type="button" class="crew-action-btn" id="saveSheetsBtn">Save sync</button>
          <button type="button" class="crew-action-btn is-primary" id="syncSheetsNowBtn">Sync Day ${appState.selectedDay}</button>
        </div>
        <a href="${escapeHtml(apiUrl("/api/export.csv"))}" class="crew-action-btn" style="text-decoration:none;width:100%;">Download CSV</a>

        <details class="connect-details">
          <summary>How to connect</summary>
          <ol>
            <li>Open the Google Sheet → <strong>Extensions → Apps Script</strong>.</li>
            <li>Paste the script below and click <strong>Deploy → New deployment → Web app</strong> (Execute as <em>Me</em>, Access <em>Anyone</em>).</li>
            <li>Paste the <code>/exec</code> URL above, save, and tap <strong>Sync Day</strong>.</li>
          </ol>
          <button type="button" class="soft-btn" id="copyAppsScriptBtn">Copy Apps Script</button>
        </details>
      </div>

      ${
        isNativeIos() && getAppleHealthPlugin()
          ? `
        <div class="settings-section">
          <h3>Apple Health</h3>
          <div class="sync-status ${isHealthConnected() ? "is-ok" : ""}">
            ${isHealthConnected() ? "Connected — auto-syncing Apple Watch workouts on open & day switch." : "Not connected yet — connect to auto-sync workouts."}
          </div>
          <div class="backup-grid">
            ${
              isHealthConnected()
                ? `<button type="button" class="crew-action-btn is-primary" id="settingsHealthSyncBtn">Sync Day ${appState.selectedDay}</button>
                   <button type="button" class="danger-btn" id="settingsHealthDisconnectBtn" style="height:44px;">Disconnect</button>`
                : `<button type="button" class="primary-btn is-full" id="settingsHealthConnectBtn" style="grid-column:1/-1;">Connect Apple Health</button>`
            }
          </div>
          <div class="field-group">
            <label class="field-label" for="nativeApiBaseInput">API server URL (optional)</label>
            <input
              type="url"
              class="field-input"
              id="nativeApiBaseInput"
              placeholder="${escapeHtml(DEFAULT_NATIVE_API_BASE)}"
              value="${escapeHtml(localStorage.getItem(STORAGE_API_BASE_KEY) || "")}"
            />
            <button type="button" class="soft-btn" id="saveNativeApiBaseBtn" style="height:36px;align-self:flex-start;">Save server URL</button>
          </div>
        </div>
      `
          : ""
      }

      <div class="settings-section">
        <h3>Crew (${appState.data.members.length})</h3>
        ${manageRows}
        <div class="inline-row">
          <input type="text" class="field-input" id="newMemberName" placeholder="Add friend name..." maxlength="32" />
          <button type="button" class="soft-btn" style="height:44px;padding:0 16px;" id="addMemberSubmitBtn">Add member</button>
        </div>
      </div>

      ${
        isNativeCapacitor()
          ? ""
          : `
        <div class="settings-section">
          <h3>Install on phone</h3>
          <ol class="install-steps">
            <li><strong>iPhone (Safari):</strong> Share → <strong>Add to Home Screen</strong>.</li>
            <li><strong>Android (Chrome):</strong> Menu → <strong>Install app</strong>.</li>
          </ol>
        </div>
      `
      }

      <div class="settings-section">
        <h3>Data & backups</h3>
        <div class="backup-grid">
          <a href="${escapeHtml(apiUrl("/api/export"))}" class="crew-action-btn" style="text-decoration:none;">Export JSON</a>
          <label class="crew-action-btn" style="cursor:pointer;">
            Import JSON
            <input type="file" accept="application/json" id="importFileInput" class="hidden" />
          </label>
        </div>
        <button type="button" class="danger-btn" style="height:44px;width:100%;" id="startFreshBtn">Reset all entries to Day 1</button>
      </div>
    `,
    { preserveScroll }
  );

  const body = document.getElementById("sheetBody");
  let autoSyncDay = ch.autoSyncDay !== false;
  let sheetsAutoEnabled = Boolean(sheets.autoSyncEnabled);

  const startInput = body.querySelector("#chStartInput");
  const previewEl = body.querySelector("#schedulePreview");
  const updatePreview = () => {
    if (!startInput?.value || !previewEl) return;
    previewEl.innerHTML = `${escapeHtml(formatFullRange(startInput.value))}<span>75 consecutive days · starts ${escapeHtml(formatDayDate(startInput.value, 1))}</span>`;
  };
  startInput?.addEventListener("input", updatePreview);

  body.querySelectorAll("[data-start-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (startInput) {
        startInput.value = btn.dataset.startPreset;
        updatePreview();
      }
    });
  });

  body.querySelector("#autoSyncDaySwitch")?.addEventListener("click", (e) => {
    autoSyncDay = !autoSyncDay;
    const sw = e.currentTarget;
    sw.classList.toggle("is-on", autoSyncDay);
    sw.setAttribute("aria-checked", String(autoSyncDay));
    sw.style.setProperty("--accent-amber", autoSyncDay ? "var(--accent-azure)" : "");
  });

  body.querySelector("#sheetsAutoSwitch")?.addEventListener("click", (e) => {
    sheetsAutoEnabled = !sheetsAutoEnabled;
    const sw = e.currentTarget;
    sw.classList.toggle("is-on", sheetsAutoEnabled);
    sw.setAttribute("aria-checked", String(sheetsAutoEnabled));
    sw.style.setProperty("--accent-amber", sheetsAutoEnabled ? "var(--accent-emerald)" : "");
  });

  body.querySelectorAll("[data-set-theme]").forEach((btn) => {
    btn.addEventListener("click", () => {
      applyTheme(btn.dataset.setTheme);
      body.querySelectorAll("[data-set-theme]").forEach((b) => b.classList.toggle("is-active", b === btn));
    });
  });

  body.querySelector("#autoCollapseSwitch")?.addEventListener("click", (e) => {
    const next = !isAutoCollapseEnabled();
    localStorage.setItem(STORAGE_AUTO_COLLAPSE_KEY, next ? "1" : "0");
    if (!next) appState.expandedCards = {};
    const sw = e.currentTarget;
    sw.classList.toggle("is-on", next);
    sw.setAttribute("aria-checked", String(next));
    sw.style.setProperty("--accent-amber", next ? "var(--accent-azure)" : "");
    triggerHaptic("light");
    renderAll();
  });

  body.querySelector("#saveChallengeBtn")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const patch = {
        title: body.querySelector("#chTitleInput").value.trim(),
        startDate: body.querySelector("#chStartInput").value,
        timeZone: body.querySelector("#chTzInput").value,
        autoSyncDay,
        activeDay: Number(body.querySelector("#chActiveDayInput").value),
      };
      const res = await api("/api/challenge", {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      appState.data = res.state;
      appState.selectedDay = res.state.challenge.activeDay;
      syncUrlState();
      renderAll();
      openSettingsSheet(true);
      showToast("Schedule saved");
    } catch (err) {
      showToast(err.message);
    } finally {
      btn.disabled = false;
    }
  });

  body.querySelector("#saveSheetsBtn")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const secretVal = body.querySelector("#sheetsSecretInput").value.trim();
      const payload = {
        webhookUrl: body.querySelector("#sheetsUrlInput").value.trim(),
        endOfDayTime: body.querySelector("#sheetsTimeInput").value || "23:59",
        autoSyncEnabled: sheetsAutoEnabled,
      };
      if (secretVal) payload.secret = secretVal;
      const res = await api("/api/sheets/config", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      appState.data = res.state;
      openSettingsSheet(true);
      showToast("Sync saved");
    } catch (err) {
      showToast(err.message);
    } finally {
      btn.disabled = false;
    }
  });

  body.querySelector("#syncSheetsNowBtn")?.addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const webhookUrl = body.querySelector("#sheetsUrlInput").value.trim();
      const secretVal = body.querySelector("#sheetsSecretInput").value.trim();
      if (webhookUrl !== (sheets.webhookUrl || "") || secretVal) {
        const cfgPayload = {
          webhookUrl,
          endOfDayTime: body.querySelector("#sheetsTimeInput").value || "23:59",
          autoSyncEnabled: sheetsAutoEnabled,
        };
        if (secretVal) cfgPayload.secret = secretVal;
        const cfgRes = await api("/api/sheets/config", {
          method: "PATCH",
          body: JSON.stringify(cfgPayload),
        });
        appState.data = cfgRes.state;
      }
      const res = await api("/api/sheets/sync", {
        method: "POST",
        body: JSON.stringify({ day: appState.selectedDay }),
      });
      appState.data = res.state;
      openSettingsSheet(true);
      showToast(`Synced Day ${res.day} (${res.rowsSent} rows)`);
    } catch (err) {
      showToast(err.message);
      loadState().catch(() => {});
    } finally {
      btn.disabled = false;
    }
  });

  body.querySelector("#copyAppsScriptBtn")?.addEventListener("click", async () => {
    try {
      const res = await api("/api/sheets/script");
      await navigator.clipboard.writeText(res.script || "");
      showToast("Apps Script copied");
    } catch {
      showToast("Open google-sheets/apps-script.gs to copy");
    }
  });

  body.querySelectorAll("[data-member-photo]").forEach((input) => {
    input.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      const id = input.dataset.memberPhoto;
      e.target.value = "";
      if (!file) return;
      const member = findMember(id);
      openPhotoCropModal(file, {
        accent: member?.accent || "#007AFF",
        async onApply(dataUrl) {
          try {
            const res = await api(`/api/members/${encodeURIComponent(id)}`, {
              method: "PATCH",
              body: JSON.stringify({ avatarDataUrl: dataUrl }),
            });
            appState.data = res.state;
            renderAll();
            openSettingsSheet(true);
            showToast("Photo updated");
          } catch (err) {
            showToast(err.message);
          }
        },
      });
    });
  });

  body.querySelectorAll("[data-save-member]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.saveMember;
      const input = body.querySelector(`[data-rename-input="${id}"]`);
      try {
        const res = await api(`/api/members/${encodeURIComponent(id)}`, {
          method: "PATCH",
          body: JSON.stringify({ name: input.value.trim() }),
        });
        appState.data = res.state;
        renderAll();
        openSettingsSheet(true);
        showToast("Member updated");
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  body.querySelectorAll("[data-del-member]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.delMember;
      try {
        const res = await api(`/api/members/${encodeURIComponent(id)}`, { method: "DELETE" });
        appState.data = res.state;
        if (!findMember(appState.selectedMemberId)) appState.selectedMemberId = res.state.members[0].id;
        if (!findMember(appState.calendarMemberId)) appState.calendarMemberId = res.state.members[0].id;
        if (!findMember(appState.meId)) {
          appState.meId = res.state.members[0].id;
          localStorage.setItem(STORAGE_ME_KEY, appState.meId);
        }
        renderAll();
        openSettingsSheet(true);
        showToast("Member removed");
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  body.querySelector("#addMemberSubmitBtn")?.addEventListener("click", async () => {
    const name = body.querySelector("#newMemberName").value.trim();
    if (!name) return;
    try {
      const res = await api("/api/members", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      appState.data = res.state;
      renderAll();
      openSettingsSheet(true);
      showToast(`Added ${res.member.name}`);
    } catch (err) {
      showToast(err.message);
    }
  });

  body.querySelector("#importFileInput")?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const res = await api("/api/import", { method: "POST", body: JSON.stringify(parsed) });
      appState.data = res.state;
      appState.selectedDay = res.state.challenge.activeDay;
      appState.selectedMemberId = res.state.members[0].id;
      appState.calendarMemberId = res.state.members[0].id;
      closeSheet();
      renderAll();
      showToast("Backup imported");
    } catch (err) {
      showToast(`Import failed: ${err.message}`);
    }
  });

  body.querySelector("#settingsHealthConnectBtn")?.addEventListener("click", async () => {
    await connectAppleHealth();
    openSettingsSheet(true);
  });

  body.querySelector("#settingsHealthSyncBtn")?.addEventListener("click", async () => {
    await syncAppleHealthForDay(appState.selectedDay, { silent: false });
    openSettingsSheet(true);
  });

  body.querySelector("#settingsHealthDisconnectBtn")?.addEventListener("click", () => {
    localStorage.removeItem(STORAGE_HEALTH_CONNECTED_KEY);
    showToast("Apple Health auto-sync paused");
    renderAll();
    openSettingsSheet(true);
  });

  body.querySelector("#saveNativeApiBaseBtn")?.addEventListener("click", () => {
    const raw = (body.querySelector("#nativeApiBaseInput")?.value || "").trim().replace(/\/+$/, "");
    if (!raw) {
      localStorage.removeItem(STORAGE_API_BASE_KEY);
      showToast("Reset to default cloud server");
      return;
    }
    if (!/^https?:\/\//i.test(raw)) {
      showToast("URL must start with https:// or http://");
      return;
    }
    localStorage.setItem(STORAGE_API_BASE_KEY, raw);
    showToast("API server URL saved");
  });

  body.querySelector("#startFreshBtn")?.addEventListener("click", async () => {
    try {
      const res = await api("/api/reset", { method: "POST", body: JSON.stringify({}) });
      appState.data = res.state;
      appState.selectedDay = 1;
      closeSheet();
      renderAll();
      showToast("All entries cleared to Day 1");
    } catch (err) {
      showToast(err.message);
    }
  });
}

/* ============================================================
   Init & Event Wiring
   ============================================================ */

function renderAll() {
  if (!appState.data) return;
  renderHeader();
  if (appState.view === "today") renderTodayView();
  if (appState.view === "calendar") renderCalendarView();
  if (appState.view === "crew") renderCrewView();
}

function bindEvents() {
  (function bindLiquidGlassTabBar() {
    const bar = document.querySelector(".tab-bar");
    const thumb = document.getElementById("tabThumb");
    if (!bar || !thumb) return;
    const views = ["today", "calendar", "crew"];
    const buttons = Array.from(bar.querySelectorAll(".tab-btn"));

    // Preserve keyboard activation (Enter/Space sends click with detail === 0)
    buttons.forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        if (ev.detail === 0) setView(btn.dataset.view);
      });
    });

    let activePid = null;
    let rafId = null;
    let pendingX = 0;
    let barLeft = 0;
    let slotW = 0;
    let grabbedActiveTab = true;
    let startX = 0;
    let startIdx = 0;
    let startTime = 0;
    let lastHoverIdx = 0;
    let didScrub = false;
    let lastHapticAt = 0;

    const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

    const computeRawPos = (clientX) => {
      if (grabbedActiveTab) return startIdx * slotW + (clientX - startX);
      return clientX - barLeft - slotW / 2;
    };

    const setHover = (idx) => {
      buttons.forEach((b, i) => b.classList.toggle("is-hovered", i === idx));
    };

    const clearHover = () => {
      buttons.forEach((b) => b.classList.remove("is-hovered"));
    };

    const maybeTickHaptic = () => {
      const now = performance.now();
      if (now - lastHapticAt >= 45) {
        lastHapticAt = now;
        triggerHaptic("light");
      }
    };

    const applyFrame = () => {
      rafId = null;
      if (activePid === null) return;
      const dx = pendingX - startX;
      if (!didScrub && Math.abs(dx) > 6) didScrub = true;

      const maxPos = 2 * slotW;
      const rawPos = computeRawPos(pendingX);
      const damped =
        rawPos < 0 ? rawPos * 0.22 : rawPos > maxPos ? maxPos + (rawPos - maxPos) * 0.22 : rawPos;
      thumb.style.transform = `translate3d(${damped.toFixed(2)}px, 0, 0) scale(1.05, 1.08)`;

      if (didScrub) {
        const hoverIdx = clamp(Math.floor((pendingX - barLeft) / slotW), 0, 2);
        if (hoverIdx !== lastHoverIdx) {
          lastHoverIdx = hoverIdx;
          setHover(hoverIdx);
          maybeTickHaptic();
        }
      }
    };

    const onWindowPointerMove = (ev) => {
      if (ev.pointerId !== activePid) return;
      pendingX = ev.clientX;
      if (rafId === null) {
        rafId = requestAnimationFrame(applyFrame);
      }
    };

    const detachWindowListeners = () => {
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowPointerCancel);
    };

    const finishDrag = (ev, cancelled = false) => {
      if (activePid === null) return;
      const pidToRelease = activePid;
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      const endX = ev && Number.isFinite(ev.clientX) ? ev.clientX : pendingX;
      const dx = endX - startX;
      if (!didScrub && Math.abs(dx) > 6) didScrub = true;
      const elapsed = performance.now() - startTime;
      const finalRawPos = computeRawPos(endX);

      activePid = null;
      detachWindowListeners();
      bar.classList.remove("is-dragging");
      thumb.classList.remove("is-dragging");
      clearHover();
      try {
        if (bar.hasPointerCapture?.(pidToRelease)) {
          bar.releasePointerCapture(pidToRelease);
        }
      } catch {
        // Non-fatal on WebKit when capture is already lost
      }

      if (cancelled || slotW <= 0) {
        positionTabThumb(null);
        return;
      }

      let targetIdx = startIdx;
      if (!didScrub) {
        targetIdx = clamp(Math.floor((endX - barLeft) / slotW), 0, 2);
      } else if (Math.abs(dx) >= 26 && elapsed < 320) {
        const roundedIdx = clamp(Math.round(finalRawPos / slotW), 0, 2);
        const flickIdx = clamp(startIdx + (dx > 0 ? 1 : -1), 0, 2);
        targetIdx = roundedIdx !== startIdx ? roundedIdx : flickIdx;
      } else {
        targetIdx = clamp(Math.round(finalRawPos / slotW), 0, 2);
      }

      const nextView = views[targetIdx];
      if (nextView !== appState.view) {
        triggerHaptic("light");
        setView(nextView);
      } else {
        positionTabThumb(null);
      }
    };

    const onWindowPointerUp = (ev) => {
      if (ev.pointerId !== activePid) return;
      finishDrag(ev, false);
    };

    const onWindowPointerCancel = (ev) => {
      if (ev.pointerId !== activePid) return;
      finishDrag(ev, true);
    };

    bar.addEventListener("pointerdown", (ev) => {
      if (ev.pointerType === "mouse" && ev.button !== 0) return;
      if (activePid !== null) return; // Ignore second finger / overlapping pointer

      const rect = bar.getBoundingClientRect();
      barLeft = rect.left + 5;
      slotW = (rect.width - 10) / 3;
      if (slotW <= 0) return;

      activePid = ev.pointerId;
      startX = ev.clientX;
      pendingX = ev.clientX;
      startIdx = Math.max(0, views.indexOf(appState.view));
      const touchedIdx = clamp(Math.floor((ev.clientX - barLeft) / slotW), 0, 2);
      grabbedActiveTab = touchedIdx === startIdx;
      startTime = performance.now();
      lastHoverIdx = startIdx;
      didScrub = false;

      bar.classList.add("is-dragging");
      thumb.classList.add("is-dragging");
      try {
        bar.setPointerCapture(activePid);
      } catch {
        // Non-fatal
      }
      window.addEventListener("pointermove", onWindowPointerMove);
      window.addEventListener("pointerup", onWindowPointerUp);
      window.addEventListener("pointercancel", onWindowPointerCancel);
    });

    // Prevent iOS Safari from hijacking a rapid horizontal scrub on the pill to scroll/bounce
    bar.addEventListener(
      "touchmove",
      (ev) => {
        if (activePid !== null) ev.preventDefault();
      },
      { passive: false }
    );

    // Safety nets so drag state can never freeze if iOS drops capture near the Home Indicator
    bar.addEventListener("lostpointercapture", (ev) => {
      if (ev.pointerId === activePid) finishDrag(ev, true);
    });
    window.addEventListener("blur", () => {
      if (activePid !== null) finishDrag(null, true);
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && activePid !== null) {
        finishDrag(null, true);
      }
    });
    window.addEventListener("resize", () => {
      if (activePid !== null) finishDrag(null, true);
      else positionTabThumb(null);
    });
  })();
  document.getElementById("identityBtn").addEventListener("click", () => openIdentitySheet(false));
  document.getElementById("settingsBtn").addEventListener("click", () => openSettingsSheet(false));
  document.getElementById("stickyMiniRing")?.addEventListener("click", () => {
    triggerHaptic("light");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.getElementById("sheetCloseBtn").addEventListener("click", closeSheet);
  const sheetBackdrop = document.getElementById("sheetBackdrop");
  const sheetBody = document.getElementById("sheetBody");
  sheetBackdrop.addEventListener("click", (e) => {
    if (e.target.id === "sheetBackdrop") closeSheet();
  });

  // Prevent iOS Safari touch-scroll chaining from L2 sheets to locked L1 background
  let sheetLastTouchY = 0;
  sheetBackdrop.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length === 1) {
        sheetLastTouchY = e.touches[0].clientY;
      }
    },
    { passive: true }
  );
  sheetBackdrop.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length !== 1) return;
      const currentY = e.touches[0].clientY;
      const deltaY = currentY - sheetLastTouchY;
      sheetLastTouchY = currentY;

      if (!sheetBody.contains(e.target)) {
        e.preventDefault();
        return;
      }
      const maxScroll = sheetBody.scrollHeight - sheetBody.clientHeight;
      if (maxScroll <= 1) {
        e.preventDefault();
        return;
      }
      if ((sheetBody.scrollTop <= 0 && deltaY > 0) || (sheetBody.scrollTop >= maxScroll - 1 && deltaY < 0)) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  const cropBackdrop = document.getElementById("photoCropBackdrop");
  cropBackdrop?.addEventListener(
    "touchmove",
    (e) => {
      if (!e.target.closest("#cropStage, #cropZoomSlider")) {
        e.preventDefault();
      }
    },
    { passive: false }
  );

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const cropEl = document.getElementById("photoCropBackdrop");
    if (cropEl && !cropEl.classList.contains("hidden")) {
      document.getElementById("cropCancelBtn")?.click();
      return;
    }
    if (!sheetBackdrop.classList.contains("hidden")) {
      closeSheet();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (
      document.visibilityState === "visible" &&
      isNativeIos() &&
      getAppleHealthPlugin() &&
      isHealthConnected() &&
      appState.meId &&
      appState.selectedDay
    ) {
      syncAppleHealthForDay(appState.selectedDay, { silent: true });
    }
  });
}

if ("serviceWorker" in navigator && !isNativeCapacitor()) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

applyTheme(localStorage.getItem(STORAGE_THEME_KEY) || "light");
readInitialUrlState();
bindPasscodeGate();
bindEvents();
initApp();

/* ============================================================
   Beyond — Mobile-First Liquid Glass PWA Client
   ============================================================ */

import {
  PINNED_WORKOUT_TAGS,
  OTHER_WORKOUT_SUGGESTIONS,
  WORKOUT_ACTIVITY_TYPES,
  getWorkoutIconSlug,
  getWorkoutIconPath,
  renderWorkoutIcon,
  EXERCISE_GROUPS,
  GROUP_ACCENTS,
  renderExerciseThumb,
  EXERCISE_DATABASE,
  findDbExercise,
  PRESET_CATEGORIES,
  PRESET_WORKOUTS,
} from "./exercises.js";
import { initNativeV2App } from "./v2-native.js";
import {
  buildPresetFromPlanSession,
  renderTrainingPlansSectionHtml,
  openPlanBuilderSheet,
  openSharePlanSheet,
  openSharedPlanImportSheet,
} from "./plans-ui.js";

const ACCENTS = [
  "#E05A3A",
  "#2E8B57",
  "#D97706",
  "#2563EB",
  "#7C3AED",
  "#C2410C",
  "#0F766E",
  "#B83D20",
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
const STORAGE_GYM_DARK_KEY = "75soft_gym_dark_mode";
const STORAGE_AUTH_TOKEN_KEY = "75soft_auth_token";
const STORAGE_HEALTH_CONNECTED_KEY = "75soft_apple_health_connected";
const STORAGE_API_BASE_KEY = "75soft_api_base";
const STORAGE_AUTO_COLLAPSE_KEY = "75soft_auto_collapse";
const STORAGE_LIVE_WORKOUT_KEY = "75soft_live_workout_v1";
const DEFAULT_NATIVE_API_BASE = "https://seventy-five-soft.cloud.run";

function isAutoCollapseEnabled() {
  return localStorage.getItem(STORAGE_AUTO_COLLAPSE_KEY) !== "0";
}

function isGymDarkModeEnabled() {
  return localStorage.getItem(STORAGE_GYM_DARK_KEY) !== "0";
}

function getThemePref() {
  const saved = localStorage.getItem(STORAGE_THEME_KEY);
  return saved === "dark" || saved === "light" || saved === "system" ? saved : "light";
}

const STORAGE_HABIT_ORDER_PREFIX = "75soft_habit_order_";
const DEFAULT_HABIT_ORDER = ["workout", "noAlcohol", "read", "water", "mindful"];
const HABIT_ORDER_SET = new Set(DEFAULT_HABIT_ORDER);
const HABIT_META = {
  workout: { label: "45-Min Exercise", accent: "var(--accent-coral)" },
  noAlcohol: { label: "No Alcohol", accent: "var(--accent-emerald)" },
  read: { label: "Read 10 Pages", accent: "var(--accent-amber)" },
  water: { label: "Drink 3 L Water", accent: "var(--accent-water)" },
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
  checkSm: `<svg class="icon-16" viewBox="0 0 24 24" fill="none"><path d="M5 12.6l4.6 4.6L19 7.8" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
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
  thumbUpOutline: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10v11M15 5.88L14 10h5.83a2 2 0 011.92 2.56l-2.33 8A2 2 0 0117.5 22H7a2 2 0 01-2-2v-8a2 2 0 012-2h2.76a2 2 0 001.79-1.11L12 2a3.13 3.13 0 013 3.88z"/></svg>`,
  thumbUpSolid: `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M2 12a2 2 0 012-2h2v12H4a2 2 0 01-2-2v-8zm6 10h9.28a2 2 0 001.94-1.51l2-7.5A2 2 0 0019.28 10.5H14.5l.67-3.44A3.1 3.1 0 0012.13 3.4a1 1 0 00-.9.56L8 10.6V22z"/></svg>`,
  comment: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 01-2 2H8l-4 4V5a2 2 0 012-2h13a2 2 0 012 2z"/></svg>`,
  play: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5.2v13.6a1 1 0 001.5.86l11.2-6.8a1 1 0 000-1.72L8.5 4.34A1 1 0 007 5.2z"/></svg>`,
  pause: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.5" height="15" rx="1.2"/><rect x="13.5" y="4.5" width="4.5" height="15" rx="1.2"/></svg>`,
  trash: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9.5 7V4.8a1 1 0 011-1h3a1 1 0 011 1V7M6.5 7l1 12.5a1.5 1.5 0 001.5 1.4h6a1.5 1.5 0 001.5-1.4L17.5 7"/></svg>`,
  clock: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5l3 1.8"/></svg>`,
  route: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18h4a3.5 3.5 0 000-7h-1a3.5 3.5 0 010-7h4"/></svg>`,
  flame: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.8c2.6 3.5 6 6.2 6 10.6a6 6 0 11-12 0c0-2.1 1-4.1 2.4-5.7.2 1.8 1.2 2.9 2.3 3.2-.5-2.7.2-5.7 1.3-8.1z"/></svg>`,
  heartLine: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h4l2.2-5.5 3.8 11 2.5-5.5H21"/></svg>`,
  activity: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17l4.5-6 3.8 4 4.2-6L20 13"/></svg>`,
  closeX: `<svg class="icon-16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`,
};

const appState = {
  data: null,
  view: "today",
  meId: localStorage.getItem(STORAGE_ME_KEY) || null,
  selectedMemberId: null,
  calendarMemberId: null,
  selectedDay: null,
  urlHadDayParam: false,
  lastAutoActiveDay: null,
  midnightTimer: null,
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
  workoutCat: "all",
  recentSourceFilter: "all",
  profileOverlayMemberId: null,
  liveWorkout: null,
  liveTickTimer: null,
  restTimerSec: 0,
  restTimerId: null,
  pickerSelected: new Set(),
  pickerGroup: "All",
  pickerQuery: "",
  libGroup: "All",
  libQuery: "",
  v2LiveHooks: null,
  liveMilestoneFired: false,
  tabBarDragging: false,
  planTab: "mine",
  pendingSharePlanId: (() => {
    const m = window.location.pathname.match(/^\/plan\/([A-Za-z0-9]{4,16})\/?$/);
    return m ? m[1].toUpperCase() : null;
  })(),
};

function syncUrlState() {
  const params = new URLSearchParams(window.location.search);
  params.set("tab", appState.view);
  if (appState.selectedDay) params.set("day", String(appState.selectedDay));
  const next = `${window.location.pathname}?${params.toString()}`;
  if (next === `${window.location.pathname}${window.location.search}`) return;
  try {
    window.history.replaceState(null, "", next);
  } catch {
    // Non-fatal on iOS Safari when replaceState exceeds 100 calls / 30s
  }
}

function readInitialUrlState() {
  const params = new URLSearchParams(window.location.search);
  const tab = params.get("tab");
  if (tab === "crew") {
    appState.view = "calendar";
  } else if (["today", "calendar", "workouts", "feed", "profile"].includes(tab)) {
    appState.view = tab;
  }
  const day = Number(params.get("day"));
  if (Number.isFinite(day) && day >= 1 && day <= 75) {
    appState.selectedDay = Math.trunc(day);
    appState.urlHadDayParam = true;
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

function parseLocalIso(isoStr) {
  const [y, m, d] = String(isoStr || "").split("-").map(Number);
  if (!y || !m || !d) {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
  return new Date(y, m - 1, d);
}

function computeLocalActiveDay(startDateStr, now = new Date()) {
  const start = parseLocalIso(startDateStr);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((today.getTime() - start.getTime()) / 86400000) + 1;
  return Math.max(1, Math.min(75, diffDays));
}

function getEffectiveActiveDay() {
  const ch = appState.data?.challenge;
  if (!ch) return 1;
  if (ch.autoSyncDay === false) return ch.activeDay || 1;
  return computeLocalActiveDay(ch.startDate, new Date());
}

function getEntryWorkoutMinutes(entry) {
  if (!entry) return 0;
  if (
    entry.workoutMinutes !== undefined &&
    entry.workoutMinutes !== null &&
    entry.workoutMinutes !== "" &&
    Number.isFinite(Number(entry.workoutMinutes))
  ) {
    return Math.max(0, Math.min(360, Math.round(Number(entry.workoutMinutes))));
  }
  const sum = Array.isArray(entry.workouts)
    ? entry.workouts.reduce((s, w) => s + (Number(w?.durationMinutes) || 0), 0)
    : 0;
  if (sum > 0) return Math.max(0, Math.min(360, Math.round(sum)));
  return entry.workout ? 45 : 0;
}

function getEntry(memberId, day) {
  const raw = appState.data?.entries?.[`${memberId}:${day}`];
  const merged = {
    workout: false,
    workoutMinutes: 0,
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
  merged.workoutMinutes = getEntryWorkoutMinutes(raw || merged);
  return merged;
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
  if (entry.workout || Number(entry.workoutMinutes) >= 45) c += 1;
  if (entry.noAlcohol) c += 1;
  if (entry.readDone || Number(entry.pagesRead) >= 10) c += 1;
  if (entry.waterDone || Number(entry.waterLiters) >= 3) c += 1;
  if (entry.mindfulEating && !(entry.cheatMealUsed && weekCheats > limit)) c += 1;
  return c;
}

function isDayComplete(entry, weekCheats, limit = 2) {
  const workoutOk = Boolean(entry.workout || Number(entry.workoutMinutes) >= 45);
  const readOk = Boolean(entry.readDone || Number(entry.pagesRead) >= 10);
  const waterOk = Boolean(entry.waterDone || Number(entry.waterLiters) >= 3);
  const cheatOk = !(entry.cheatMealUsed && weekCheats > limit);
  return Boolean(workoutOk && entry.noAlcohol && readOk && waterOk && entry.mindfulEating && cheatOk);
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
    totalWater: Math.round(totalWater * 100) / 100,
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

async function openPhotoCropModal(source, { accent = "#E05A3A", onApply } = {}) {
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
  if (isNativeCapacitor()) {
    await initNativeV2App({
      escapeHtml,
      triggerHaptic,
      showToast,
      applyTheme,
      getThemePref,
      isGymDarkModeEnabled,
      setGymDarkMode: (enabled) => localStorage.setItem(STORAGE_GYM_DARK_KEY, enabled ? "1" : "0"),
      isAutoCollapseEnabled,
      setAutoCollapse: (enabled) => localStorage.setItem(STORAGE_AUTO_COLLAPSE_KEY, enabled ? "1" : "0"),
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
      setHealthConnected: (v) => (v ? localStorage.setItem(STORAGE_HEALTH_CONNECTED_KEY, "1") : localStorage.removeItem(STORAGE_HEALTH_CONNECTED_KEY)),
      getApiBase,
      setApiBase: (v) => (v ? localStorage.setItem(STORAGE_API_BASE_KEY, v) : localStorage.removeItem(STORAGE_API_BASE_KEY)),
      DEFAULT_NATIVE_API_BASE,
      STORAGE_API_BASE_KEY,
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
      startRestTimer,
      stopRestTimer,
      renderAvatarInner,
      relativeTime,
      formatDayDate,
      getChallengeDayIso,
      lockBodyScroll,
      unlockBodyScrollIfNoModals,
      startSharedLiveWorkout: (preset, hooks) => {
        appState.v2LiveHooks = hooks || null;
        startLiveWorkout(preset);
      },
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
      computeLocalActiveDay,
      closeProfileOverlay,
      setSaveStatus,
      isDayEmpty,
      plansUi: {
        buildPresetFromPlanSession,
        renderTrainingPlansSectionHtml,
        openPlanBuilderSheet,
        openSharePlanSheet,
        openSharedPlanImportSheet,
      },
    });
    return;
  }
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

function loadLiveWorkoutFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_LIVE_WORKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !parsed.startedAtMs) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveLiveWorkoutToStorage(lw) {
  try {
    if (!lw) localStorage.removeItem(STORAGE_LIVE_WORKOUT_KEY);
    else localStorage.setItem(STORAGE_LIVE_WORKOUT_KEY, JSON.stringify(lw));
  } catch {}
}

function checkMidnightRollover() {
  if (!appState.data?.challenge) return;
  const ch = appState.data.challenge;
  if (ch.autoSyncDay === false) return;
  const nextAuto = computeLocalActiveDay(ch.startDate, new Date());
  const prevAuto = appState.lastAutoActiveDay ?? nextAuto;
  appState.lastAutoActiveDay = nextAuto;
  if (nextAuto !== prevAuto) {
    if (appState.selectedDay === prevAuto) {
      appState.selectedDay = nextAuto;
      appState.customWorkoutOpen = false;
      appState.confirmClearDay = false;
      syncUrlState();
      showToast(`Welcome to Day ${nextAuto}`, { celebrate: true });
    }
    renderAll();
  }
}

function scheduleMidnightRollover() {
  clearTimeout(appState.midnightTimer);
  const now = new Date();
  const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
  const ms = Math.max(1000, Math.min(24 * 60 * 60 * 1000 + 2000, nextMidnight.getTime() - now.getTime()));
  appState.midnightTimer = setTimeout(() => {
    checkMidnightRollover();
    scheduleMidnightRollover();
  }, ms);
}

async function loadState() {
  const data = await api("/api/state");
  appState.data = data;
  appState.liveWorkout = loadLiveWorkoutFromStorage();

  const validMe = findMember(appState.meId);
  if (!validMe) {
    appState.meId = null;
    localStorage.removeItem(STORAGE_ME_KEY);
  }
  const fallbackId = validMe ? validMe.id : data.members[0]?.id;
  if (!findMember(appState.selectedMemberId)) appState.selectedMemberId = fallbackId;
  if (!findMember(appState.calendarMemberId)) appState.calendarMemberId = fallbackId;

  const autoActive = getEffectiveActiveDay();
  appState.lastAutoActiveDay = autoActive;
  if (!appState.urlHadDayParam && !appState.selectedDay) {
    appState.selectedDay = autoActive;
  } else if (!appState.selectedDay) {
    appState.selectedDay = autoActive;
  }

  document.querySelectorAll(".view").forEach((el) => {
    el.classList.toggle("is-active", el.id === `view-${appState.view}`);
  });
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    const active = btn.dataset.view === appState.view;
    btn.classList.toggle("is-active", active);
    if (active) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });

  scheduleMidnightRollover();
  renderAll();

  if (!appState.meId) {
    openIdentitySheet(true);
    return;
  }

  if (isNativeIos() && getAppleHealthPlugin() && isHealthConnected() && appState.selectedDay) {
    syncAppleHealthForDay(appState.selectedDay, { silent: true });
  }
  maybeOpenPendingSharedPlan();
}

function buildV1PlansCtx() {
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

function maybeOpenPendingSharedPlan() {
  if (!appState.pendingSharePlanId || !appState.meId) return;
  const shareId = appState.pendingSharePlanId;
  appState.pendingSharePlanId = null;
  if (/^\/plan\//.test(window.location.pathname)) {
    try {
      window.history.replaceState(null, "", "/");
    } catch {}
  }
  openSharedPlanImportSheet({
    shareId,
    ctx: buildV1PlansCtx(),
    onImport: async (code) => {
      const res = await api(`/api/plans/import/${encodeURIComponent(code)}`, {
        method: "POST",
        body: JSON.stringify({ authorId: appState.meId }),
      });
      appState.data = res.state;
      appState.planTab = "mine";
      setView("workouts");
      renderWorkoutsView();
    },
    onStartSession: (session, planTitle) => {
      startLiveWorkout(buildPresetFromPlanSession(session, planTitle));
    },
  });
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
    const roundedTotalMin = Math.round(totalMin);
    const nextWorkoutMin = Math.max(Number(current.workoutMinutes) || 0, roundedTotalMin);
    const nextWorkout = current.workout || roundedTotalMin >= 45;

    appState.lastHealthSig[key] = sig;
    if (rawWorkouts.length > 0 && !silent) {
      appState.workoutDrawerOpen[key] = true;
    }
    await patchEntry(memberId, targetDay, {
      workout: nextWorkout,
      workoutMinutes: nextWorkoutMin,
      workoutTypes: nextTypes,
      workoutNote: nextTypes.join(" + ").slice(0, 160),
      workouts: rawWorkouts.map((w) => ({
        ...w,
        iconSlug: w.iconSlug || getWorkoutIconSlug(w.chip || w.activityType || w.title),
      })),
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

let systemThemeMqBound = false;

function resolveThemePref(pref) {
  if (pref === "system") {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return pref === "dark" ? "dark" : "light";
}

function applyTheme(theme) {
  const pref = theme === "dark" || theme === "light" || theme === "system" ? theme : "light";
  const resolved = resolveThemePref(pref);
  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.setAttribute("data-theme-pref", pref);
  document.documentElement.style.colorScheme = resolved;
  localStorage.setItem(STORAGE_THEME_KEY, pref);
  const meta = document.getElementById("themeColorMeta");
  if (meta) meta.setAttribute("content", resolved === "dark" ? "#110F0E" : "#F6F3EE");
  const statusMeta = document.getElementById("statusBarStyleMeta");
  if (statusMeta) {
    statusMeta.setAttribute("content", resolved === "dark" ? "black-translucent" : "default");
  }
  if (!systemThemeMqBound && window.matchMedia) {
    systemThemeMqBound = true;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSysChange = () => {
      if (getThemePref() === "system") applyTheme("system");
    };
    if (mq.addEventListener) mq.addEventListener("change", onSysChange);
    else if (mq.addListener) mq.addListener(onSysChange);
  }
}

const TAB_VIEWS = ["today", "calendar", "workouts", "feed", "profile"];

function positionTabThumb(dragViewOrOffset = null, dragWidthPx = null) {
  const thumb = document.getElementById("tabThumb");
  const bar = document.querySelector(".tab-bar");
  if (!thumb || !bar) return;
  if (dragViewOrOffset === null && appState.tabBarDragging) return;
  const isV2ThreeTab = bar.classList.contains("is-v2-3tab");
  const activeView = bar.dataset.activeView || appState.view;
  if (typeof dragViewOrOffset === "number") {
    if (thumb.classList.contains("is-hidden")) {
      thumb.classList.remove("is-hidden");
    }
    if (dragWidthPx && dragWidthPx > 0) {
      const wStr = dragWidthPx.toFixed(1);
      if (thumb.dataset.w !== wStr) {
        thumb.dataset.w = wStr;
        thumb.style.width = `${wStr}px`;
      }
    }
    thumb.style.transform = `translate3d(${dragViewOrOffset.toFixed(1)}px, 0, 0) scale(1.04, 1.06)`;
    return;
  }
  const targetView = typeof dragViewOrOffset === "string" ? dragViewOrOffset : activeView;
  const btn = bar.querySelector(`.tab-btn[data-view="${targetView}"]`);
  if (!btn) return;
  if (!isV2ThreeTab && targetView === "workouts") {
    thumb.classList.add("is-hidden");
    const baseW = Number(thumb.dataset.w) || btn.offsetWidth;
    if (baseW > 0) {
      const centerLeft = btn.offsetLeft + (btn.offsetWidth - baseW) / 2;
      thumb.style.transform = `translate3d(${centerLeft.toFixed(1)}px, 0, 0)`;
    }
    return;
  }
  const left = btn.offsetLeft;
  const width = btn.offsetWidth;
  if (width > 0) {
    const wStr = width.toFixed(1);
    if (thumb.dataset.w !== wStr) {
      thumb.dataset.w = wStr;
      thumb.style.width = `${wStr}px`;
    }
    thumb.style.transform = `translate3d(${left.toFixed(1)}px, 0, 0)`;
    thumb.classList.remove("is-hidden");
  }
}

function setView(nextView) {
  if (!TAB_VIEWS.includes(nextView)) return;
  const changed = nextView !== appState.view;
  if (!changed) {
    positionTabThumb();
    if ((window.scrollY || 0) > 8) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    return;
  }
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
  window.scrollTo(0, 0);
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
  document.title = `Beyond · Day ${appState.selectedDay}`;

  const me = findMember(appState.meId) || appState.data.members[0];
  if (me) {
    const tabAvatar = document.getElementById("tabProfileAvatar");
    if (tabAvatar) {
      const avatarSig = `${me.id}|${me.name || ""}|${me.photo || ""}|${me.accent || ""}`;
      if (tabAvatar.dataset.avatarSig !== avatarSig) {
        tabAvatar.dataset.avatarSig = avatarSig;
        tabAvatar.innerHTML = renderAvatarInner(me);
        tabAvatar.style.background = me.accent;
      }
    }
  }
  if (!appState.tabBarDragging) positionTabThumb();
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
  const effectiveToday = getEffectiveActiveDay();
  const workoutMin = getEntryWorkoutMinutes(entry);
  const exerciseDone = Boolean(entry.workout || workoutMin >= 45);
  const readDone = Boolean(entry.readDone || Number(entry.pagesRead) >= 10);
  const waterDone = Boolean(entry.waterDone || Number(entry.waterLiters) >= 3);
  const waterLitersNum = Number(entry.waterLiters) || 0;
  const pagesReadNum = Number(entry.pagesRead) || 0;
  const waterPct = Math.min(100, Math.round((waterLitersNum / 3) * 100));
  const waterSliderPct = Math.min(100, Math.round((Math.min(6, waterLitersNum) / 6) * 100));
  const pagesSliderPct = Math.min(100, Math.round((Math.min(30, pagesReadNum) / 30) * 100));
  const workoutSliderPct = Math.min(100, Math.round((Math.min(120, workoutMin) / 120) * 100));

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
  const fourthSlot = String(member.fourthWorkoutSlot || "Pilates").trim() || "Pilates";
  const fixedWorkoutSlots = [...PINNED_WORKOUT_TAGS];
  if (!fixedWorkoutSlots.some((t) => t.toLowerCase() === fourthSlot.toLowerCase())) {
    fixedWorkoutSlots.push(fourthSlot);
  } else {
    fixedWorkoutSlots.push("Pilates");
  }
  const extraWorkoutTags = workoutTypes.filter(
    (t) => !fixedWorkoutSlots.some((std) => std.toLowerCase() === t.toLowerCase())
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
  if (selectedWorkoutSummary && workoutMin > 0) {
    exerciseSubtitle = `${selectedWorkoutSummary} · ${workoutMin} / 45 min${workoutMin >= 45 ? " ✓" : ""}`;
  } else if (selectedWorkoutSummary) {
    exerciseSubtitle = selectedWorkoutSummary;
  } else if (workoutMin > 0) {
    exerciseSubtitle = `${workoutMin} / 45 min${workoutMin >= 45 ? " ✓" : ""}`;
  } else if (exerciseDone) {
    exerciseSubtitle = "45 min target met";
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
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  ${renderWorkoutIcon(activeW.iconSlug || activeW.chip || activeW.title || activeW.activityType, "md")}
                  <div style="min-width:0;">
                    <div class="workout-activity-title">${escapeHtml(activeW.title || activeW.activityType)}</div>
                    ${activeTimeRange ? `<div class="workout-activity-time tabular">${escapeHtml(activeTimeRange)}</div>` : ""}
                  </div>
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
          <button type="button" class="chip-btn" id="peekProfileBtn" style="height:32px;font-size:12px;">
            Profile
          </button>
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
          day !== effectiveToday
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
      const workoutCanCol = autoCol && exerciseDone;
      const workoutCol = workoutCanCol && !appState.expandedCards[`${member.id}:${day}:workout`];
      const readCanCol = autoCol && readDone;
      const readCol = readCanCol && !appState.expandedCards[`${member.id}:${day}:read`];
      const waterCanCol = autoCol && waterDone;
      const waterCol = waterCanCol && !appState.expandedCards[`${member.id}:${day}:water`];
      const mindfulCanCol = autoCol && mindfulDone;
      const mindfulCol = mindfulCanCol && !appState.expandedCards[`${member.id}:${day}:mindful`];
      const popCls = (f) => (appState.lastPopField === f ? "is-pop" : "");
      const chevSvg = `<svg class="ticker-chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 9.5l6 6 6-6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      const readSummary = `${pagesReadNum} / 10 pg${member.currentBook ? ` · ${member.currentBook}` : ""}`;
      const waterSummary = `${waterLitersNum % 1 === 0 ? waterLitersNum.toFixed(1) : waterLitersNum.toFixed(2)} / 3.0 L`;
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
              class="check-toggle ${exerciseDone ? "is-checked" : ""} ${popCls("workout")}"
              data-toggle="workout"
              aria-label="Toggle 45-minute exercise"
              aria-pressed="${exerciseDone}"
              ${disabledAttr}
            >${ICONS.check}</button>
          </div>
        </div>
        <div class="ticker-collapse">
          <div class="ticker-collapse-inner">
            <div class="workout-slots-row">
              ${fixedWorkoutSlots
                .map((tag) => {
                  const active = workoutTypes.some((t) => t.toLowerCase() === tag.toLowerCase());
                  return `<button type="button" class="workout-slot-btn tag-chip-with-icon ${active ? "is-active" : ""}" data-workout-tag="${escapeHtml(tag)}" aria-pressed="${active}" ${disabledAttr}>${renderWorkoutIcon(tag, "xs")}<span>${escapeHtml(tag)}</span></button>`;
                })
                .join("")}
              <button type="button" class="workout-slot-btn is-other-trigger ${appState.customWorkoutOpen ? "is-active" : ""}" id="otherWorkoutBtn" ${disabledAttr}>+ Other</button>
            </div>
            ${
              extraWorkoutTags.length
                ? `<div class="workout-extra-chips">
                    ${extraWorkoutTags
                      .map(
                        (tag) =>
                          `<span class="workout-extra-chip tag-chip-with-icon">${renderWorkoutIcon(tag, "xs")}<span>${escapeHtml(tag)}</span>${
                            !isReadOnly
                              ? `<button type="button" data-remove-custom-workout="${escapeHtml(tag)}" aria-label="Remove ${escapeHtml(tag)}">×</button>`
                              : ""
                          }</span>`
                      )
                      .join("")}
                  </div>`
                : ""
            }
            ${
              showCustomWorkoutRow
                ? `
              <div class="other-drawer">
                <div class="other-drawer-form">
                  <input
                    type="text"
                    class="field-input"
                    id="customWorkoutInput"
                    maxlength="32"
                    placeholder="Replaces slot 4 (e.g. Basketball)"
                    value=""
                    aria-label="Custom workout name"
                  />
                  <button type="button" class="soft-btn custom-workout-save" id="saveCustomWorkoutBtn">Save</button>
                </div>
                <div class="other-suggestions">
                  ${OTHER_WORKOUT_SUGGESTIONS.map(
                    (s) => `<button type="button" class="tag-chip-with-icon" data-suggest-workout="${escapeHtml(s)}">${renderWorkoutIcon(s, "xs")}<span>${escapeHtml(s)}</span></button>`
                  ).join("")}
                </div>
              </div>
            `
                : ""
            }
            <div class="ex-quick-row">
              <div class="ex-quick-steppers">
                <button type="button" class="ctrl-btn" data-workout-min-delta="-5" aria-label="Minus 5 minutes" ${disabledAttr}>−5</button>
                <input
                  type="number"
                  class="ex-min-input tabular"
                  id="workoutMinInput"
                  min="0"
                  max="360"
                  value="${workoutMin}"
                  aria-label="Workout minutes"
                  ${disabledAttr}
                />
                <button type="button" class="ctrl-btn" data-workout-min-delta="5" aria-label="Plus 5 minutes" ${disabledAttr}>+5</button>
                <button type="button" class="ctrl-btn is-accent" data-workout-min-set="45" ${disabledAttr}>45m</button>
              </div>
              <span class="ex-target-note tabular ${workoutMin >= 45 ? "is-met" : ""}" id="workoutMinNote">${
                workoutMin >= 45 ? `${workoutMin} / 45m ✓` : `${workoutMin} / 45m`
              }</span>
            </div>
            <div class="slider-wrap">
              <input
                type="range"
                id="workoutMinSlider"
                class="glass-slider"
                min="0"
                max="120"
                step="1"
                value="${Math.min(120, workoutMin)}"
                style="--pct:${workoutSliderPct}%"
                aria-label="Workout minutes slider"
                ${disabledAttr}
              />
              <div class="snap-ticks-row">
                <button type="button" class="snap-tick-btn is-start" data-workout-min-set="0" ${disabledAttr}>0m</button>
                <button type="button" class="snap-tick-btn is-target" style="left:37.5%" data-workout-min-set="45" ${disabledAttr}>45m min</button>
                <button type="button" class="snap-tick-btn is-end" data-workout-min-set="120" ${disabledAttr}>120m+</button>
              </div>
            </div>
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
              <div class="big-readout tabular" id="pagesReadout">${pagesReadNum}<span>/ 10 pg</span></div>
              <div class="ctrl-group">
                <button type="button" class="ctrl-btn" data-pages-delta="-1" aria-label="Minus 1 page" ${disabledAttr}>−1</button>
                <button type="button" class="ctrl-btn" data-pages-delta="1" aria-label="Plus 1 page" ${disabledAttr}>+1</button>
                <button type="button" class="ctrl-btn is-accent" data-pages-delta="5" aria-label="Plus 5 pages" ${disabledAttr}>+5</button>
                <button type="button" class="ctrl-btn" data-pages-set="10" ${disabledAttr}>10</button>
              </div>
            </div>
            <div class="slider-wrap">
              <input
                type="range"
                id="pagesSlider"
                class="glass-slider"
                min="0"
                max="30"
                step="1"
                value="${Math.min(30, pagesReadNum)}"
                style="--pct:${pagesSliderPct}%"
                aria-label="Pages read slider"
                ${disabledAttr}
              />
              <div class="snap-ticks-row">
                <button type="button" class="snap-tick-btn is-start" data-pages-set="0" ${disabledAttr}>0p</button>
                <button type="button" class="snap-tick-btn is-target" style="left:33.33%" data-pages-set="10" ${disabledAttr}>10p min</button>
                <button type="button" class="snap-tick-btn is-end" data-pages-set="30" ${disabledAttr}>30p+</button>
              </div>
            </div>
            <div class="inline-book-row">
              <span class="book-row-label">Reading</span>
              <input
                type="text"
                class="field-input"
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
              <div class="big-readout tabular" id="waterReadout">${waterLitersNum % 1 === 0 ? waterLitersNum.toFixed(1) : waterLitersNum.toFixed(2)}<span>/ 3.0 L</span></div>
              <div class="ctrl-group">
                <button type="button" class="ctrl-btn" data-water-delta="-0.25" aria-label="Minus 0.25 liters" ${disabledAttr}>−0.25</button>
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
                max="6"
                step="0.25"
                value="${Math.min(6, waterLitersNum)}"
                style="--pct:${waterSliderPct}%"
                aria-label="Water liters slider"
                ${disabledAttr}
              />
              <div class="snap-ticks-row">
                <button type="button" class="snap-tick-btn is-start" data-water-set="0" ${disabledAttr}>0 L</button>
                <button type="button" class="snap-tick-btn is-target" style="left:50%" data-water-set="3" ${disabledAttr}>3 L min</button>
                <button type="button" class="snap-tick-btn is-end" data-water-set="6" ${disabledAttr}>6 L+</button>
              </div>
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
  container.querySelector("#peekProfileBtn")?.addEventListener("click", () => {
    openProfileOverlay(member.id);
  });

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
    appState.selectedDay = getEffectiveActiveDay();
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
      workoutMinutes: 0,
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
      const cur =
        field === "workout"
          ? exerciseDone
          : field === "readDone"
          ? readDone
          : field === "waterDone"
          ? waterDone
          : Boolean(entry[field]);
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
        workout: nextTypes.length > 0 ? true : exerciseDone,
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
        workout: nextTypes.length > 0 ? true : exerciseDone,
        workoutTypes: nextTypes,
        workoutNote: nextTypes.join(" + ").slice(0, 160),
      });
    });
  });

  const commitFourthSlotWorkout = async (rawVal) => {
    const val = String(rawVal || "").trim().slice(0, 32);
    appState.customWorkoutOpen = false;
    if (!val) {
      renderTodayView();
      return;
    }
    const isPinned = PINNED_WORKOUT_TAGS.some((t) => t.toLowerCase() === val.toLowerCase());
    if (!isPinned) {
      try {
        const res = await api(`/api/members/${encodeURIComponent(member.id)}`, {
          method: "PATCH",
          body: JSON.stringify({ fourthWorkoutSlot: val }),
        });
        if (res?.state) appState.data = res.state;
      } catch (err) {
        showToast(err.message);
      }
    }
    const exists = workoutTypes.some((t) => t.toLowerCase() === val.toLowerCase());
    const nextTypes = exists ? workoutTypes : [...workoutTypes, val];
    appState.expandedCards[`${member.id}:${day}:workout`] = true;
    triggerHaptic("light");
    await patchEntry(member.id, day, {
      workout: true,
      workoutTypes: nextTypes,
      workoutNote: nextTypes.join(" + ").slice(0, 160),
    });
  };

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

  container.querySelectorAll("[data-suggest-workout]").forEach((btn) => {
    btn.addEventListener("click", () => commitFourthSlotWorkout(btn.dataset.suggestWorkout));
  });

  const customWorkoutInput = container.querySelector("#customWorkoutInput");
  const saveCustomWorkoutBtn = container.querySelector("#saveCustomWorkoutBtn");
  if (customWorkoutInput) {
    let committingCustom = false;
    const handleSave = () => {
      if (committingCustom) return;
      committingCustom = true;
      commitFourthSlotWorkout(customWorkoutInput.value);
    };
    saveCustomWorkoutBtn?.addEventListener("mousedown", (e) => e.preventDefault());
    saveCustomWorkoutBtn?.addEventListener("click", handleSave);
    customWorkoutInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleSave();
      }
    });
  }

  // Flexible Exercise Duration controls (0–120m snap slider + steppers + direct input)
  const commitWorkoutMin = (raw) => {
    const val = Math.max(0, Math.min(360, Math.round(Number(raw) || 0)));
    appState.expandedCards[`${member.id}:${day}:workout`] = true;
    patchEntry(member.id, day, { workoutMinutes: val });
  };
  container.querySelectorAll("[data-workout-min-delta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      commitWorkoutMin(workoutMin + Number(btn.dataset.workoutMinDelta));
    });
  });
  container.querySelectorAll("[data-workout-min-set]").forEach((btn) => {
    btn.addEventListener("click", () => commitWorkoutMin(btn.dataset.workoutMinSet));
  });
  const workoutMinInput = container.querySelector("#workoutMinInput");
  if (workoutMinInput) {
    workoutMinInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") workoutMinInput.blur();
    });
    workoutMinInput.addEventListener("blur", () => {
      const next = Math.max(0, Math.min(360, Math.round(Number(workoutMinInput.value) || 0)));
      if (next !== workoutMin) commitWorkoutMin(next);
    });
  }
  const workoutMinSlider = container.querySelector("#workoutMinSlider");
  if (workoutMinSlider) {
    workoutMinSlider.addEventListener("input", () => {
      let val = Number(workoutMinSlider.value);
      if (Math.abs(val - 45) <= 3) {
        val = 45;
        workoutMinSlider.value = "45";
      }
      workoutMinSlider.style.setProperty("--pct", `${Math.min(100, Math.round((val / 120) * 100))}%`);
      if (workoutMinInput) workoutMinInput.value = String(val);
      const noteEl = container.querySelector("#workoutMinNote");
      if (noteEl) {
        noteEl.textContent = val >= 45 ? `${val} / 45m ✓` : `${val} / 45m`;
        noteEl.classList.toggle("is-met", val >= 45);
      }
    });
    workoutMinSlider.addEventListener("change", () => {
      let val = Number(workoutMinSlider.value);
      if (Math.abs(val - 45) <= 3) val = 45;
      commitWorkoutMin(val);
    });
  }

  container.querySelectorAll("[data-pages-delta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const delta = Number(btn.dataset.pagesDelta);
      const nextPages = Math.max(0, Math.min(500, (Number(entry.pagesRead) || 0) + delta));
      patchEntry(member.id, day, { pagesRead: nextPages });
    });
  });

  container.querySelectorAll("[data-pages-set]").forEach((btn) => {
    btn.addEventListener("click", () => {
      patchEntry(member.id, day, { pagesRead: Number(btn.dataset.pagesSet) });
    });
  });

  container.querySelectorAll("[data-water-delta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const delta = Number(btn.dataset.waterDelta);
      const nextLiters = Math.max(0, Math.min(6, Math.round(((Number(entry.waterLiters) || 0) + delta) * 100) / 100));
      patchEntry(member.id, day, { waterLiters: nextLiters });
    });
  });

  container.querySelectorAll("[data-water-set]").forEach((btn) => {
    btn.addEventListener("click", () => {
      patchEntry(member.id, day, { waterLiters: Number(btn.dataset.waterSet) });
    });
  });

  // Live interactive magnetic-snap sliders (Pages 0–30, Water 0–6 L step 0.25)
  const pagesSlider = container.querySelector("#pagesSlider");
  if (pagesSlider) {
    pagesSlider.addEventListener("input", () => {
      let val = Number(pagesSlider.value);
      if (Math.abs(val - 10) <= 1) {
        val = 10;
        pagesSlider.value = "10";
      }
      pagesSlider.style.setProperty("--pct", `${Math.min(100, Math.round((val / 30) * 100))}%`);
      const readout = container.querySelector("#pagesReadout");
      if (readout) readout.innerHTML = `${val}<span>/ 10 pg</span>`;
    });
    pagesSlider.addEventListener("change", () => {
      let val = Number(pagesSlider.value);
      if (Math.abs(val - 10) <= 1) val = 10;
      patchEntry(member.id, day, { pagesRead: val });
    });
  }

  const waterSlider = container.querySelector("#waterSlider");
  if (waterSlider) {
    waterSlider.addEventListener("input", () => {
      let val = Math.round(Number(waterSlider.value) * 100) / 100;
      if (Math.abs(val - 3) <= 0.2) {
        val = 3;
        waterSlider.value = "3";
      }
      const sliderPct = Math.min(100, Math.round((val / 6) * 100));
      const fillPct = Math.min(100, Math.round((val / 3) * 100));
      waterSlider.style.setProperty("--pct", `${sliderPct}%`);
      const readout = container.querySelector("#waterReadout");
      if (readout) readout.innerHTML = `${val % 1 === 0 ? val.toFixed(1) : val.toFixed(2)}<span>/ 3.0 L</span>`;
      const liquid = container.querySelector("#waterLiquid");
      if (liquid) liquid.style.height = `${fillPct}%`;
    });
    waterSlider.addEventListener("change", () => {
      let val = Math.round(Number(waterSlider.value) * 100) / 100;
      if (Math.abs(val - 3) <= 0.2) val = 3;
      patchEntry(member.id, day, { waterLiters: val });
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
/* ============================================================
   Rendering — 75 DAYS VIEW (Progress -> Stats -> Leaderboard -> Weeks)
   ============================================================ */

function renderLeaderboardSection(day) {
  const ch = appState.data.challenge;
  const me = findMember(appState.meId);
  const sortMode = appState.crewSort || "today";
  const ranked = appState.data.members
    .map((m) => ({ member: m, stats: computeStatsForMember(m.id, day) }))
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

  return `
    <section class="leaderboard-card glass-card lb-card" aria-label="Crew leaderboard">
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
              <button type="button" class="lb-podium-slot ${isMe ? "is-me" : ""}" data-open-profile="${escapeHtml(m.id)}">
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
          ? `<div class="lb-rows">
              ${restItems
                .map(({ member: m, stats }, idx) => {
                  const rank = podiumItems.length + idx + 1;
                  const isMe = Boolean(me && me.id === m.id);
                  return `
                    <button type="button" class="lb-row ${isMe ? "is-me" : ""}" data-open-profile="${escapeHtml(m.id)}">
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
            </div>`
          : ""
      }
    </section>
  `;
}

function renderCalendarView() {
  const container = document.getElementById("view-calendar");
  const member = findMember(appState.calendarMemberId) || appState.data.members[0];
  const ch = appState.data.challenge;
  const limit = ch.weeklyCheatMealLimit ?? 2;
  const effectiveToday = getEffectiveActiveDay();
  const stats = computeStatsForMember(member.id, effectiveToday);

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
      const stateClass = complete ? "is-complete" : overCheat ? "is-over" : count > 0 ? "is-partial" : "";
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

    ${renderLeaderboardSection(effectiveToday)}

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

  container.querySelectorAll("[data-crew-sort]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.crewSort = btn.dataset.crewSort;
      triggerHaptic("light");
      renderCalendarView();
    });
  });

  container.querySelectorAll("[data-open-profile]").forEach((btn) => {
    btn.addEventListener("click", () => openProfileOverlay(btn.dataset.openProfile));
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
   Shared Workout & Feed Helpers
   ============================================================ */

function formatElapsedClock(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function getDefaultSessionTitle() {
  const hr = new Date().getHours();
  if (hr < 12) return "Morning Training Session";
  if (hr < 17) return "Afternoon Training Session";
  return "Evening Training Session";
}

function getLiveElapsedSeconds(lw) {
  if (!lw) return 0;
  const base = Number(lw.pausedAccumSec) || 0;
  if (lw.paused) return Math.floor(base);
  const runSec = Math.max(0, (Date.now() - (Number(lw.startedAtMs) || Date.now())) / 1000);
  return Math.floor(base + runSec);
}

function buildMemberRecentWorkouts(memberId) {
  const items = [];
  const posts = Array.isArray(appState.data?.feedPosts) ? appState.data.feedPosts : [];
  for (const post of posts) {
    if (post.authorMemberId !== memberId) continue;
    items.push({
      id: post.id,
      kind: "app",
      sourceLabel: "In-App",
      title: post.title,
      day: post.day,
      durationMinutes: post.durationMinutes,
      sub: `${post.tag || "Workout"} · Day ${post.day}`,
      createdAt: post.createdAt,
      post,
    });
  }
  const entries = appState.data?.entries || {};
  for (const [key, entry] of Object.entries(entries)) {
    if (!key.startsWith(`${memberId}:`)) continue;
    const dayNum = Number(key.split(":")[1]) || 1;
    const ws = Array.isArray(entry?.workouts) ? entry.workouts : [];
    for (const w of ws) {
      if (w.source === "manual") continue;
      items.push({
        id: w.id,
        kind: "watch",
        sourceLabel: w.deviceName || "Apple Watch",
        title: w.title || w.activityType || "Watch Workout",
        day: dayNum,
        durationMinutes: Math.round(Number(w.durationMinutes) || 0),
        sub: [
          w.durationMinutes ? `${Math.round(w.durationMinutes)} min` : "",
          w.distanceMiles ? `${Number(w.distanceMiles).toFixed(2)} mi` : "",
          w.activeCalories ? `${Math.round(w.activeCalories)} kcal` : "",
        ]
          .filter(Boolean)
          .join(" · "),
        createdAt: w.startTime || entry.updatedAt || "",
        workout: w,
      });
    }
  }
  items.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
  return items;
}

/* ============================================================
   Rendering — WORKOUTS VIEW (Center Circular Button)
   ============================================================ */

function openExerciseGuideSheet(exerciseOrId) {
  let ex = null;
  if (exerciseOrId && typeof exerciseOrId === "object") {
    ex = exerciseOrId;
  } else {
    const key = String(exerciseOrId || "").trim();
    ex =
      EXERCISE_DATABASE.find((item) => item.id === key) ||
      WORKOUT_ACTIVITY_TYPES.find(
        (a) =>
          a.slug === key.toLowerCase() ||
          a.chip.toLowerCase() === key.toLowerCase() ||
          a.activity.toLowerCase() === key.toLowerCase()
      ) ||
      findDbExercise(key);
  }
  if (!ex) return;
  const isActivity = Boolean(ex.activity && !ex.group);
  const title = isActivity ? ex.activity : ex.name;
  const subtitle = isActivity ? ex.category || "Activity" : `${ex.group || "Strength"} · ${ex.equipment || "Gym"}`;
  const thumbHtml = isActivity
    ? renderWorkoutIcon(ex.slug || ex.chip || title, "lg")
    : ex.kind === "running"
    ? renderWorkoutIcon(ex.iconSlug || ex.name, "lg")
    : renderExerciseThumb(ex.ill || "bench", ex.group || "Chest", "md");
  const pills = [];
  if (ex.group) pills.push(`<span class="btn-chip is-active" style="pointer-events:none;">${escapeHtml(ex.group)}</span>`);
  if (ex.category && isActivity) pills.push(`<span class="btn-chip is-active" style="pointer-events:none;">${escapeHtml(ex.category)}</span>`);
  if (ex.equipment) pills.push(`<span class="btn-chip" style="pointer-events:none;">${escapeHtml(ex.equipment)}</span>`);
  if (ex.target) pills.push(`<span class="btn-chip" style="pointer-events:none;">Target: ${escapeHtml(ex.target)}</span>`);
  if (ex.prev) pills.push(`<span class="btn-chip tabular" style="pointer-events:none;">Prev: ${escapeHtml(ex.prev)}</span>`);

  const html = `
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
      ${thumbHtml}
      <div style="min-width:0;">
        <div style="font-size:17px;font-weight:700;color:var(--ink-1);">${escapeHtml(title)}</div>
        <div style="font-size:13px;color:var(--ink-2);">${escapeHtml(subtitle)}</div>
      </div>
    </div>
    <div class="ex-guide-meta">${pills.join("")}</div>
    <div class="ex-guide-body">${escapeHtml(ex.guide || "Move with control through full range of motion and keep your core braced throughout each rep.")}</div>
  `;
  openSheet(title, subtitle, html);
}

function renderExerciseLibraryRowsHtml(group, query) {
  const q = String(query || "").trim().toLowerCase();
  const filtered = EXERCISE_DATABASE.filter((ex) => {
    if (group && group !== "All" && ex.group !== group) return false;
    if (q && !`${ex.name} ${ex.group} ${ex.equipment} ${ex.target || ""}`.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });
  if (!filtered.length) {
    return `<p style="text-align:center;color:var(--ink-2);font-size:13px;padding:16px 0;">No exercises match "${escapeHtml(query)}".</p>`;
  }
  const shown = q || group !== "All" ? filtered.slice(0, 60) : filtered.slice(0, 24);
  const moreCount = Math.max(0, filtered.length - shown.length);
  return `
    ${shown
      .map(
        (ex) => `
      <button type="button" class="glass-card library-row" data-open-guide="${escapeHtml(ex.id)}">
        <div class="library-row-left">
          ${ex.kind === "running" ? renderWorkoutIcon(ex.iconSlug || ex.name, "sm") : renderExerciseThumb(ex.ill, ex.group, "sm")}
          <div style="min-width:0;">
            <div class="library-row-title">${escapeHtml(ex.name)}</div>
            <div class="library-row-sub">${escapeHtml(ex.group)} · ${escapeHtml(ex.equipment)}</div>
          </div>
        </div>
        <span class="live-ex-info-btn" aria-hidden="true">i</span>
      </button>
    `
      )
      .join("")}
    ${
      moreCount > 0
        ? `<div style="text-align:center;font-size:12px;color:var(--ink-3);padding:4px 0;">Showing ${shown.length} of ${filtered.length} — search or pick a muscle group to narrow.</div>`
        : ""
    }
  `;
}

function renderWorkoutsView() {
  const container = document.getElementById("view-workouts");
  if (!container) return;
  const me = findMember(appState.meId) || appState.data.members[0];
  const activeDay = getEffectiveActiveDay();
  const cat = appState.workoutCat || "all";
  const presets = PRESET_WORKOUTS.filter((p) => cat === "all" || p.catKey === cat);
  const srcFilter = appState.recentSourceFilter || "all";
  const recent = buildMemberRecentWorkouts(me.id).filter(
    (item) => srcFilter === "all" || item.kind === srcFilter
  );
  const allPlans = Array.isArray(appState.data?.trainingPlans) ? appState.data.trainingPlans : [];
  const myPlans = allPlans.filter((p) => p.authorId === me.id);
  const crewPlans = allPlans.filter((p) => p.sharedWithCrew);

  const resumeBanner = appState.liveWorkout
    ? `
      <div class="glass-card workouts-start-card" style="border-color: rgba(46,139,87,0.42);">
        <div class="workouts-start-meta">
          <span style="color:var(--accent-emerald-ink);">ACTIVE SESSION · ${formatElapsedClock(getLiveElapsedSeconds(appState.liveWorkout))}</span>
          <h2 style="font-size:16px;">${escapeHtml(appState.liveWorkout.title || "Training Session")}</h2>
        </div>
        <button type="button" class="btn-finish-live" id="resumeLiveWorkoutBtn">Resume</button>
      </div>
    `
    : "";

  container.innerHTML = `
    <div class="feed-stack">
      <div class="glass-card workouts-start-card">
        <div class="workouts-start-meta">
          <h2 style="font-family:var(--font-serif);font-size:26px;font-weight:700;letter-spacing:-0.02em;">Workouts</h2>
          <span>Day ${activeDay} · 45 min minimum target</span>
        </div>
        <button type="button" class="primary-btn" id="startEmptyWorkoutBtn" style="height:44px;padding:0 18px;">+ Start Workout</button>
      </div>

      ${resumeBanner}

      ${renderTrainingPlansSectionHtml({
        myPlans,
        crewPlans,
        activeTab: appState.planTab,
        currentAuthorId: me.id,
        escapeHtml,
        renderWorkoutIcon,
      })}

      <div>
        <div class="section-subhead">
          <h3>Starter 45-Min Presets</h3>
          <span style="font-size:11.5px;color:var(--ink-3);font-weight:600;">${presets.length} templates</span>
        </div>
        <div class="cat-pills-row">
          ${PRESET_CATEGORIES.map(
            (c) => `<button type="button" class="btn-chip ${cat === c.id ? "is-active" : ""}" data-workout-cat="${c.id}">${escapeHtml(c.label)}</button>`
          ).join("")}
        </div>
        <div class="preset-grid">
          ${presets
            .map(
              (p) => `
                <button type="button" class="glass-card preset-card" data-start-preset="${escapeHtml(p.id)}">
                  <div class="preset-card-top">
                    <span class="feed-tag-pill tag-chip-with-icon" style="--tag-color:${p.accent};">${renderWorkoutIcon(p.iconSlug || p.tag, "xs")}<span>${escapeHtml(p.tag)}</span></span>
                    ${renderWorkoutIcon(p.iconSlug || p.tag, "sm")}
                  </div>
                  <div class="preset-title">${escapeHtml(p.title)}</div>
                  <div class="preset-sub">${escapeHtml(p.subtitle)}</div>
                  <div class="preset-card-footer tabular">
                    <span>${p.exercises.length} ${p.exercises.length === 1 ? "exercise" : "exercises"}</span>
                    <span>Start →</span>
                  </div>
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
        <input
          type="search"
          class="field-input"
          id="libSearchInput"
          placeholder="Search ${EXERCISE_DATABASE.length} exercises or muscle groups..."
          value="${escapeHtml(appState.libQuery || "")}"
          aria-label="Search exercise library"
          style="height:40px;margin-bottom:8px;"
        />
        <div class="cat-pills-row" style="margin-bottom:8px;">
          ${EXERCISE_GROUPS.map(
            (g) => `<button type="button" class="btn-chip ${(appState.libGroup || "All") === g ? "is-active" : ""}" data-lib-group="${escapeHtml(g)}">${escapeHtml(g)}</button>`
          ).join("")}
        </div>
        <div class="library-card-list" id="libResultsList">
          ${renderExerciseLibraryRowsHtml(appState.libGroup || "All", appState.libQuery || "")}
        </div>
      </div>

      <div>
        <div class="section-subhead">
          <h3>Recent Workouts</h3>
        </div>
        <div class="ios-seg" style="margin-bottom:8px;">
          <button type="button" class="${srcFilter === "all" ? "is-active" : ""}" data-recent-filter="all">All</button>
          <button type="button" class="${srcFilter === "app" ? "is-active" : ""}" data-recent-filter="app">In-App</button>
          <button type="button" class="${srcFilter === "watch" ? "is-active" : ""}" data-recent-filter="watch">Apple Watch</button>
        </div>
        ${
          recent.length
            ? `<div class="feed-stack">
                ${recent
                  .slice(0, 12)
                  .map(
                    (item) => `
                  <button type="button" class="glass-card recent-workout-row" data-recent-post="${item.post ? escapeHtml(item.post.id) : ""}" data-recent-day="${item.day}">
                    <div class="recent-workout-left">
                      ${renderWorkoutIcon(item.workout?.iconSlug || item.post?.iconSlug || item.title, "md")}
                      <div style="min-width:0;">
                        <div class="recent-workout-title">${escapeHtml(item.title)}</div>
                        <div class="recent-workout-meta tabular">${escapeHtml(item.sub || `${item.durationMinutes} min`)}</div>
                      </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                      ${item.durationMinutes >= 45 ? `<span class="workout-45-badge">45m+ ✓</span>` : ""}
                      <span class="source-badge ${item.kind === "watch" ? "is-watch" : "is-app"}">${escapeHtml(item.sourceLabel)}</span>
                    </div>
                  </button>
                `
                  )
                  .join("")}
              </div>`
            : `<div class="glass-card empty-state-card">
                <h3>No ${srcFilter === "all" ? "" : srcFilter === "app" ? "in-app " : "Apple Watch "}workouts yet</h3>
                <p>Start a live session above or sync workouts from Apple Watch on iOS.</p>
              </div>`
        }
      </div>
    </div>
  `;

  const bindGuideRows = (root) => {
    root.querySelectorAll("[data-open-guide]").forEach((btn) => {
      btn.addEventListener("click", () => openExerciseGuideSheet(btn.dataset.openGuide));
    });
  };
  bindGuideRows(container);

  container.querySelector("#libSearchInput")?.addEventListener("input", (e) => {
    appState.libQuery = e.target.value;
    const listEl = container.querySelector("#libResultsList");
    if (listEl) {
      listEl.innerHTML = renderExerciseLibraryRowsHtml(appState.libGroup || "All", appState.libQuery);
      bindGuideRows(listEl);
    }
  });
  container.querySelectorAll("[data-lib-group]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.libGroup = btn.dataset.libGroup;
      container.querySelectorAll("[data-lib-group]").forEach((b) => b.classList.toggle("is-active", b === btn));
      const listEl = container.querySelector("#libResultsList");
      if (listEl) {
        listEl.innerHTML = renderExerciseLibraryRowsHtml(appState.libGroup, appState.libQuery);
        bindGuideRows(listEl);
      }
    });
  });

  container.querySelector("#startEmptyWorkoutBtn")?.addEventListener("click", () => startLiveWorkout(null));
  container.querySelector("#resumeLiveWorkoutBtn")?.addEventListener("click", () => {
    renderLiveWorkoutOverlay();
    openLiveWorkoutOverlay();
  });
  container.querySelectorAll("[data-workout-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.workoutCat = btn.dataset.workoutCat;
      renderWorkoutsView();
    });
  });
  container.querySelectorAll("[data-recent-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.recentSourceFilter = btn.dataset.recentFilter;
      renderWorkoutsView();
    });
  });
  container.querySelectorAll("[data-start-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = PRESET_WORKOUTS.find((p) => p.id === btn.dataset.startPreset);
      if (preset) startLiveWorkout(preset);
    });
  });
  container.querySelectorAll("[data-recent-post]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const pid = btn.dataset.recentPost;
      if (pid) {
        openWorkoutDetailSheet(pid);
      } else {
        appState.selectedDay = Number(btn.dataset.recentDay) || activeDay;
        setView("today");
      }
    });
  });

  const plansCtx = buildV1PlansCtx();
  container.querySelectorAll("[data-plan-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.planTab = btn.dataset.planTab === "crew" ? "crew" : "mine";
      renderWorkoutsView();
    });
  });
  container.querySelectorAll("[data-plan-new-btn]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openPlanBuilderSheet({
        existingPlan: null,
        ctx: plansCtx,
        onSave: async (payload) => {
          const res = await api("/api/plans", {
            method: "POST",
            body: JSON.stringify({ ...payload, authorId: me.id }),
          });
          appState.data = res.state;
          appState.planTab = "mine";
          renderWorkoutsView();
          showToast("Training Plan created!");
        },
      });
    });
  });
  container.querySelectorAll("[data-plan-edit-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const plan = allPlans.find((p) => p.id === btn.dataset.planEditId);
      if (!plan) return;
      openPlanBuilderSheet({
        existingPlan: plan,
        ctx: plansCtx,
        onSave: async (payload) => {
          const res = await api(`/api/plans/${encodeURIComponent(plan.id)}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          });
          appState.data = res.state;
          renderWorkoutsView();
          showToast("Training Plan saved");
        },
        onDelete: async (planId) => {
          const res = await api(`/api/plans/${encodeURIComponent(planId)}`, { method: "DELETE" });
          appState.data = res.state;
          renderWorkoutsView();
          showToast("Training Plan deleted");
        },
      });
    });
  });
  container.querySelectorAll("[data-plan-share-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const plan = allPlans.find((p) => p.id === btn.dataset.planShareId);
      if (!plan) return;
      openSharePlanSheet({
        plan,
        ctx: plansCtx,
        isOwner: plan.authorId === me.id,
        onToggleCrewShare: async (planId, nextShared) => {
          const res = await api(`/api/plans/${encodeURIComponent(planId)}`, {
            method: "PATCH",
            body: JSON.stringify({ sharedWithCrew: nextShared }),
          });
          appState.data = res.state;
          renderWorkoutsView();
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
        const res = await api(`/api/plans/import/${encodeURIComponent(shareId)}`, {
          method: "POST",
          body: JSON.stringify({ authorId: me.id }),
        });
        appState.data = res.state;
        appState.planTab = "mine";
        renderWorkoutsView();
        showToast("Saved copy to My Plans!");
      } catch (err) {
        btn.disabled = false;
        showToast(err.message || "Could not copy Training Plan");
      }
    });
  });
  container.querySelectorAll("[data-plan-start-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const plan = allPlans.find((p) => p.id === btn.dataset.planStartId);
      const session = plan?.sessions?.[Number(btn.dataset.planSessionIdx)];
      if (session) startLiveWorkout(buildPresetFromPlanSession(session, plan.title));
    });
  });
}

/* ============================================================
   Live Workout Overlay (Dark Obsidian Gym Mode + 161-Ex Picker)
   ============================================================ */

function openLiveWorkoutOverlay() {
  const el = document.getElementById("liveWorkoutView");
  if (!el) return;
  el.dataset.gymDark = isGymDarkModeEnabled() ? "1" : "0";
  el.classList.remove("hidden");
  lockBodyScroll();
  clearInterval(appState.liveTickTimer);
  appState.liveTickTimer = setInterval(() => {
    if (!appState.liveWorkout || el.classList.contains("hidden")) return;
    const elapsed = getLiveElapsedSeconds(appState.liveWorkout);
    const clockEl = el.querySelector("#liveElapsedClock");
    if (clockEl) clockEl.textContent = formatElapsedClock(elapsed);
    const mins = Math.floor(elapsed / 60);
    const met = elapsed >= 2700;
    const targetEl = el.querySelector("#liveTargetBadge");
    if (targetEl) {
      targetEl.textContent = met ? `${mins} / 45 min · target met ✓` : `${mins} / 45 min (${45 - mins}m left)`;
      targetEl.classList.toggle("is-met", met);
    }
    const fillEl = el.querySelector("#liveMilestoneFill");
    if (fillEl) {
      fillEl.style.width = `${Math.min(100, (elapsed / 2700) * 100).toFixed(1)}%`;
      fillEl.classList.toggle("is-met", met);
    }
    const footEl = el.querySelector("#liveMilestoneStatus");
    if (footEl) {
      footEl.textContent = met ? `${mins} / 45 min ✓` : `${mins} / 45 min`;
      footEl.classList.toggle("is-met", met);
    }
    if (met && !appState.liveMilestoneFired) {
      appState.liveMilestoneFired = true;
      triggerHaptic("success");
      showToast("45-minute target reached! Keep going or tap Finish.", { celebrate: true });
    }
  }, 1000);
}

function closeLiveWorkoutOverlay() {
  const el = document.getElementById("liveWorkoutView");
  if (el) el.classList.add("hidden");
  clearInterval(appState.liveTickTimer);
  appState.liveTickTimer = null;
  stopRestTimer();
  unlockBodyScrollIfNoModals();
}

function stopRestTimer() {
  clearInterval(appState.restTimerId);
  appState.restTimerId = null;
  appState.restTimerSec = 0;
  document.getElementById("liveRestPill")?.remove();
  const mount = document.getElementById("liveRestMount");
  if (mount) mount.innerHTML = "";
}

function renderActiveRestTimer() {
  if (appState.restTimerSec <= 0) return;
  const mount = document.getElementById("liveRestMount");
  const innerHtml = `
    <span style="font-size:11px;font-weight:700;color:var(--ink-2);letter-spacing:0.04em;">REST</span>
    <button type="button" class="ctrl-btn" data-rest-delta="-15" style="height:28px;padding:0 9px;font-size:11.5px;">−15</button>
    <span class="rest-timer-clock tabular" style="font-size:14px;font-weight:700;">${formatElapsedClock(appState.restTimerSec)}</span>
    <button type="button" class="ctrl-btn" data-rest-delta="15" style="height:28px;padding:0 9px;font-size:11.5px;">+15</button>
    <button type="button" class="ctrl-btn" data-rest-skip="1" style="height:28px;padding:0 9px;font-size:11.5px;">Skip</button>
  `;
  let targetEl = null;
  if (mount) {
    document.getElementById("liveRestPill")?.remove();
    mount.innerHTML = `<div class="live-rest-inline" id="liveRestInline">${innerHtml}</div>`;
    targetEl = mount.querySelector("#liveRestInline");
  } else {
    let pill = document.getElementById("liveRestPill");
    if (!pill) {
      pill = document.createElement("div");
      pill.id = "liveRestPill";
      pill.className = "rest-timer-pill";
      document.body.appendChild(pill);
    }
    pill.innerHTML = innerHtml;
    targetEl = pill;
  }
  targetEl?.querySelectorAll("[data-rest-delta]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.restTimerSec = Math.max(0, appState.restTimerSec + Number(btn.dataset.restDelta));
      if (appState.restTimerSec <= 0) stopRestTimer();
      else renderActiveRestTimer();
    });
  });
  targetEl?.querySelector("[data-rest-skip]")?.addEventListener("click", stopRestTimer);
}

function startRestTimer(seconds = 90) {
  stopRestTimer();
  appState.restTimerSec = seconds;
  renderActiveRestTimer();
  appState.restTimerId = setInterval(() => {
    appState.restTimerSec -= 1;
    if (appState.restTimerSec <= 0) {
      stopRestTimer();
      triggerHaptic("success");
      showToast("Rest complete — next set!");
    } else {
      const clock = document.querySelector("#liveRestInline .rest-timer-clock, #liveRestPill .rest-timer-clock");
      if (clock) clock.textContent = formatElapsedClock(appState.restTimerSec);
    }
  }, 1000);
}

function startLiveWorkout(preset = null) {
  const exercises = preset
    ? preset.exercises.map((item) => {
        const db = findDbExercise(item.id);
        return {
          uid: `ex_${Math.random().toString(36).slice(2, 8)}`,
          id: db.id,
          name: db.name,
          group: db.group,
          kind: db.kind,
          ill: db.ill,
          iconSlug: db.iconSlug,
          prev: db.prev,
          sets: item.sets.map((s) =>
            db.kind === "running"
              ? { a: s.dist, b: s.timeMin, done: false }
              : { a: s.weight, b: s.reps, done: false }
          ),
        };
      })
    : [];

  appState.liveMilestoneFired = false;
  appState.liveWorkout = {
    title: preset ? preset.title : getDefaultSessionTitle(),
    iconSlug: preset?.iconSlug || getWorkoutIconSlug(preset?.tag || "strength"),
    startedAtMs: Date.now(),
    pausedAccumSec: 0,
    paused: false,
    day: appState.v2LiveHooks?.day || getEffectiveActiveDay(),
    exercises,
  };
  saveLiveWorkoutToStorage(appState.liveWorkout);
  renderLiveWorkoutOverlay();
  openLiveWorkoutOverlay();
}

function renderLiveWorkoutOverlay() {
  const el = document.getElementById("liveWorkoutView");
  const lw = appState.liveWorkout;
  if (!el || !lw) return;
  el.dataset.gymDark = isGymDarkModeEnabled() ? "1" : "0";
  const elapsed = getLiveElapsedSeconds(lw);
  const mins = Math.floor(elapsed / 60);
  const met = elapsed >= 2700;
  const fillPct = Math.min(100, (elapsed / 2700) * 100).toFixed(1);

  const exCardsHtml = lw.exercises
    .map((ex, exIdx) => {
      const isRun = ex.kind === "running";
      const rowsHtml = ex.sets
        .map((s, sIdx) => {
          const paceStr =
            isRun && Number(s.a) > 0 && Number(s.b) > 0 ? formatPace(Number(s.b), Number(s.a)) : "";
          return `
            <div class="live-set-row ${s.done ? "is-done" : ""}">
              <span class="live-set-idx tabular">${sIdx + 1}</span>
              <span class="live-set-prev tabular">${escapeHtml(ex.prev || "—")}</span>
              <input type="number" step="${isRun ? "0.05" : "2.5"}" class="set-input tabular" data-set-ex="${exIdx}" data-set-idx="${sIdx}" data-set-field="a" value="${s.a}" aria-label="${isRun ? "Miles" : "Pounds"}" />
              <input type="number" step="${isRun ? "0.25" : "1"}" class="set-input tabular" data-set-ex="${exIdx}" data-set-idx="${sIdx}" data-set-field="b" value="${s.b}" aria-label="${isRun ? "Minutes" : "Reps"}" />
              <button type="button" class="set-check-btn ${s.done ? "is-done" : ""}" data-toggle-set-ex="${exIdx}" data-toggle-set-idx="${sIdx}" aria-label="Complete ${isRun ? "split" : "set"}">
                ${ICONS.checkSm}
              </button>
            </div>
            ${paceStr ? `<div class="run-pace-pill tabular">${escapeHtml(paceStr)}</div>` : ""}
          `;
        })
        .join("");

      return `
        <article class="glass-card live-ex-card">
          <div class="detail-ex-head" style="justify-content:space-between;">
            <div style="display:flex;align-items:center;gap:9px;min-width:0;">
              ${isRun ? renderWorkoutIcon(ex.iconSlug || ex.name, "md") : renderExerciseThumb(ex.ill, ex.group, "md")}
              <div style="min-width:0;">
                <div style="font-size:14.5px;font-weight:750;color:var(--ink-1);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(ex.name)}</div>
                <div style="font-size:11.5px;color:var(--ink-2);">${escapeHtml(ex.group)}</div>
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
              <button type="button" class="live-ex-info-btn" data-guide-ex="${escapeHtml(ex.id)}" aria-label="Exercise guide for ${escapeHtml(ex.name)}">i</button>
              <button type="button" class="ctrl-btn" data-remove-ex="${exIdx}" aria-label="Remove exercise" style="height:30px;padding:0 8px;color:var(--accent-danger);">${ICONS.trash}</button>
            </div>
          </div>
          <div class="live-sets-table">
            <div class="live-set-head">
              <span>${isRun ? "SPLIT" : "SET"}</span>
              <span>PREVIOUS</span>
              <span style="text-align:center;">${isRun ? "MI" : "LBS"}</span>
              <span style="text-align:center;">${isRun ? "MIN" : "REPS"}</span>
              <span></span>
            </div>
            ${rowsHtml}
          </div>
          <button type="button" class="soft-btn" data-add-set-ex="${exIdx}" style="height:40px;font-size:13px;width:100%;">+ Add ${isRun ? "Split" : "Set"}</button>
        </article>
      `;
    })
    .join("");

  el.innerHTML = `
    <div class="overlay-inner">
      <div class="overlay-topbar">
        <button type="button" class="ctrl-btn" id="minimizeLiveBtn" style="min-height:40px;">Back</button>
        <span class="overlay-title">Live Workout</span>
        <button type="button" class="btn-finish-live" id="finishLiveBtn" style="min-height:40px;">Finish</button>
      </div>

      <div class="glass-card" style="padding:12px 14px;">
        <input type="text" class="field-input" id="liveTitleInput" maxlength="80" value="${escapeHtml(lw.title)}" aria-label="Workout title" style="font-size:16px;font-weight:750;height:44px;" />
      </div>

      <div class="glass-card live-timer-card" style="flex-direction:column;align-items:stretch;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <div>
            <div class="live-timer-clock tabular" id="liveElapsedClock">${formatElapsedClock(elapsed)}</div>
            <div class="live-target-badge tabular ${met ? "is-met" : ""}" id="liveTargetBadge">${
              met ? `${mins} / 45 min · target met ✓` : `${mins} / 45 min (${45 - mins}m left)`
            }</div>
          </div>
          <div class="row-actions-inline">
            <button type="button" class="ctrl-btn" id="pauseLiveBtn" style="height:42px;padding:0 14px;">
              ${lw.paused ? `${ICONS.play} Resume` : `${ICONS.pause} Pause`}
            </button>
            <button type="button" class="danger-btn" id="cancelLiveBtn" style="height:42px;">Cancel</button>
          </div>
        </div>
        <div class="live-milestone-wrap">
          <div class="live-milestone-track">
            <div class="live-milestone-fill ${met ? "is-met" : ""}" id="liveMilestoneFill" style="width:${fillPct}%;"></div>
          </div>
          <div class="live-milestone-label">
            <span>0m</span>
            <span>45m min target</span>
            <span id="liveMilestoneStatus" class="${met ? "is-met" : ""}">${met ? `${mins} / 45 min ✓` : `${mins} / 45 min`}</span>
          </div>
        </div>
      </div>

      ${
        lw.exercises.length
          ? `<div class="feed-stack">${exCardsHtml}</div>`
          : `<div class="live-empty-stage">
              <div class="glass-card empty-state-card">
                <h3>Blank Session Ready</h3>
                <p>Add any combination of strength lifts or running splits from the ${EXERCISE_DATABASE.length}-exercise library.</p>
              </div>
              <button type="button" class="primary-btn live-add-hero-btn" id="openExercisePickerBtn">+ Add Exercise</button>
            </div>`
      }
    </div>
    <div class="live-sticky-footer">
      <div id="liveRestMount" style="display:flex;justify-content:center;"></div>
      ${
        lw.exercises.length
          ? `<button type="button" class="primary-btn is-full" id="openExercisePickerBtn" style="height:54px;font-size:15.5px;">+ Add Exercise</button>`
          : ""
      }
    </div>
  `;

  if (appState.restTimerSec > 0) renderActiveRestTimer();

  const notifyClose = () => {
    if (appState.v2LiveHooks?.onClose) appState.v2LiveHooks.onClose();
    else renderWorkoutsView();
  };

  el.querySelector("#minimizeLiveBtn")?.addEventListener("click", () => {
    closeLiveWorkoutOverlay();
    notifyClose();
  });
  el.querySelector("#liveTitleInput")?.addEventListener("input", (e) => {
    lw.title = e.target.value;
    saveLiveWorkoutToStorage(lw);
  });
  el.querySelector("#pauseLiveBtn")?.addEventListener("click", () => {
    if (lw.paused) {
      lw.startedAtMs = Date.now();
      lw.paused = false;
    } else {
      lw.pausedAccumSec = getLiveElapsedSeconds(lw);
      lw.paused = true;
    }
    saveLiveWorkoutToStorage(lw);
    renderLiveWorkoutOverlay();
  });
  el.querySelector("#cancelLiveBtn")?.addEventListener("click", () => {
    if (!window.confirm("Discard this active workout?")) return;
    appState.liveWorkout = null;
    appState.v2LiveHooks = null;
    saveLiveWorkoutToStorage(null);
    closeLiveWorkoutOverlay();
    notifyClose();
    showToast("Workout discarded");
  });
  el.querySelector("#finishLiveBtn")?.addEventListener("click", finishLiveWorkout);
  el.querySelector("#openExercisePickerBtn")?.addEventListener("click", openExercisePickerSheet);

  el.querySelectorAll("[data-guide-ex]").forEach((btn) => {
    btn.addEventListener("click", () => openExerciseGuideSheet(btn.dataset.guideEx));
  });

  el.querySelectorAll("[data-set-ex]").forEach((inp) => {
    inp.addEventListener("change", () => {
      const ex = lw.exercises[Number(inp.dataset.setEx)];
      const s = ex?.sets[Number(inp.dataset.setIdx)];
      if (!s) return;
      s[inp.dataset.setField] = Number(inp.value) || 0;
      saveLiveWorkoutToStorage(lw);
      if (ex.kind === "running") renderLiveWorkoutOverlay();
    });
  });

  el.querySelectorAll("[data-toggle-set-ex]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ex = lw.exercises[Number(btn.dataset.toggleSetEx)];
      const s = ex?.sets[Number(btn.dataset.toggleSetIdx)];
      if (!s) return;
      s.done = !s.done;
      saveLiveWorkoutToStorage(lw);
      triggerHaptic("light");
      if (s.done && ex.kind === "strength") startRestTimer(90);
      renderLiveWorkoutOverlay();
    });
  });

  el.querySelectorAll("[data-add-set-ex]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const ex = lw.exercises[Number(btn.dataset.addSetEx)];
      if (!ex) return;
      const last = ex.sets[ex.sets.length - 1];
      ex.sets.push(last ? { a: last.a, b: last.b, done: false } : { a: 0, b: 0, done: false });
      saveLiveWorkoutToStorage(lw);
      renderLiveWorkoutOverlay();
    });
  });

  el.querySelectorAll("[data-remove-ex]").forEach((btn) => {
    btn.addEventListener("click", () => {
      lw.exercises.splice(Number(btn.dataset.removeEx), 1);
      saveLiveWorkoutToStorage(lw);
      renderLiveWorkoutOverlay();
    });
  });
}

function openExercisePickerSheet() {
  appState.pickerSelected = new Set();
  appState.pickerGroup = "All";
  appState.pickerQuery = "";
  renderExercisePickerSheet();
}

function renderExercisePickerSheet() {
  const prevCatRow = document.querySelector("#sheetBody .cat-pills-row");
  const prevCatScrollLeft = prevCatRow ? prevCatRow.scrollLeft : 0;
  const q = appState.pickerQuery.trim().toLowerCase();
  const group = appState.pickerGroup || "All";
  const filtered = EXERCISE_DATABASE.filter((ex) => {
    if (group !== "All" && ex.group !== group) return false;
    if (q && !`${ex.name} ${ex.group} ${ex.equipment}`.toLowerCase().includes(q)) return false;
    return true;
  });
  const count = appState.pickerSelected.size;

  const html = `
    <div class="picker-shell">
      <input type="search" class="field-input" id="pickerSearchInput" placeholder="Search ${EXERCISE_DATABASE.length} exercises..." value="${escapeHtml(appState.pickerQuery)}" aria-label="Search exercises" style="height:40px;flex-shrink:0;" />
      <div class="cat-pills-row" style="flex-shrink:0;padding-bottom:2px;">
        ${EXERCISE_GROUPS.map(
          (g) => `<button type="button" class="btn-chip ${g === group ? "is-active" : ""}" data-picker-group="${escapeHtml(g)}">${escapeHtml(g)}</button>`
        ).join("")}
      </div>
      <div class="picker-list">
        ${
          filtered.length
            ? filtered
                .map((ex) => {
                  const sel = appState.pickerSelected.has(ex.id);
                  return `
                    <button type="button" class="picker-item ${sel ? "is-selected" : ""}" data-pick-ex="${escapeHtml(ex.id)}">
                      <div class="picker-item-left">
                        ${ex.kind === "running" ? renderWorkoutIcon(ex.iconSlug || ex.name, "md") : renderExerciseThumb(ex.ill, ex.group, "md")}
                        <div style="min-width:0;">
                          <div class="picker-item-name">${escapeHtml(ex.name)}</div>
                          <div class="picker-item-sub">${escapeHtml(ex.group)} · ${escapeHtml(ex.equipment)}</div>
                        </div>
                      </div>
                      <span class="picker-check">${ICONS.checkSm}</span>
                    </button>
                  `;
                })
                .join("")
            : `<p style="text-align:center;color:var(--ink-2);font-size:13px;padding:18px 0;">No exercises match "${escapeHtml(appState.pickerQuery)}".</p>`
        }
      </div>
      <div class="picker-footer">
        <button type="button" class="primary-btn is-full" id="confirmPickerAddBtn" ${count === 0 ? "disabled" : ""} style="height:48px;">
          ${count === 0 ? "Select Exercises" : `Add ${count} ${count === 1 ? "Exercise" : "Exercises"}`}
        </button>
      </div>
    </div>
  `;

  openSheet("Add Exercise", `${EXERCISE_DATABASE.length} exercises across all muscle groups`, html, {
    isPicker: true,
    preserveScroll: false,
  });

  const body = document.getElementById("sheetBody");
  const nextCatRow = body.querySelector(".cat-pills-row");
  if (nextCatRow && prevCatScrollLeft > 0) {
    nextCatRow.scrollLeft = prevCatScrollLeft;
  }
  const searchEl = body.querySelector("#pickerSearchInput");
  searchEl?.addEventListener("input", () => {
    appState.pickerQuery = searchEl.value;
    const pos = searchEl.selectionStart || searchEl.value.length;
    renderExercisePickerSheet();
    const nextSearch = document.getElementById("pickerSearchInput");
    if (nextSearch) {
      nextSearch.focus();
      nextSearch.setSelectionRange(pos, pos);
    }
  });
  body.querySelectorAll("[data-picker-group]").forEach((btn) => {
    btn.addEventListener("click", () => {
      appState.pickerGroup = btn.dataset.pickerGroup;
      renderExercisePickerSheet();
    });
  });
  body.querySelectorAll("[data-pick-ex]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.pickEx;
      if (appState.pickerSelected.has(id)) appState.pickerSelected.delete(id);
      else appState.pickerSelected.add(id);
      btn.classList.toggle("is-selected", appState.pickerSelected.has(id));
      const c = appState.pickerSelected.size;
      const confirmBtn = body.querySelector("#confirmPickerAddBtn");
      if (confirmBtn) {
        confirmBtn.disabled = c === 0;
        confirmBtn.textContent = c === 0 ? "Select Exercises" : `Add ${c} ${c === 1 ? "Exercise" : "Exercises"}`;
      }
    });
  });
  body.querySelector("#confirmPickerAddBtn")?.addEventListener("click", () => {
    const lw = appState.liveWorkout;
    if (!lw) return;
    for (const id of appState.pickerSelected) {
      const db = findDbExercise(id);
      lw.exercises.push({
        uid: `ex_${Math.random().toString(36).slice(2, 8)}`,
        id: db.id,
        name: db.name,
        group: db.group,
        kind: db.kind,
        ill: db.ill,
        iconSlug: db.iconSlug,
        prev: db.prev,
        sets: [{ a: db.defaultA, b: db.defaultB, done: false }],
      });
    }
    saveLiveWorkoutToStorage(lw);
    closeSheet();
    renderLiveWorkoutOverlay();
  });
}

function finishLiveWorkout() {
  const lw = appState.liveWorkout;
  const hooks = appState.v2LiveHooks;
  const me = findMember(appState.meId) || appState.data?.members?.[0];
  if (!lw || (!hooks?.onComplete && !me)) return;

  const elapsedSec = getLiveElapsedSeconds(lw);
  const durationMinutes = Math.max(1, Math.round(elapsedSec / 60) || 1);
  let totalVolume = 0;
  let totalMiles = 0;
  let totalRunMin = 0;
  let doneSets = 0;
  const summaryExercises = [];

  for (const ex of lw.exercises) {
    const isRun = ex.kind === "running";
    const activeSets = ex.sets.filter((s) => s.done || Number(s.a) > 0 || Number(s.b) > 0);
    if (!activeSets.length) continue;
    const setsDetail = [];
    let bestLabel = "";
    let bestMetric = -1;

    for (const s of activeSets) {
      const a = Number(s.a) || 0;
      const b = Number(s.b) || 0;
      if (s.done) doneSets += 1;
      if (isRun) {
        totalMiles += a;
        totalRunMin += b;
        const lbl = `${a.toFixed(2).replace(/\.?0+$/, "")} mi · ${b}m`;
        setsDetail.push(lbl);
        if (a > bestMetric) {
          bestMetric = a;
          bestLabel = lbl;
        }
      } else {
        totalVolume += a * b;
        const lbl = `${a}×${b}`;
        setsDetail.push(lbl);
        if (a * b > bestMetric) {
          bestMetric = a * b;
          bestLabel = `${a} lb × ${b}`;
        }
      }
    }
    summaryExercises.push({
      id: ex.id,
      name: ex.name,
      group: ex.group,
      kind: ex.kind,
      best: bestLabel || setsDetail[0] || "",
      setsDetail,
    });
  }

  const hasRun = summaryExercises.some((e) => e.kind === "running");
  const hasStrength = summaryExercises.some((e) => e.kind === "strength");
  const avgPace = totalMiles > 0 && totalRunMin > 0 ? formatPace(totalRunMin, totalMiles) : null;
  const metrics = [{ label: "Duration", val: `${durationMinutes} / 45m` }];
  if (totalMiles > 0) metrics.push({ label: "Dist", val: `${totalMiles.toFixed(2)} mi` });
  if (avgPace) metrics.push({ label: "Pace", val: avgPace });
  if (totalVolume > 0) metrics.push({ label: "Volume", val: `${Math.round(totalVolume).toLocaleString()} lb` });
  if (doneSets > 0) metrics.push({ label: "Sets", val: String(doneSets) });

  const title = String(lw.title || "").trim() || getDefaultSessionTitle();
  const tag = hasRun && hasStrength ? "Hybrid" : hasRun ? "Running" : "Strength";
  const iconSlug = lw.iconSlug || getWorkoutIconSlug(hasRun ? "running" : title || "strength");
  const tagColor = hasRun && !hasStrength ? "#2E8B57" : durationMinutes >= 45 ? "#2E8B57" : "#E05A3A";

  let postToFeed = true;
  const html = `
    <div class="feed-stack">
      <div style="display:flex;align-items:center;gap:12px;">
        ${renderWorkoutIcon(iconSlug, "lg")}
        <div style="min-width:0;flex:1;">
          <div style="font-size:17px;font-weight:700;color:var(--ink-1);">${escapeHtml(title)}</div>
          <div style="display:flex;align-items:center;gap:6px;margin-top:3px;flex-wrap:wrap;">
            <span class="feed-tag-pill" style="--tag-color:${tagColor};">${escapeHtml(tag)}</span>
            ${durationMinutes >= 45 ? `<span class="workout-45-badge">45m+ Goal Met ✓</span>` : `<span class="tabular" style="font-size:12px;color:var(--ink-2);">${durationMinutes} / 45 min</span>`}
          </div>
        </div>
      </div>

      <div class="feed-metrics-bar tabular">
        ${metrics
          .slice(0, 4)
          .map((m) => `<span class="feed-metric-pill"><strong>${escapeHtml(m.val)}</strong><span>${escapeHtml(m.label)}</span></span>`)
          .join("")}
      </div>

      <div class="toggle-line" style="padding:10px 12px;border-radius:14px;background:var(--glass-bg-sub);border:1px solid var(--border-hairline);">
        <span>Post to Crew Feed</span>
        <button type="button" class="ios-switch is-on" id="finishPostFeedSwitch" role="switch" aria-checked="true" aria-label="Post to Crew Feed"><span class="switch-track"></span></button>
      </div>

      <div class="field-group">
        <label class="field-label" for="finishCaptionInput">Caption (optional)</label>
        <input type="text" class="field-input" id="finishCaptionInput" maxlength="240" placeholder="Quick note about this session..." />
      </div>

      <button type="button" class="primary-btn is-full" id="confirmFinishWorkoutBtn" style="height:48px;">Save Workout</button>
    </div>
  `;

  openSheet("Finish Workout", `Day ${lw.day || getEffectiveActiveDay()} Summary`, html);
  const body = document.getElementById("sheetBody");
  body.querySelector("#finishPostFeedSwitch")?.addEventListener("click", (e) => {
    postToFeed = !postToFeed;
    e.currentTarget.classList.toggle("is-on", postToFeed);
    e.currentTarget.setAttribute("aria-checked", String(postToFeed));
  });

  body.querySelector("#confirmFinishWorkoutBtn")?.addEventListener("click", async (e) => {
    const saveBtn = e.currentTarget;
    saveBtn.disabled = true;
    saveBtn.textContent = "Saving...";
    const caption = String(body.querySelector("#finishCaptionInput")?.value || "").trim();
    const payload = {
      day: lw.day || getEffectiveActiveDay(),
      title,
      tag,
      iconSlug,
      tagColor,
      durationMinutes,
      distanceMiles: totalMiles > 0 ? Math.round(totalMiles * 100) / 100 : null,
      avgPace,
      totalVolume: Math.round(totalVolume),
      doneSets,
      metrics: metrics.slice(0, 4),
      exercises: summaryExercises,
      postToFeed,
      caption,
    };

    try {
      if (hooks?.onComplete) {
        await hooks.onComplete(payload);
        appState.liveWorkout = null;
        appState.v2LiveHooks = null;
        saveLiveWorkoutToStorage(null);
        closeSheet();
        closeLiveWorkoutOverlay();
        triggerHaptic("success");
        return;
      }
      const res = await api("/api/workouts/complete", {
        method: "POST",
        body: JSON.stringify({ ...payload, memberId: me.id }),
      });
      if (res?.state) appState.data = res.state;
      appState.liveWorkout = null;
      saveLiveWorkoutToStorage(null);
      closeSheet();
      closeLiveWorkoutOverlay();
      triggerHaptic("success");
      showToast(postToFeed ? "Workout saved & shared to Feed!" : "Workout saved!", { celebrate: durationMinutes >= 45 });
      setView("feed");
    } catch (err) {
      saveBtn.disabled = false;
      saveBtn.textContent = "Save Workout";
      showToast(`Could not save workout: ${err.message}`);
    }
  });
}

/* ============================================================
   Rendering — FEED VIEW (Compact Cards, Thumbs-Up, Likes, Comments)
   ============================================================ */

function renderFeedView() {
  const container = document.getElementById("view-feed");
  if (!container) return;
  const me = findMember(appState.meId) || appState.data.members[0];
  const posts = Array.isArray(appState.data?.feedPosts) ? appState.data.feedPosts : [];

  const cardsHtml = posts.length
    ? posts
        .map((post) => {
          const author = findMember(post.authorMemberId) || { name: "Member", initials: "M", accent: "#E05A3A" };
          const likes = Array.isArray(post.likeMemberIds) ? post.likeMemberIds : [];
          const comments = Array.isArray(post.comments) ? post.comments : [];
          const likedByMe = me && likes.includes(me.id);
          const metrics = Array.isArray(post.metrics) && post.metrics.length
            ? post.metrics
            : [{ label: "Time", val: `${post.durationMinutes}m` }];
          const allEx = Array.isArray(post.exercises) ? post.exercises : [];
          const previewEx = allEx.slice(0, 3);
          const extraCount = Math.max(0, allEx.length - previewEx.length);

          const avatarStackHtml = likes
            .slice(0, 3)
            .map((lid) => {
              const lm = findMember(lid);
              if (!lm) return "";
              return `<span class="avatar-xs" style="background:${escapeHtml(lm.accent)}">${renderAvatarInner(lm)}</span>`;
            })
            .join("");

          return `
            <article class="glass-card feed-card" data-feed-card="${escapeHtml(post.id)}">
              <div class="feed-card-head">
                <button type="button" class="feed-author-btn" data-open-profile="${escapeHtml(author.id)}">
                  <span class="avatar-md" style="background:${escapeHtml(author.accent)}">${renderAvatarInner(author)}</span>
                  <div style="min-width:0;">
                    <div class="feed-author-name">${escapeHtml(author.name)}</div>
                    <div class="feed-author-sub tabular">Day ${post.day} · ${escapeHtml(relativeTime(post.createdAt))}</div>
                  </div>
                </button>
                <span class="feed-tag-pill tag-chip-with-icon" style="--tag-color:${escapeHtml(post.tagColor || "#E05A3A")};">${renderWorkoutIcon(post.iconSlug || post.tag || post.title, "xs")}<span>${escapeHtml(post.tag || "Workout")}</span></span>
              </div>

              <div class="feed-title">${escapeHtml(post.title)}</div>

              <div class="feed-metrics-bar tabular">
                ${metrics
                  .slice(0, 4)
                  .map(
                    (m) => `<span class="feed-metric-pill"><strong>${escapeHtml(m.val)}</strong><span>${escapeHtml(m.label)}</span></span>`
                  )
                  .join("")}
              </div>

              ${
                previewEx.length
                  ? `<div class="feed-ex-list">
                      ${previewEx
                        .map((ex) => {
                          const db = findDbExercise(ex.id);
                          return `
                            <div class="feed-ex-row">
                              <span class="feed-ex-left">
                                ${renderExerciseThumb(db?.ill || "bench", ex.group || db?.group || "Chest", "sm")}
                                <span>${escapeHtml(ex.name)}</span>
                              </span>
                              <span class="feed-ex-best tabular">${escapeHtml(ex.best || "")}</span>
                            </div>
                          `;
                        })
                        .join("")}
                      ${
                        extraCount > 0
                          ? `<button type="button" class="feed-more-pill" data-open-detail="${escapeHtml(post.id)}">+${extraCount} more</button>`
                          : ""
                      }
                    </div>`
                  : ""
              }

              <div class="feed-footer">
                <div class="feed-footer-left">
                  <button
                    type="button"
                    class="thumb-like-btn ${likedByMe ? "is-liked" : ""}"
                    data-like-post="${escapeHtml(post.id)}"
                    aria-label="${likedByMe ? "Remove like" : "Like workout"}"
                    aria-pressed="${Boolean(likedByMe)}"
                  >
                    ${likedByMe ? ICONS.thumbUpSolid : ICONS.thumbUpOutline}
                  </button>
                  ${
                    likes.length
                      ? `<button type="button" class="likes-count-btn tabular" data-open-likes="${escapeHtml(post.id)}" aria-label="View ${likes.length} likes">
                          <span class="avatar-stack">${avatarStackHtml}</span>
                          <span>${likes.length}</span>
                        </button>`
                      : `<span class="tabular" style="font-size:12px;color:var(--ink-3);font-weight:600;">0</span>`
                  }
                </div>
                <button type="button" class="comment-trigger-btn tabular" data-open-comments="${escapeHtml(post.id)}">
                  ${ICONS.comment}
                  <span>${comments.length}</span>
                </button>
              </div>
            </article>
          `;
        })
        .join("")
    : `<div class="glass-card empty-state-card">
        <h3>Your Crew Feed is Ready</h3>
        <p>Finish a workout from the center Dumbbell button to share your lifts, runs, and milestones with the crew.</p>
        <button type="button" class="primary-btn" id="feedStartWorkoutBtn" style="margin-top:4px;height:40px;padding:0 18px;">Start Workout</button>
      </div>`;

  container.innerHTML = `
    <div class="feed-toolbar">
      <h2>Feed</h2>
      <span class="tabular" style="font-size:12px;font-weight:650;color:var(--ink-2);">${posts.length} ${posts.length === 1 ? "workout" : "workouts"}</span>
    </div>
    <div class="feed-stack">${cardsHtml}</div>
  `;

  container.querySelector("#feedStartWorkoutBtn")?.addEventListener("click", () => startLiveWorkout(null));

  container.querySelectorAll("[data-open-profile]").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      openProfileOverlay(btn.dataset.openProfile);
    });
  });

  container.querySelectorAll("[data-like-post]").forEach((btn) => {
    btn.addEventListener("click", async (ev) => {
      ev.stopPropagation();
      if (!me) return;
      const postId = btn.dataset.likePost;
      triggerHaptic("light");
      try {
        const res = await api(`/api/feed/${encodeURIComponent(postId)}/like`, {
          method: "POST",
          body: JSON.stringify({ memberId: me.id }),
        });
        if (res?.state) appState.data = res.state;
        renderFeedView();
      } catch (err) {
        showToast(err.message);
      }
    });
  });

  container.querySelectorAll("[data-open-likes]").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      openLikesSheet(btn.dataset.openLikes);
    });
  });

  container.querySelectorAll("[data-open-comments]").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      openCommentsSheet(btn.dataset.openComments);
    });
  });

  container.querySelectorAll("[data-open-detail]").forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      openWorkoutDetailSheet(btn.dataset.openDetail);
    });
  });

  container.querySelectorAll("[data-feed-card]").forEach((card) => {
    const postId = card.dataset.feedCard;
    card.addEventListener("dblclick", (ev) => {
      if (ev.target.closest("button")) return;
      openWorkoutDetailSheet(postId);
    });
  });
}

function openWorkoutDetailSheet(postId) {
  const post = (appState.data?.feedPosts || []).find((p) => p.id === postId);
  if (!post) return;
  const author = findMember(post.authorMemberId) || { name: "Member", initials: "M", accent: "#E05A3A" };
  const me = findMember(appState.meId);
  const canDelete = Boolean(me && me.id === post.authorMemberId);
  const metrics = Array.isArray(post.metrics) && post.metrics.length
    ? post.metrics
    : [{ label: "Time", val: `${post.durationMinutes}m` }];
  const exercises = Array.isArray(post.exercises) ? post.exercises : [];

  const html = `
    <div class="feed-stack">
      <div class="feed-metrics-bar tabular">
        ${metrics
          .map((m) => `<span class="feed-metric-pill"><strong>${escapeHtml(m.val)}</strong><span>${escapeHtml(m.label)}</span></span>`)
          .join("")}
      </div>
      ${
        exercises.length
          ? exercises
              .map((ex) => {
                const db = findDbExercise(ex.id);
                const sets = Array.isArray(ex.setsDetail) ? ex.setsDetail : [];
                return `
                  <div class="detail-ex-block">
                    <div class="detail-ex-head">
                      ${renderExerciseThumb(db?.ill || "bench", ex.group || db?.group || "Chest", "md")}
                      <div>
                        <div style="font-size:14px;font-weight:750;color:var(--ink-1);">${escapeHtml(ex.name)}</div>
                        <div style="font-size:11.5px;color:var(--ink-2);">${escapeHtml(ex.group || "")}${ex.best ? ` · Best ${escapeHtml(ex.best)}` : ""}</div>
                      </div>
                    </div>
                    ${
                      sets.length
                        ? `<div class="detail-sets-chips tabular">${sets.map((s) => `<span class="detail-set-chip">${escapeHtml(s)}</span>`).join("")}</div>`
                        : ""
                    }
                  </div>
                `;
              })
              .join("")
          : `<p style="font-size:13px;color:var(--ink-2);">No individual exercises recorded for this session.</p>`
      }
      ${
        canDelete
          ? `<button type="button" class="danger-btn" id="deleteFeedPostBtn" style="align-self:flex-start;margin-top:4px;">${ICONS.trash} Delete Workout</button>`
          : ""
      }
    </div>
  `;

  openSheet(post.title, `${author.name} · Day ${post.day} · ${relativeTime(post.createdAt)}`, html);
  document.getElementById("deleteFeedPostBtn")?.addEventListener("click", async () => {
    if (!window.confirm("Delete this workout post from Feed?")) return;
    try {
      const res = await api(`/api/feed/${encodeURIComponent(postId)}`, { method: "DELETE" });
      if (res?.state) appState.data = res.state;
      closeSheet();
      renderFeedView();
      renderWorkoutsView();
      showToast("Workout deleted");
    } catch (err) {
      showToast(err.message);
    }
  });
}

function openLikesSheet(postId) {
  const post = (appState.data?.feedPosts || []).find((p) => p.id === postId);
  if (!post) return;
  const likes = Array.isArray(post.likeMemberIds) ? post.likeMemberIds : [];
  const html = `
    <div class="feed-stack">
      ${
        likes.length
          ? likes
              .map((lid) => {
                const m = findMember(lid);
                if (!m) return "";
                return `
                  <button type="button" class="people-row" data-like-profile="${escapeHtml(m.id)}">
                    <span class="people-row-left">
                      <span class="avatar-md" style="background:${escapeHtml(m.accent)}">${renderAvatarInner(m)}</span>
                      <span>
                        <div class="people-row-name">${escapeHtml(m.name)}</div>
                        <div class="people-row-sub">${escapeHtml(m.currentBook || "Beyond Crew")}</div>
                      </span>
                    </span>
                    ${ICONS.chevronRight}
                  </button>
                `;
              })
              .join("")
          : `<p style="font-size:13px;color:var(--ink-2);text-align:center;padding:12px 0;">No likes yet.</p>`
      }
    </div>
  `;
  openSheet("Likes", `${likes.length} ${likes.length === 1 ? "person" : "people"}`, html);
  document.querySelectorAll("[data-like-profile]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeSheet();
      openProfileOverlay(btn.dataset.likeProfile);
    });
  });
}

function openCommentsSheet(postId) {
  const post = (appState.data?.feedPosts || []).find((p) => p.id === postId);
  if (!post) return;
  const me = findMember(appState.meId) || appState.data.members[0];
  const comments = Array.isArray(post.comments) ? post.comments : [];

  const html = `
    <div class="feed-stack">
      ${
        comments.length
          ? comments
              .map((c) => {
                const a = findMember(c.authorMemberId) || { name: "Member", initials: "M", accent: "#E05A3A" };
                return `
                  <div class="comment-row">
                    <button type="button" data-comment-profile="${escapeHtml(a.id)}" style="flex-shrink:0;">
                      <span class="avatar-sm" style="background:${escapeHtml(a.accent)}">${renderAvatarInner(a)}</span>
                    </button>
                    <div class="comment-body">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                        <button type="button" class="comment-author" data-comment-profile="${escapeHtml(a.id)}">${escapeHtml(a.name)}</button>
                        <span style="font-size:10.5px;color:var(--ink-3);">${escapeHtml(relativeTime(c.createdAt))}</span>
                      </div>
                      <div class="comment-text">${escapeHtml(c.text)}</div>
                    </div>
                  </div>
                `;
              })
              .join("")
          : `<p style="font-size:13px;color:var(--ink-2);text-align:center;padding:10px 0;">No comments yet. Start the thread!</p>`
      }
      <form class="comment-form-row" id="feedCommentForm">
        <input type="text" class="field-input" id="feedCommentInput" maxlength="280" placeholder="Add a comment..." aria-label="Add a comment" />
        <button type="submit" class="primary-btn" style="height:38px;padding:0 14px;">Post</button>
      </form>
    </div>
  `;
  openSheet("Comments", post.title, html);
  const body = document.getElementById("sheetBody");
  body.querySelectorAll("[data-comment-profile]").forEach((btn) => {
    btn.addEventListener("click", () => {
      closeSheet();
      openProfileOverlay(btn.dataset.commentProfile);
    });
  });
  body.querySelector("#feedCommentForm")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const inp = body.querySelector("#feedCommentInput");
    const text = String(inp?.value || "").trim();
    if (!text || !me) return;
    try {
      const res = await api(`/api/feed/${encodeURIComponent(postId)}/comments`, {
        method: "POST",
        body: JSON.stringify({ authorMemberId: me.id, text }),
      });
      if (res?.state) appState.data = res.state;
      renderFeedView();
      openCommentsSheet(postId);
    } catch (err) {
      showToast(err.message);
    }
  });
}

/* ============================================================
   Rendering — PROFILE TAB & CREWMATE OVERLAY
   ============================================================ */

function renderProfileView() {
  const container = document.getElementById("view-profile");
  if (!container) return;
  const me = findMember(appState.meId) || appState.data.members[0];
  if (!me) return;
  const stats = computeStatsForMember(me.id, getEffectiveActiveDay());
  const recent = buildMemberRecentWorkouts(me.id);

  container.innerHTML = `
    <div class="feed-stack">
      <div class="glass-card profile-hero-card">
        <div class="profile-hero-top">
          <div class="avatar-xl" style="background:${escapeHtml(me.accent)}">${renderAvatarInner(me)}</div>
          <div class="profile-hero-info">
            <h2>${escapeHtml(me.name)}</h2>
            <p>${me.currentBook ? `Reading: ${escapeHtml(me.currentBook)}` : "Beyond Founding Crew"}</p>
            <div class="profile-photo-actions" style="margin-top:8px;">
              <label class="ctrl-btn" style="height:30px;cursor:pointer;">
                Upload Photo
                <input type="file" id="profilePhotoInput" accept="image/*" hidden />
              </label>
              ${
                me.avatarDataUrl
                  ? `<button type="button" class="ctrl-btn" id="profileResizePhotoBtn" style="height:30px;">Resize</button>`
                  : ""
              }
            </div>
          </div>
        </div>

        <div class="profile-stat-strip tabular">
          <div class="profile-stat-box"><strong>${stats.perfectDays}</strong><span>Perfect</span></div>
          <div class="profile-stat-box"><strong>${stats.currentStreak}d</strong><span>Streak</span></div>
          <div class="profile-stat-box"><strong>${stats.totalWater}L</strong><span>Water</span></div>
          <div class="profile-stat-box"><strong>${stats.totalPages}</strong><span>Pages</span></div>
        </div>

        <div class="profile-edit-grid">
          <div class="profile-edit-field">
            <label for="profileNameInput">Name</label>
            <input type="text" class="field-input" id="profileNameInput" maxlength="28" value="${escapeHtml(me.name)}" />
          </div>
          <div class="profile-edit-field">
            <label for="profileBookInput">Current Book</label>
            <input type="text" class="field-input" id="profileBookInput" maxlength="80" placeholder="Add book title" value="${escapeHtml(me.currentBook || "")}" />
          </div>
          <div class="profile-edit-field">
            <label>Accent Color</label>
            <div class="swatch-row">
              ${ACCENTS.map(
                (hex) => `<button type="button" class="swatch-dot ${me.accent === hex ? "is-active" : ""}" style="background:${hex}" data-profile-accent="${hex}" aria-label="Color ${hex}"></button>`
              ).join("")}
            </div>
          </div>
        </div>
      </div>

      <div class="glass-card profile-switch-row">
        <div>
          <div style="font-size:14px;font-weight:700;color:var(--ink-1);">Active Crew Member</div>
          <div style="font-size:12px;color:var(--ink-2);">Switch between the 6 friends</div>
        </div>
        <button type="button" class="soft-btn" id="switchMemberBtn" style="height:34px;">Switch Member</button>
      </div>

      <div>
        <div class="section-subhead"><h3>Recent Workouts</h3></div>
        ${
          recent.length
            ? `<div class="feed-stack">
                ${recent
                  .slice(0, 8)
                  .map(
                    (item) => `
                  <button type="button" class="glass-card recent-workout-row" data-prof-post="${item.post ? escapeHtml(item.post.id) : ""}">
                    <div class="recent-workout-left">
                      ${renderWorkoutIcon(item.workout?.iconSlug || item.post?.iconSlug || item.title, "md")}
                      <div>
                        <div class="recent-workout-title">${escapeHtml(item.title)}</div>
                        <div class="recent-workout-meta tabular">${escapeHtml(item.sub || `${item.durationMinutes} min`)}</div>
                      </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                      ${item.durationMinutes >= 45 ? `<span class="workout-45-badge">45m+ ✓</span>` : ""}
                      <span class="source-badge ${item.kind === "watch" ? "is-watch" : "is-app"}">${escapeHtml(item.sourceLabel)}</span>
                    </div>
                  </button>
                `
                  )
                  .join("")}
              </div>`
            : `<div class="glass-card empty-state-card"><p>No workouts logged yet.</p></div>`
        }
      </div>
    </div>
  `;

  container.querySelector("#switchMemberBtn")?.addEventListener("click", () => openIdentitySheet(false));

  const saveProfilePatch = async (patch) => {
    setSaveStatus("saving", "Saving");
    try {
      const res = await api(`/api/members/${encodeURIComponent(me.id)}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      });
      if (res?.state) appState.data = res.state;
      setSaveStatus("saved", "Saved");
      renderHeader();
      renderProfileView();
    } catch (err) {
      setSaveStatus("error", "Error");
      showToast(err.message);
    }
  };

  container.querySelector("#profileNameInput")?.addEventListener("blur", (e) => {
    const val = e.target.value.trim();
    if (val && val !== me.name) saveProfilePatch({ name: val });
  });
  container.querySelector("#profileBookInput")?.addEventListener("blur", (e) => {
    const val = e.target.value.trim();
    if (val !== (me.currentBook || "")) saveProfilePatch({ currentBook: val });
  });
  container.querySelectorAll("[data-profile-accent]").forEach((btn) => {
    btn.addEventListener("click", () => saveProfilePatch({ accent: btn.dataset.profileAccent }));
  });
  container.querySelector("#profilePhotoInput")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    openPhotoCropModal(file, {
      accent: me.accent,
      onApply: (dataUrl) => {
        appState.rawPhotoCache[me.id] = file;
        saveProfilePatch({ avatarDataUrl: dataUrl });
      },
    });
  });
  container.querySelector("#profileResizePhotoBtn")?.addEventListener("click", () => {
    const src = appState.rawPhotoCache[me.id] || me.avatarDataUrl;
    if (!src) return;
    openPhotoCropModal(src, {
      accent: me.accent,
      onApply: (dataUrl) => saveProfilePatch({ avatarDataUrl: dataUrl }),
    });
  });
  container.querySelectorAll("[data-prof-post]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.profPost) openWorkoutDetailSheet(btn.dataset.profPost);
    });
  });
}

function openProfileOverlay(memberId) {
  const member = findMember(memberId);
  const el = document.getElementById("profileOverlay");
  if (!member || !el) return;
  const me = findMember(appState.meId);
  if (me && me.id === member.id) {
    closeProfileOverlay();
    setView("profile");
    return;
  }
  appState.profileOverlayMemberId = member.id;
  const stats = computeStatsForMember(member.id, getEffectiveActiveDay());
  const recent = buildMemberRecentWorkouts(member.id);

  el.innerHTML = `
    <div class="overlay-inner">
      <div class="overlay-topbar">
        <button type="button" class="ctrl-btn" id="closeProfileOverlayBtn">Back</button>
        <span class="overlay-title">${escapeHtml(member.name)}</span>
        <button type="button" class="soft-btn" id="overlayPeekTodayBtn" style="height:32px;font-size:12px;">Peek Today</button>
      </div>

      <div class="glass-card profile-hero-card">
        <div class="profile-hero-top">
          <div class="avatar-xl" style="background:${escapeHtml(member.accent)}">${renderAvatarInner(member)}</div>
          <div class="profile-hero-info">
            <h2>${escapeHtml(member.name)}</h2>
            <p>${member.currentBook ? `Reading: ${escapeHtml(member.currentBook)}` : "Beyond Crew"}</p>
          </div>
        </div>
        <div class="profile-stat-strip tabular">
          <div class="profile-stat-box"><strong>${stats.perfectDays}</strong><span>Perfect</span></div>
          <div class="profile-stat-box"><strong>${stats.currentStreak}d</strong><span>Streak</span></div>
          <div class="profile-stat-box"><strong>${stats.totalWater}L</strong><span>Water</span></div>
          <div class="profile-stat-box"><strong>${stats.totalPages}</strong><span>Pages</span></div>
        </div>
      </div>

      <div>
        <div class="section-subhead"><h3>Recent Workouts</h3></div>
        ${
          recent.length
            ? `<div class="feed-stack">
                ${recent
                  .slice(0, 10)
                  .map(
                    (item) => `
                  <button type="button" class="glass-card recent-workout-row" data-ov-post="${item.post ? escapeHtml(item.post.id) : ""}">
                    <div class="recent-workout-left">
                      ${renderWorkoutIcon(item.workout?.iconSlug || item.post?.iconSlug || item.title, "md")}
                      <div>
                        <div class="recent-workout-title">${escapeHtml(item.title)}</div>
                        <div class="recent-workout-meta tabular">${escapeHtml(item.sub || `${item.durationMinutes} min`)}</div>
                      </div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
                      ${item.durationMinutes >= 45 ? `<span class="workout-45-badge">45m+ ✓</span>` : ""}
                      <span class="source-badge ${item.kind === "watch" ? "is-watch" : "is-app"}">${escapeHtml(item.sourceLabel)}</span>
                    </div>
                  </button>
                `
                  )
                  .join("")}
              </div>`
            : `<div class="glass-card empty-state-card"><p>No workouts logged yet.</p></div>`
        }
      </div>
    </div>
  `;
  lockBodyScroll();
  el.classList.remove("hidden");

  el.querySelector("#closeProfileOverlayBtn")?.addEventListener("click", closeProfileOverlay);
  el.querySelector("#overlayPeekTodayBtn")?.addEventListener("click", () => {
    closeProfileOverlay();
    appState.selectedMemberId = member.id;
    appState.allowEditOther = false;
    setView("today");
  });
  el.querySelectorAll("[data-ov-post]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.ovPost) openWorkoutDetailSheet(btn.dataset.ovPost);
    });
  });
}

function closeProfileOverlay() {
  const el = document.getElementById("profileOverlay");
  if (el) el.classList.add("hidden");
  appState.profileOverlayMemberId = null;
  unlockBodyScrollIfNoModals();
}


/* ============================================================
   Sheets — First-Go Rename Onboarding, Cheer, Settings
   ============================================================ */

function isAnyModalOpen() {
  const sheetOpen = !document.getElementById("sheetBackdrop")?.classList.contains("hidden");
  const cropOpen = !document.getElementById("photoCropBackdrop")?.classList.contains("hidden");
  const gateOpen = !document.getElementById("passcodeGate")?.classList.contains("hidden");
  const profileOpen = !document.getElementById("profileOverlay")?.classList.contains("hidden");
  const liveOpen = !document.getElementById("liveWorkoutView")?.classList.contains("hidden");
  return sheetOpen || cropOpen || gateOpen || profileOpen || liveOpen;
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

function openSheet(title, subtitle, bodyHtml, { preserveScroll = false, onBeforeClose = null, isPicker = false } = {}) {
  const backdrop = document.getElementById("sheetBackdrop");
  const panel = document.getElementById("sheetPanel");
  const sheetBody = document.getElementById("sheetBody");
  const wasHidden = backdrop.classList.contains("hidden");
  const prevScrollTop = preserveScroll && !wasHidden ? sheetBody.scrollTop : 0;

  if (wasHidden) {
    appState.lastSheetTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }
  appState.onSheetBeforeClose = onBeforeClose;

  if (panel) panel.classList.toggle("is-picker", Boolean(isPicker));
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
  document.getElementById("sheetPanel")?.classList.remove("is-picker");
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
      isFirstRun ? "Welcome to Beyond" : "Profile",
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
          maybeOpenPendingSharedPlan();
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
        maybeOpenPendingSharedPlan();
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
  const themePref = getThemePref();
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
          <button type="button" class="${themePref === "light" ? "is-active" : ""}" data-set-theme="light">Light Glass</button>
          <button type="button" class="${themePref === "dark" ? "is-active" : ""}" data-set-theme="dark">Dark Obsidian</button>
          <button type="button" class="${themePref === "system" ? "is-active" : ""}" data-set-theme="system">System</button>
        </div>
        <div class="toggle-line" style="margin-top:8px;">
          <span>Always use Dark Obsidian in Live Workout</span>
          <button
            type="button"
            class="ios-switch ${isGymDarkModeEnabled() ? "is-on" : ""}"
            id="gymDarkSwitch"
            role="switch"
            aria-label="Always use Dark Obsidian in Live Workout"
            aria-checked="${isGymDarkModeEnabled()}"
            style="${isGymDarkModeEnabled() ? "--accent-amber: var(--accent-azure);" : ""}"
          ><span class="switch-track"></span></button>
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

  body.querySelector("#gymDarkSwitch")?.addEventListener("click", (e) => {
    const next = !isGymDarkModeEnabled();
    localStorage.setItem(STORAGE_GYM_DARK_KEY, next ? "1" : "0");
    const sw = e.currentTarget;
    sw.classList.toggle("is-on", next);
    sw.setAttribute("aria-checked", String(next));
    sw.style.setProperty("--accent-amber", next ? "var(--accent-azure)" : "");
    const liveEl = document.getElementById("liveWorkoutView");
    if (liveEl) liveEl.dataset.gymDark = next ? "1" : "0";
    triggerHaptic("light");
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
        accent: member?.accent || "#E05A3A",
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
  if (appState.view === "workouts") renderWorkoutsView();
  if (appState.view === "feed") renderFeedView();
  if (appState.view === "profile") renderProfileView();
}

function bindLiquidGlassTabBar({
  bar = document.querySelector(".tab-bar"),
  thumb = document.getElementById("tabThumb"),
  views = TAB_VIEWS,
  getActiveView = () => appState.view,
  onSelectView = (v) => setView(v),
  isCenterCircleView = (v) => v === "workouts",
} = {}) {
  if (!bar || !thumb) return;
  const buttons = Array.from(bar.querySelectorAll(".tab-btn"));
  if (!buttons.length) return;

  const SCRUB_THRESHOLD_PX = 8;
  const VERTICAL_ABORT_PX = 34;
  const VERTICAL_ABORT_RATIO = 2.2;
  const HAPTIC_THROTTLE_MS = 55;
  const CLICK_SUPPRESS_MS = 450;

  let mode = null; // null | "touch" | "mouse"
  let activeId = null;
  let rafId = null;
  let pendingX = 0;
  let pendingY = 0;
  let barRect = null;
  let btnMetrics = [];
  let dragThumbWidth = 0;
  let startX = 0;
  let startY = 0;
  let startIdx = 0;
  let startTime = 0;
  let lastHoverIdx = 0;
  let didScrub = false;
  let visualDragging = false;
  let lastHapticAt = 0;
  let lastHandledGestureAt = -1000;

  const clamp = (val, min, max) => Math.max(min, Math.min(max, val));

  const findTouchById = (list, id) => {
    if (!list) return null;
    for (let i = 0; i < list.length; i += 1) {
      if (list[i].identifier === id) return list[i];
    }
    return null;
  };

  const measureButtons = () => {
    barRect = bar.getBoundingClientRect();
    btnMetrics = buttons.map((b) => ({
      view: b.dataset.view,
      left: b.offsetLeft,
      width: b.offsetWidth,
      center: b.offsetLeft + b.offsetWidth / 2,
    }));
    const regularBtn = btnMetrics.find((m) => !isCenterCircleView(m.view) && m.width > 0);
    dragThumbWidth = regularBtn ? regularBtn.width : 68;
  };

  const idxForClientX = (clientX, metrics = btnMetrics, rect = barRect) => {
    if (!metrics.length) return 0;
    const localX = clientX - (rect ? rect.left : 0);
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < metrics.length; i += 1) {
      const d = Math.abs(localX - metrics[i].center);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  };

  const setHover = (idx) => {
    buttons.forEach((b, i) => b.classList.toggle("is-hovered", i === idx));
  };

  const clearHover = () => {
    buttons.forEach((b) => b.classList.remove("is-hovered"));
  };

  const maybeTickHaptic = () => {
    const now = performance.now();
    if (now - lastHapticAt >= HAPTIC_THROTTLE_MS) {
      lastHapticAt = now;
      triggerHaptic("light");
    }
  };

  const enterVisualDrag = () => {
    if (visualDragging) return;
    visualDragging = true;
    appState.tabBarDragging = true;
    bar.classList.add("is-dragging");
    thumb.classList.add("is-dragging");
  };

  const detachAllWindowListeners = () => {
    window.removeEventListener("touchmove", onWindowTouchMove);
    window.removeEventListener("touchend", onWindowTouchEnd);
    window.removeEventListener("touchcancel", onWindowTouchCancel);
    window.removeEventListener("pointermove", onWindowMouseMove);
    window.removeEventListener("pointerup", onWindowMouseUp);
    window.removeEventListener("pointercancel", onWindowMouseCancel);
  };

  const resetVisualState = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    mode = null;
    activeId = null;
    didScrub = false;
    visualDragging = false;
    appState.tabBarDragging = false;
    detachAllWindowListeners();
    bar.classList.remove("is-dragging");
    thumb.classList.remove("is-dragging");
    clearHover();
  };

  const finishDrag = (endX, cancelled = false, tapBtn = null) => {
    if (mode === null) return;
    const wasScrub = didScrub;
    const sX = startX;
    const sIdx = startIdx;
    const sTime = startTime;
    const metrics = btnMetrics;
    const rect = barRect;
    const fallbackX = pendingX;
    const finalX = Number.isFinite(endX) ? endX : fallbackX;
    const dx = finalX - sX;
    const effectiveScrub = wasScrub || Math.abs(dx) >= SCRUB_THRESHOLD_PX;
    const elapsed = performance.now() - sTime;

    resetVisualState();
    lastHandledGestureAt = performance.now();

    if (cancelled || !metrics.length) {
      positionTabThumb(null);
      return;
    }

    let targetIdx;
    if (!effectiveScrub && tapBtn?.dataset?.view && views.includes(tapBtn.dataset.view)) {
      targetIdx = views.indexOf(tapBtn.dataset.view);
    } else {
      targetIdx = idxForClientX(finalX, metrics, rect);
    }
    if (effectiveScrub && Math.abs(dx) >= 28 && elapsed < 320 && targetIdx === sIdx) {
      targetIdx = clamp(sIdx + (dx > 0 ? 1 : -1), 0, views.length - 1);
    }

    const nextView = views[targetIdx];
    const currentView = getActiveView();
    if (nextView && nextView !== currentView) {
      triggerHaptic("light");
      onSelectView(nextView);
    } else {
      positionTabThumb(null);
      if (!effectiveScrub && (window.scrollY || 0) > 8) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  };

  const applyFrame = () => {
    rafId = null;
    if (mode === null || !barRect || !btnMetrics.length) return;
    const dx = pendingX - startX;
    const dy = pendingY - startY;

    if (!didScrub) {
      if (Math.abs(dy) > VERTICAL_ABORT_PX && Math.abs(dy) > Math.abs(dx) * VERTICAL_ABORT_RATIO) {
        finishDrag(null, true);
        return;
      }
      if (Math.abs(dx) >= SCRUB_THRESHOLD_PX) {
        didScrub = true;
        enterVisualDrag();
      } else {
        return;
      }
    }

    const hoverIdx = idxForClientX(pendingX);
    const hoverMeta = btnMetrics[hoverIdx];
    if (hoverIdx !== lastHoverIdx) {
      lastHoverIdx = hoverIdx;
      setHover(hoverIdx);
      maybeTickHaptic();
    }

    if (isCenterCircleView(hoverMeta.view)) {
      thumb.classList.add("is-hidden");
    } else {
      const localX = pendingX - barRect.left - dragThumbWidth / 2;
      const firstLeft = btnMetrics[0].left;
      const lastSlot = btnMetrics[btnMetrics.length - 1];
      const lastLeft = lastSlot.left + lastSlot.width - dragThumbWidth;
      const damped =
        localX < firstLeft
          ? firstLeft + (localX - firstLeft) * 0.22
          : localX > lastLeft
          ? lastLeft + (localX - lastLeft) * 0.22
          : localX;
      positionTabThumb(damped, dragThumbWidth);
    }
  };

  const onWindowTouchMove = (ev) => {
    if (mode !== "touch") return;
    const t = findTouchById(ev.touches, activeId);
    if (!t) {
      finishDrag(pendingX, false);
      return;
    }
    pendingX = t.clientX;
    pendingY = t.clientY;
    if (ev.cancelable) ev.preventDefault();
    if (rafId === null) {
      rafId = requestAnimationFrame(applyFrame);
    }
  };

  const onWindowTouchEnd = (ev) => {
    if (mode !== "touch") return;
    const ended = findTouchById(ev.changedTouches, activeId);
    if (ended) {
      finishDrag(ended.clientX, false, !didScrub ? ev.target?.closest?.(".tab-btn") : null);
    } else if (!ev.touches || ev.touches.length === 0) {
      finishDrag(pendingX, false);
    }
  };

  const onWindowTouchCancel = (ev) => {
    if (mode !== "touch") return;
    if (findTouchById(ev.changedTouches, activeId) || !ev.touches || ev.touches.length === 0) {
      finishDrag(null, true);
    }
  };

  const onWindowMouseMove = (ev) => {
    if (mode !== "mouse" || ev.pointerId !== activeId) return;
    if (ev.buttons === 0) {
      finishDrag(ev.clientX, false);
      return;
    }
    pendingX = ev.clientX;
    pendingY = ev.clientY;
    if (rafId === null) {
      rafId = requestAnimationFrame(applyFrame);
    }
  };

  const onWindowMouseUp = (ev) => {
    if (mode !== "mouse" || ev.pointerId !== activeId) return;
    finishDrag(ev.clientX, false, !didScrub ? ev.target?.closest?.(".tab-btn") : null);
  };

  const onWindowMouseCancel = (ev) => {
    if (mode !== "mouse" || ev.pointerId !== activeId) return;
    finishDrag(null, true);
  };

  buttons.forEach((btn) => {
    btn.addEventListener("click", (ev) => {
      if (performance.now() - lastHandledGestureAt < CLICK_SUPPRESS_MS) {
        ev.preventDefault();
        return;
      }
      onSelectView(btn.dataset.view);
    });
  });

  bar.addEventListener(
    "touchstart",
    (ev) => {
      if (ev.touches.length === 1 && mode !== null) {
        resetVisualState();
      }
      if (mode === "touch" && ev.touches.length > 1) return;
      if (mode === "mouse") resetVisualState();

      const touch = ev.touches.length === 1 ? ev.touches[0] : ev.changedTouches[0];
      if (!touch) return;

      measureButtons();
      if (!btnMetrics.length) return;

      mode = "touch";
      activeId = touch.identifier;
      startX = touch.clientX;
      startY = touch.clientY;
      pendingX = touch.clientX;
      pendingY = touch.clientY;
      startIdx = Math.max(0, views.indexOf(getActiveView()));
      startTime = performance.now();
      lastHoverIdx = startIdx;
      didScrub = false;
      visualDragging = false;

      window.addEventListener("touchmove", onWindowTouchMove, { passive: false });
      window.addEventListener("touchend", onWindowTouchEnd, { passive: true });
      window.addEventListener("touchcancel", onWindowTouchCancel, { passive: true });
    },
    { passive: true }
  );

  bar.addEventListener("pointerdown", (ev) => {
    if (ev.pointerType !== "mouse" && ev.pointerType !== "pen") return;
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    if (mode !== null) resetVisualState();

    measureButtons();
    if (!btnMetrics.length) return;

    mode = "mouse";
    activeId = ev.pointerId;
    startX = ev.clientX;
    startY = ev.clientY;
    pendingX = ev.clientX;
    pendingY = ev.clientY;
    startIdx = Math.max(0, views.indexOf(getActiveView()));
    startTime = performance.now();
    lastHoverIdx = startIdx;
    didScrub = false;
    visualDragging = false;

    window.addEventListener("pointermove", onWindowMouseMove);
    window.addEventListener("pointerup", onWindowMouseUp);
    window.addEventListener("pointercancel", onWindowMouseCancel);
  });

  const cancelActiveGesture = () => {
    if (mode !== null) {
      resetVisualState();
      positionTabThumb(null);
    } else {
      positionTabThumb(null);
    }
  };

  window.addEventListener("blur", cancelActiveGesture);
  window.addEventListener("pagehide", cancelActiveGesture);
  window.addEventListener("orientationchange", cancelActiveGesture);
  window.addEventListener("resize", cancelActiveGesture);
  window.visualViewport?.addEventListener("resize", cancelActiveGesture);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && mode !== null) {
      resetVisualState();
      positionTabThumb(null);
    }
  });
}

function bindSharedModalEvents() {
  document.getElementById("sheetCloseBtn")?.addEventListener("click", closeSheet);
  const sheetBackdrop = document.getElementById("sheetBackdrop");
  const sheetBody = document.getElementById("sheetBody");
  sheetBackdrop.addEventListener("click", (e) => {
    if (e.target.id === "sheetBackdrop") closeSheet();
  });

  let sheetLastTouchX = 0;
  let sheetLastTouchY = 0;
  sheetBackdrop.addEventListener(
    "touchstart",
    (e) => {
      if (e.touches.length === 1) {
        sheetLastTouchX = e.touches[0].clientX;
        sheetLastTouchY = e.touches[0].clientY;
      }
    },
    { passive: true }
  );
  sheetBackdrop.addEventListener(
    "touchmove",
    (e) => {
      if (e.touches.length !== 1) return;
      const currentX = e.touches[0].clientX;
      const currentY = e.touches[0].clientY;
      const deltaX = currentX - sheetLastTouchX;
      const deltaY = currentY - sheetLastTouchY;
      sheetLastTouchX = currentX;
      sheetLastTouchY = currentY;

      if (!sheetBody.contains(e.target)) {
        e.preventDefault();
        return;
      }

      const horizScroller = e.target.closest?.(".cat-pills-row, .member-scroller, .plan-days-row, .session-strip");
      if (horizScroller) {
        const canScrollX = horizScroller.scrollWidth - horizScroller.clientWidth > 1;
        if (canScrollX || Math.abs(deltaX) >= Math.abs(deltaY)) {
          return;
        }
      }

      const scroller = e.target.closest?.(".picker-list") || sheetBody;
      const maxScroll = scroller.scrollHeight - scroller.clientHeight;
      if (maxScroll <= 1) {
        e.preventDefault();
        return;
      }
      if ((scroller.scrollTop <= 0 && deltaY > 0) || (scroller.scrollTop >= maxScroll - 1 && deltaY < 0)) {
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
      return;
    }
    const profileEl = document.getElementById("profileOverlay");
    if (profileEl && !profileEl.classList.contains("hidden")) {
      closeProfileOverlay();
      return;
    }
    const liveEl = document.getElementById("liveWorkoutView");
    if (liveEl && !liveEl.classList.contains("hidden")) {
      closeLiveWorkoutOverlay();
    }
  });
}

function bindWebV1Events() {
  bindLiquidGlassTabBar();
  document.getElementById("brandHomeBtn")?.addEventListener("click", () => setView("today"));
  document.getElementById("settingsBtn")?.addEventListener("click", () => openSettingsSheet(false));
  document.getElementById("stickyMiniRing")?.addEventListener("click", () => {
    triggerHaptic("light");
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  const handleWakeCheck = () => {
    checkMidnightRollover();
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
  };
  document.addEventListener("visibilitychange", handleWakeCheck);
  window.addEventListener("focus", checkMidnightRollover);
  window.addEventListener("pageshow", checkMidnightRollover);
}

if ("serviceWorker" in navigator && !isNativeCapacitor()) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  });
}

applyTheme(getThemePref());
bindSharedModalEvents();
if (!isNativeCapacitor()) {
  readInitialUrlState();
  bindPasscodeGate();
  bindWebV1Events();
}
initApp();

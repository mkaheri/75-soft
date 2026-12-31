import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APPLET_CONFIG_PATH = path.resolve(__dirname, "..", "firebase-applet-config.json");
const DEFAULT_FIRESTORE_DATABASE_ID = "seventy-five-soft-db";
const MAX_BATCH_OPS = 400;

function readAppletConfig() {
  try {
    if (!fs.existsSync(APPLET_CONFIG_PATH)) return null;
    const raw = fs.readFileSync(APPLET_CONFIG_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function shouldUseFirestore(options = {}) {
  if (process.env.STORE_BACKEND === "json") return false;
  if (options.firestore) return true;
  if (options.backend === "firestore") return true;
  if (options.backend === "json") return false;
  return Boolean(
    process.env.K_SERVICE ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      process.env.FIRESTORE_EMULATOR_HOST ||
      process.env.USE_FIRESTORE === "1" ||
      process.env.USE_FIRESTORE === "true"
  );
}

function parseEntryKey(key) {
  const str = String(key || "");
  const sep = str.lastIndexOf(":");
  if (sep === -1) return { memberId: str, day: 1 };
  const memberId = str.slice(0, sep);
  const day = Math.trunc(Number(str.slice(sep + 1)) || 1);
  return { memberId, day };
}

function serializeChallenge(challenge, sheetsSync) {
  return {
    version: 1,
    title: challenge.title,
    subtitle: challenge.subtitle,
    startDate: challenge.startDate,
    timeZone: challenge.timeZone || DEFAULT_TIME_ZONE,
    totalDays: challenge.totalDays,
    activeDay: challenge.activeDay,
    autoSyncDay: challenge.autoSyncDay !== false,
    weeklyCheatMealLimit: challenge.weeklyCheatMealLimit,
    sheetsSync: { ...defaultSheetsSync(), ...(sheetsSync || {}) },
    updatedAt: new Date().toISOString(),
  };
}

export const DEFAULT_HABIT_ORDER = ["workout", "noAlcohol", "read", "water", "mindful"];
const HABIT_ORDER_SET = new Set(DEFAULT_HABIT_ORDER);

export function sanitizeHabitOrder(raw) {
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

export function sanitizeFourthWorkoutSlot(raw) {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw).trim().slice(0, 32);
  return cleaned || null;
}

function serializeMember(member, order) {
  return {
    id: member.id,
    name: member.name,
    initials: member.initials,
    accent: member.accent,
    isHost: Boolean(member.isHost),
    avatarDataUrl: member.avatarDataUrl ?? null,
    currentBook: String(member.currentBook || ""),
    habitOrder: sanitizeHabitOrder(member.habitOrder),
    fourthWorkoutSlot: sanitizeFourthWorkoutSlot(member.fourthWorkoutSlot),
    order,
  };
}

function computeLegacyWorkoutMinutes(raw) {
  if (!raw || typeof raw !== "object") return 0;
  if (
    raw.workoutMinutes !== undefined &&
    raw.workoutMinutes !== null &&
    raw.workoutMinutes !== "" &&
    Number.isFinite(Number(raw.workoutMinutes))
  ) {
    return clamp(Math.round(Number(raw.workoutMinutes)), 0, 360);
  }
  if (Array.isArray(raw.workouts) && raw.workouts.length > 0) {
    const sum = raw.workouts.reduce((acc, w) => acc + (Number(w?.durationMinutes) || 0), 0);
    if (sum > 0) return clamp(Math.round(sum), 0, 360);
  }
  return raw.workout ? 45 : 0;
}

function serializeEntry(memberId, day, entry) {
  return {
    ...emptyEntry(),
    ...entry,
    workoutMinutes: computeLegacyWorkoutMinutes(entry),
    memberId,
    day,
  };
}

function serializeCheer(cheer, seq) {
  return {
    id: cheer.id,
    fromMemberId: cheer.fromMemberId,
    toMemberId: cheer.toMemberId,
    day: cheer.day,
    message: cheer.message,
    createdAt: cheer.createdAt,
    seq,
  };
}

function sanitizeFeedPost(raw, fallbackId = `fp_${crypto.randomBytes(4).toString("hex")}`) {
  if (!isPlainObject(raw)) return null;
  const id = sanitizeDocId(raw.id, fallbackId);
  const authorMemberId = String(raw.authorMemberId || "").trim().slice(0, 128);
  const title = String(raw.title || "Training Session").trim().slice(0, 80) || "Training Session";
  const tag = String(raw.tag || "Workout").trim().slice(0, 40) || "Workout";
  const tagColor = /^#[0-9a-fA-F]{6}$/.test(String(raw.tagColor || ""))
    ? String(raw.tagColor)
    : "#007aff";
  const durationMinutes = clamp(Math.round(Number(raw.durationMinutes) || 0), 0, 1440);
  const calRaw = raw.calories != null ? Number(raw.calories) : NaN;
  const distRaw = raw.distanceMiles != null ? Number(raw.distanceMiles) : NaN;
  const volRaw = raw.totalVolume != null ? Number(raw.totalVolume) : NaN;
  const metrics = Array.isArray(raw.metrics)
    ? raw.metrics
        .filter((m) => isPlainObject(m))
        .slice(0, 4)
        .map((m) => ({
          label: String(m.label || "").trim().slice(0, 24),
          val: String(m.val || "").trim().slice(0, 32),
        }))
        .filter((m) => m.label && m.val)
    : [];
  const exercises = Array.isArray(raw.exercises)
    ? raw.exercises
        .filter((ex) => isPlainObject(ex))
        .slice(0, 30)
        .map((ex) => ({
          id: String(ex.id || "").trim().slice(0, 64),
          name: String(ex.name || "Exercise").trim().slice(0, 80),
          group: String(ex.group || "").trim().slice(0, 40),
          kind: ex.kind === "running" ? "running" : "strength",
          best: String(ex.best || "").trim().slice(0, 48),
          setsDetail: Array.isArray(ex.setsDetail)
            ? ex.setsDetail.slice(0, 24).map((s) => String(s || "").trim().slice(0, 48)).filter(Boolean)
            : [],
        }))
    : [];
  const seenLikes = new Set();
  const likeMemberIds = [];
  if (Array.isArray(raw.likeMemberIds)) {
    for (const lid of raw.likeMemberIds) {
      const clean = String(lid || "").trim().slice(0, 128);
      if (!clean || seenLikes.has(clean)) continue;
      seenLikes.add(clean);
      likeMemberIds.push(clean);
      if (likeMemberIds.length >= 100) break;
    }
  }
  const seenComments = new Set();
  const comments = [];
  if (Array.isArray(raw.comments)) {
    for (let i = 0; i < raw.comments.length && comments.length < 100; i += 1) {
      const c = raw.comments[i];
      if (!isPlainObject(c)) continue;
      const text = String(c.text || "").trim().slice(0, 280);
      if (!text) continue;
      let cid = sanitizeDocId(c.id, `fc_${i + 1}`);
      if (seenComments.has(cid)) cid = `fc_${crypto.randomBytes(3).toString("hex")}`;
      seenComments.add(cid);
      comments.push({
        id: cid,
        authorMemberId: String(c.authorMemberId || "").trim().slice(0, 128),
        text,
        createdAt: typeof c.createdAt === "string" ? c.createdAt : new Date().toISOString(),
      });
    }
  }
  return {
    id,
    authorMemberId,
    day: clamp(Math.trunc(Number(raw.day) || 1), 1, TOTAL_DAYS),
    title,
    tag,
    tagColor,
    iconSlug: typeof raw.iconSlug === "string" && raw.iconSlug.trim() ? raw.iconSlug.trim().slice(0, 40) : null,
    durationMinutes,
    calories: Number.isFinite(calRaw) && calRaw >= 0 ? Math.round(Math.min(20000, calRaw)) : null,
    distanceMiles: Number.isFinite(distRaw) && distRaw > 0 ? Math.round(Math.min(500, distRaw) * 100) / 100 : null,
    avgPace: typeof raw.avgPace === "string" && raw.avgPace.trim() ? raw.avgPace.trim().slice(0, 24) : null,
    totalVolume: Number.isFinite(volRaw) && volRaw >= 0 ? Math.round(Math.min(1000000, volRaw)) : null,
    doneSets: clamp(Math.trunc(Number(raw.doneSets) || 0), 0, 500),
    metrics,
    exercises,
    likeMemberIds,
    comments,
    createdAt: typeof raw.createdAt === "string" ? raw.createdAt : new Date().toISOString(),
  };
}

function serializeFeedPost(post, seq) {
  return {
    ...post,
    seq,
  };
}

export const TRAINING_PLAN_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun", "Flex"];
const TRAINING_PLAN_DAY_SET = new Set(TRAINING_PLAN_DAYS);
const PLAN_SHARE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function makePlanShareId(length = 8) {
  const bytes = crypto.randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i += 1) {
    out += PLAN_SHARE_ALPHABET[bytes[i] % PLAN_SHARE_ALPHABET.length];
  }
  return out;
}

export function sanitizeTrainingPlan(raw, defaults = {}) {
  if (!isPlainObject(raw)) return null;
  const fallbackId = defaults.id || `tp_${crypto.randomBytes(5).toString("hex")}`;
  const id = sanitizeDocId(raw.id, fallbackId);
  const rawShareId = String(raw.shareId || defaults.shareId || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  const shareId = rawShareId.length >= 4 && rawShareId.length <= 16 ? rawShareId : makePlanShareId(8);
  const title = String(raw.title || defaults.title || "Training Plan").trim().slice(0, 60) || "Training Plan";
  const subtitle = String(raw.subtitle ?? defaults.subtitle ?? "").trim().slice(0, 140);
  const authorId = String(raw.authorId || defaults.authorId || "").trim().slice(0, 128);
  const authorName = String(raw.authorName || defaults.authorName || "Athlete").trim().slice(0, 32) || "Athlete";
  const rawCrewId = raw.crewId !== undefined ? raw.crewId : defaults.crewId;
  const crewId = rawCrewId ? String(rawCrewId).trim().slice(0, 128) : null;
  const sharedWithCrew =
    raw.sharedWithCrew !== undefined
      ? Boolean(raw.sharedWithCrew)
      : defaults.sharedWithCrew !== undefined
        ? Boolean(defaults.sharedWithCrew)
        : true;

  const rawSessions = Array.isArray(raw.sessions) ? raw.sessions : [];
  const sessions = [];
  for (let i = 0; i < rawSessions.length && sessions.length < 14; i += 1) {
    const s = rawSessions[i];
    if (!isPlainObject(s)) continue;
    const rawDay = String(s.dayOfWeek || "Flex").trim();
    const matchedDay = TRAINING_PLAN_DAYS.find((d) => d.toLowerCase() === rawDay.toLowerCase()) || "Flex";
    const dayOfWeek = TRAINING_PLAN_DAY_SET.has(matchedDay) ? matchedDay : "Flex";
    const sTitle = String(s.title || `Session ${i + 1}`).trim().slice(0, 60) || `Session ${i + 1}`;
    const iconSlug =
      typeof s.iconSlug === "string" && s.iconSlug.trim()
        ? s.iconSlug.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 40) || null
        : null;
    const rawExercises = Array.isArray(s.exercises) ? s.exercises : [];
    const exercises = [];
    for (let j = 0; j < rawExercises.length && exercises.length < 30; j += 1) {
      const ex = rawExercises[j];
      if (!isPlainObject(ex)) continue;
      const exName = String(ex.name || "").trim().slice(0, 80);
      if (!exName) continue;
      exercises.push({
        id: String(ex.id || `ex_${j + 1}`).trim().slice(0, 64) || `ex_${j + 1}`,
        name: exName,
        group: String(ex.group || "Full Body").trim().slice(0, 40) || "Full Body",
        kind: ex.kind === "running" ? "running" : "strength",
        sets: clamp(Math.round(Number(ex.sets) || 3), 1, 20),
        a: String(ex.a ?? "").trim().slice(0, 16),
        b: String(ex.b ?? "").trim().slice(0, 16),
      });
    }
    sessions.push({
      id: sanitizeDocId(s.id, `ps_${crypto.randomBytes(3).toString("hex")}_${i}`),
      dayOfWeek,
      title: sTitle,
      iconSlug,
      exercises,
    });
  }

  const nowIso = new Date().toISOString();
  return {
    id,
    shareId,
    title,
    subtitle,
    authorId,
    authorName,
    crewId,
    sharedWithCrew,
    sessions,
    createdAt: typeof raw.createdAt === "string" && raw.createdAt ? raw.createdAt : defaults.createdAt || nowIso,
    updatedAt: typeof raw.updatedAt === "string" && raw.updatedAt ? raw.updatedAt : nowIso,
  };
}

function serializeTrainingPlan(plan) {
  return { ...plan };
}

export const TOTAL_DAYS = 75;
export const DEFAULT_WEEKLY_CHEAT_LIMIT = 2;
export const DEFAULT_START_DATE = "2026-12-28";
export const DEFAULT_TIME_ZONE = "America/Chicago";
export const DEFAULT_PASSCODE = String(process.env.GROUP_PASSCODE || "1998").trim();
export const MAX_AVATAR_DATA_URL_LEN = 140000;
const AVATAR_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export function isValidTimeZone(tz) {
  try {
    Intl.DateTimeFormat("en-US", { timeZone: String(tz || "") });
    return Boolean(tz);
  } catch {
    return false;
  }
}

export function getDatePartsInTimeZone(now = new Date(), timeZone = DEFAULT_TIME_ZONE) {
  const safeTz = isValidTimeZone(timeZone) ? timeZone : DEFAULT_TIME_ZONE;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const map = {};
  for (const p of parts) {
    if (p.type !== "literal") map[p.type] = Number(p.value);
  }
  return {
    year: map.year,
    month: map.month,
    day: map.day,
    hour: map.hour === 24 ? 0 : map.hour,
    minute: map.minute,
    timeZone: safeTz,
  };
}

export function makeAuthToken(passcode = DEFAULT_PASSCODE) {
  return crypto
    .createHmac("sha256", `75soft-pass-v1:${passcode}`)
    .update("authorized")
    .digest("hex");
}

export function verifyPasscode(input, passcode = DEFAULT_PASSCODE) {
  const a = Buffer.from(String(input ?? "").trim(), "utf8");
  const b = Buffer.from(String(passcode ?? "").trim(), "utf8");
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function isValidAuthToken(token, passcode = DEFAULT_PASSCODE) {
  const expected = Buffer.from(makeAuthToken(passcode), "utf8");
  const got = Buffer.from(String(token ?? ""), "utf8");
  if (got.length !== expected.length) return false;
  return crypto.timingSafeEqual(got, expected);
}

export function sanitizeAvatarDataUrl(value) {
  if (value === null || value === "") return null;
  if (typeof value !== "string") {
    const err = new Error("Avatar must be a base64 image data URL or null");
    err.status = 400;
    throw err;
  }
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > MAX_AVATAR_DATA_URL_LEN) {
    const err = new Error("Profile image is too large (max ~100 KB after compression)");
    err.status = 400;
    throw err;
  }
  if (!AVATAR_DATA_URL_RE.test(trimmed)) {
    const err = new Error("Profile image must be a JPEG, PNG, or WebP data URL");
    err.status = 400;
    throw err;
  }
  return trimmed;
}

export function computeCalendarDay(startDateStr, now = new Date(), timeZone = DEFAULT_TIME_ZONE) {
  const [sy, sm, sd] = String(startDateStr || DEFAULT_START_DATE).split("-").map(Number);
  const startUtc = Date.UTC(sy || 2026, (sm || 12) - 1, sd || 28);
  const tzParts = getDatePartsInTimeZone(now, timeZone);
  const todayUtc = Date.UTC(tzParts.year, tzParts.month - 1, tzParts.day);
  const rawDay = Math.floor((todayUtc - startUtc) / 86400000) + 1;
  const clampedDay = Math.max(1, Math.min(TOTAL_DAYS, rawDay));
  const endDate = new Date(startUtc + (TOTAL_DAYS - 1) * 86400000).toISOString().slice(0, 10);
  return {
    day: clampedDay,
    rawDay,
    daysUntilStart: rawDay < 1 ? 1 - rawDay : 0,
    isBeforeStart: rawDay < 1,
    isAfterEnd: rawDay > TOTAL_DAYS,
    endDate,
    timeZone: tzParts.timeZone,
  };
}

export function defaultSheetsSync() {
  return {
    webhookUrl: "",
    secret: "",
    spreadsheetUrl: "",
    endOfDayTime: "23:59",
    autoSyncEnabled: false,
    lastSyncedDay: null,
    lastSyncedAt: null,
    lastSyncStatus: null,
    lastSyncError: null,
  };
}

export const DEFAULT_ACCENTS = [
  "#007AFF",
  "#FF3B30",
  "#34C759",
  "#FF9500",
  "#5856D6",
  "#AF52DE",
  "#00A3A3",
  "#FF2D55",
];

export function makeInitials(name) {
  const cleaned = String(name || "").trim();
  if (!cleaned) return "?";
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 1).toUpperCase();
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function getWeekNumber(day) {
  const d = Math.max(1, Math.min(TOTAL_DAYS, Math.trunc(Number(day) || 1)));
  return Math.floor((d - 1) / 7) + 1;
}

export function getWeekDayRange(week) {
  const w = Math.max(1, Math.min(Math.ceil(TOTAL_DAYS / 7), Math.trunc(Number(week) || 1)));
  const start = (w - 1) * 7 + 1;
  const end = Math.min(w * 7, TOTAL_DAYS);
  return { start, end };
}

export function sanitizeWorkoutTypes(rawTypes, fallbackNote = "") {
  const source = Array.isArray(rawTypes)
    ? rawTypes
    : typeof fallbackNote === "string" && fallbackNote.trim()
    ? fallbackNote.split(/\s*\+\s*/)
    : [];
  const seen = new Set();
  const out = [];
  for (const item of source) {
    const tag = String(item || "").trim().slice(0, 40);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= 16) break;
  }
  return out;
}

export function sanitizeWorkouts(rawWorkouts) {
  if (!Array.isArray(rawWorkouts)) return [];
  const seenIds = new Set();
  const out = [];
  for (const w of rawWorkouts) {
    if (!w || typeof w !== "object") continue;
    const id = String(w.id || "").trim().slice(0, 80);
    if (id) {
      if (seenIds.has(id)) continue;
      seenIds.add(id);
    }
    const distanceNum = w.distanceMiles != null ? Number(w.distanceMiles) : NaN;
    const calNum = w.activeCalories != null ? Number(w.activeCalories) : NaN;
    const avgHrNum = w.avgHeartRate != null ? Number(w.avgHeartRate) : NaN;
    const maxHrNum = w.maxHeartRate != null ? Number(w.maxHeartRate) : NaN;
    out.push({
      id,
      source: w.source === "manual" ? "manual" : "apple_health",
      activityType: String(w.activityType || w.title || "Workout").trim().slice(0, 48),
      chip: String(w.chip || "Other").trim().slice(0, 40),
      title: String(w.title || w.activityType || "Workout").trim().slice(0, 60),
      startTime: typeof w.startTime === "string" ? w.startTime.slice(0, 40) : "",
      endTime: typeof w.endTime === "string" ? w.endTime.slice(0, 40) : "",
      durationMinutes: Math.max(
        0,
        Math.min(1440, Math.round((Number(w.durationMinutes) || 0) * 10) / 10)
      ),
      distanceMiles:
        Number.isFinite(distanceNum) && distanceNum > 0
          ? Math.round(Math.min(500, distanceNum) * 100) / 100
          : null,
      activeCalories:
        Number.isFinite(calNum) && calNum > 0 ? Math.round(Math.min(20000, calNum)) : null,
      avgHeartRate:
        Number.isFinite(avgHrNum) && avgHrNum > 0 ? Math.round(Math.min(260, avgHrNum)) : null,
      maxHeartRate:
        Number.isFinite(maxHrNum) && maxHrNum > 0 ? Math.round(Math.min(260, maxHrNum)) : null,
      deviceName: String(w.deviceName || "Apple Watch").trim().slice(0, 40),
      iconSlug: typeof w.iconSlug === "string" && w.iconSlug.trim() ? w.iconSlug.trim().slice(0, 40) : null,
    });
    if (out.length >= 12) break;
  }
  out.sort((a, b) => String(a.startTime || "").localeCompare(String(b.startTime || "")));
  return out;
}

export function emptyEntry() {
  return {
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
  };
}

export function entryKey(memberId, day) {
  return `${memberId}:${day}`;
}

export function getEntry(entries, memberId, day) {
  const existing = entries?.[entryKey(memberId, day)];
  if (!existing) return emptyEntry();
  return {
    ...emptyEntry(),
    ...existing,
    workoutMinutes: computeLegacyWorkoutMinutes(existing),
  };
}

export function getWeeklyCheatMeals(entries, memberId, week) {
  const { start, end } = getWeekDayRange(week);
  let count = 0;
  for (let d = start; d <= end; d += 1) {
    if (entries?.[entryKey(memberId, d)]?.cheatMealUsed) {
      count += 1;
    }
  }
  return count;
}

export function getDayTickersCount(entry, weeklyCheatCount = 0, limit = DEFAULT_WEEKLY_CHEAT_LIMIT) {
  if (!entry) return 0;
  let count = 0;
  if (entry.workout || Number(entry.workoutMinutes) >= 45) count += 1;
  if (entry.noAlcohol) count += 1;
  if (entry.readDone || Number(entry.pagesRead) >= 10) count += 1;
  if (entry.waterDone || Number(entry.waterLiters) >= 3) count += 1;
  if (entry.mindfulEating && !(entry.cheatMealUsed && weeklyCheatCount > limit)) count += 1;
  return count;
}

export function isDayComplete(entry, weeklyCheatCount = 0, limit = DEFAULT_WEEKLY_CHEAT_LIMIT) {
  if (!entry) return false;
  const workoutOk = Boolean(entry.workout || Number(entry.workoutMinutes) >= 45);
  const readOk = Boolean(entry.readDone || Number(entry.pagesRead) >= 10);
  const waterOk = Boolean(entry.waterDone || Number(entry.waterLiters) >= 3);
  const cheatOk = !(entry.cheatMealUsed && weeklyCheatCount > limit);
  return Boolean(workoutOk && entry.noAlcohol && readOk && waterOk && entry.mindfulEating && cheatOk);
}

export function computeMemberStats(state, memberId, upToDay = state.challenge.activeDay) {
  const totalDays = state.challenge.totalDays || TOTAL_DAYS;
  const limit = state.challenge.weeklyCheatMealLimit ?? DEFAULT_WEEKLY_CHEAT_LIMIT;
  const day = Math.max(1, Math.min(totalDays, Math.trunc(Number(upToDay) || 1)));
  const week = getWeekNumber(day);
  const weekCheats = getWeeklyCheatMeals(state.entries, memberId, week);
  const todayEntry = getEntry(state.entries, memberId, day);

  let perfectDays = 0;
  let longestStreak = 0;
  let running = 0;
  let totalWorkouts = 0;
  let totalPages = 0;
  let totalWaterLiters = 0;

  const weekCheatCache = new Map();
  const getCheats = (d) => {
    const w = getWeekNumber(d);
    if (!weekCheatCache.has(w)) {
      weekCheatCache.set(w, getWeeklyCheatMeals(state.entries, memberId, w));
    }
    return weekCheatCache.get(w);
  };

  for (let d = 1; d <= totalDays; d += 1) {
    const e = getEntry(state.entries, memberId, d);
    const complete = isDayComplete(e, getCheats(d), limit);
    if (complete) {
      perfectDays += 1;
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
    if (e.workout || Number(e.workoutMinutes) >= 45) totalWorkouts += 1;
    totalPages += Math.max(0, Math.trunc(Number(e.pagesRead) || 0));
    totalWaterLiters += Math.max(0, Number(e.waterLiters) || 0);
  }

  // Current streak ending at `day`, or gracefully ending at `day - 1` if today isn't finished yet.
  let currentStreak = 0;
  const todayDone = isDayComplete(todayEntry, weekCheats, limit);
  let cursor = todayDone ? day : day - 1;
  while (cursor >= 1) {
    const e = getEntry(state.entries, memberId, cursor);
    if (isDayComplete(e, getCheats(cursor), limit)) {
      currentStreak += 1;
      cursor -= 1;
    } else {
      break;
    }
  }

  return {
    day,
    week,
    completedTodayCount: getDayTickersCount(todayEntry, weekCheats, limit),
    isTodayComplete: todayDone,
    perfectDays,
    currentStreak,
    longestStreak,
    weeklyCheatMealsUsed: weekCheats,
    weeklyCheatMealsRemaining: Math.max(0, limit - weekCheats),
    cheatBudgetExceeded: weekCheats > limit,
    totalWorkouts,
    totalPages,
    totalWaterLiters: Math.round(totalWaterLiters * 100) / 100,
  };
}

export function createSeedState() {
  const members = [
    { id: "m_1", name: "You", initials: "Y", accent: "#007AFF", isHost: true, avatarDataUrl: null, currentBook: "", habitOrder: null, fourthWorkoutSlot: null },
    { id: "m_2", name: "Friend 1", initials: "F1", accent: "#FF3B30", isHost: false, avatarDataUrl: null, currentBook: "", habitOrder: null, fourthWorkoutSlot: null },
    { id: "m_3", name: "Friend 2", initials: "F2", accent: "#34C759", isHost: false, avatarDataUrl: null, currentBook: "", habitOrder: null, fourthWorkoutSlot: null },
    { id: "m_4", name: "Friend 3", initials: "F3", accent: "#FF9500", isHost: false, avatarDataUrl: null, currentBook: "", habitOrder: null, fourthWorkoutSlot: null },
    { id: "m_5", name: "Friend 4", initials: "F4", accent: "#5856D6", isHost: false, avatarDataUrl: null, currentBook: "", habitOrder: null, fourthWorkoutSlot: null },
    { id: "m_6", name: "Friend 5", initials: "F5", accent: "#AF52DE", isHost: false, avatarDataUrl: null, currentBook: "", habitOrder: null, fourthWorkoutSlot: null },
  ];

  return {
    version: 1,
    challenge: {
      title: "75 Soft",
      subtitle: "New Year Reset",
      startDate: DEFAULT_START_DATE,
      timeZone: DEFAULT_TIME_ZONE,
      totalDays: TOTAL_DAYS,
      activeDay: 1,
      autoSyncDay: true,
      weeklyCheatMealLimit: DEFAULT_WEEKLY_CHEAT_LIMIT,
    },
    members,
    entries: {},
    cheers: [],
    feedPosts: [],
    trainingPlans: [],
    sheetsSync: defaultSheetsSync(),
  };
}

function clamp(num, min, max) {
  return Math.min(max, Math.max(min, num));
}

function isValidIsoDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
}

const DATABASE_ID_RE = /^(\(default\)|[a-z][a-z0-9-]{2,61}[a-z0-9])$/;

function isPlainObject(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function sanitizeDocId(rawId, fallbackId) {
  const cleaned = String(rawId ?? "").trim();
  if (!cleaned || cleaned.includes("/") || cleaned.length > 128) return fallbackId;
  return cleaned;
}

export class ChallengeStore {
  #initPromise = null;
  #mutex = Promise.resolve();
  #pendingOps = null;
  #cheerSeq = 0;
  #postSeq = 0;
  #postSeqById = new Map();

  constructor(filePath = path.resolve(process.cwd(), "data/store.json"), options = {}) {
    this.filePath = filePath;
    this.options = options;
    const appletConfig = readAppletConfig();
    const envDatabaseId = String(process.env.FIRESTORE_DATABASE_ID || "").trim();
    const envProjectId = String(
      process.env.GOOGLE_CLOUD_PROJECT || process.env.GCLOUD_PROJECT || ""
    ).trim();
    this.databaseId = String(
      options.databaseId ||
        envDatabaseId ||
        appletConfig?.firestoreDatabaseId ||
        DEFAULT_FIRESTORE_DATABASE_ID
    ).trim();
    this.projectId =
      String(options.projectId || envProjectId || appletConfig?.projectId || "").trim() ||
      undefined;
    this.db = options.firestore || null;
    this.backend = shouldUseFirestore(options) ? "firestore" : "json";

    if (
      Boolean(process.env.K_SERVICE) &&
      this.backend !== "firestore" &&
      process.env.ALLOW_EPHEMERAL_JSON_ON_CLOUD_RUN !== "1"
    ) {
      throw new Error(
        "Refusing to start on Cloud Run with ephemeral JSON storage; unset STORE_BACKEND=json or set ALLOW_EPHEMERAL_JSON_ON_CLOUD_RUN=1"
      );
    }

    if (this.backend === "firestore" && !DATABASE_ID_RE.test(this.databaseId)) {
      throw new Error(
        `Invalid FIRESTORE_DATABASE_ID "${this.databaseId}". Expected "(default)" or a valid lowercase Firestore database ID.`
      );
    }

    if (this.backend === "json") {
      this.state = this.#load();
    } else {
      this.state = createSeedState();
    }
  }

  describeBackend() {
    if (this.backend === "firestore") {
      return `firestore (${this.databaseId})`;
    }
    return this.filePath;
  }

  async init() {
    if (this.backend !== "firestore") return this;
    if (!this.#initPromise) {
      this.#initPromise = this.#initFirestore().catch((err) => {
        this.#initPromise = null;
        throw err;
      });
    }
    await this.#initPromise;
    return this;
  }

  async ready() {
    if (this.backend !== "firestore") return;
    await this.init();
  }

  async #initFirestore() {
    if (!this.db) {
      const [{ initializeApp, getApps }, { getFirestore }] = await Promise.all([
        import("firebase-admin/app"),
        import("firebase-admin/firestore"),
      ]);
      const app = getApps().length
        ? getApps()[0]
        : initializeApp(this.projectId ? { projectId: this.projectId } : undefined);
      this.db = getFirestore(app, this.databaseId);
    }

    const [challengeSnap, membersSnap, entriesSnap, cheersSnap, feedPostsSnap, trainingPlansSnap] = await Promise.all([
      this.db.collection("challenges").doc("default").get(),
      this.db.collection("members").get(),
      this.db.collection("entries").get(),
      this.db.collection("cheers").get(),
      this.db.collection("feedPosts").get(),
      this.db.collection("trainingPlans").get(),
    ]);

    if (
      !challengeSnap.exists &&
      membersSnap.empty &&
      entriesSnap.empty &&
      cheersSnap.empty &&
      feedPostsSnap.empty
    ) {
      const seed = createSeedState();
      await this.#replaceAllInFirestore(seed);
      this.state = seed;
      this.#cheerSeq = seed.cheers.length;
      this.#postSeq = 0;
      this.#postSeqById = new Map();
      return;
    }

    const challengeData = challengeSnap.exists ? challengeSnap.data() || {} : {};
    const {
      version: _v,
      updatedAt: _u,
      sheetsSync: rawSheetsSync,
      ...challengeFields
    } = challengeData;

    const members = membersSnap.docs
      .map((doc) => ({ id: doc.id, ...(doc.data() || {}) }))
      .sort((a, b) => {
        const oa = Number.isFinite(Number(a.order)) ? Number(a.order) : Number.MAX_SAFE_INTEGER;
        const ob = Number.isFinite(Number(b.order)) ? Number(b.order) : Number.MAX_SAFE_INTEGER;
        if (oa !== ob) return oa - ob;
        return String(a.id).localeCompare(String(b.id));
      })
      .map(({ order: _order, ...rest }) => rest);

    const entries = {};
    for (const doc of entriesSnap.docs) {
      const raw = doc.data() || {};
      const key =
        raw.memberId !== undefined && raw.day !== undefined
          ? entryKey(raw.memberId, raw.day)
          : doc.id;
      const { memberId: _m, day: _d, ...rest } = raw;
      entries[key] = { ...emptyEntry(), ...rest, workoutMinutes: computeLegacyWorkoutMinutes(rest) };
    }

    let maxSeq = 0;
    const rawCheers = cheersSnap.docs.map((doc) => {
      const data = doc.data() || {};
      const seqNum = Number.isFinite(Number(data.seq)) ? Number(data.seq) : null;
      if (seqNum !== null && seqNum > maxSeq) maxSeq = seqNum;
      return { id: doc.id, ...data, _seq: seqNum };
    });

    rawCheers.sort((a, b) => {
      if (a._seq !== null && b._seq !== null && a._seq !== b._seq) {
        return b._seq - a._seq;
      }
      if (a._seq !== null && b._seq === null) return -1;
      if (a._seq === null && b._seq !== null) return 1;
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });

    const cheers = rawCheers.map(({ _seq: _ignoredSeq, seq: _s, ...rest }) => rest);
    this.#cheerSeq = maxSeq > 0 ? maxSeq : cheers.length;

    let maxPostSeq = 0;
    const rawPosts = feedPostsSnap.docs.map((doc) => {
      const data = doc.data() || {};
      const seqNum = Number.isFinite(Number(data.seq)) ? Number(data.seq) : null;
      if (seqNum !== null && seqNum > maxPostSeq) maxPostSeq = seqNum;
      return { id: doc.id, ...data, _seq: seqNum };
    });

    rawPosts.sort((a, b) => {
      if (a._seq !== null && b._seq !== null && a._seq !== b._seq) {
        return b._seq - a._seq;
      }
      if (a._seq !== null && b._seq === null) return -1;
      if (a._seq === null && b._seq !== null) return 1;
      return String(b.createdAt || "").localeCompare(String(a.createdAt || ""));
    });

    this.#postSeqById = new Map();
    const feedPosts = rawPosts.map(({ _seq: _ignoredSeq, seq: _s, ...rest }) => rest);
    rawPosts.forEach((p, idx) => {
      const resolved = p._seq !== null ? p._seq : feedPosts.length - idx;
      this.#postSeqById.set(String(p.id), resolved);
    });
    this.#postSeq = maxPostSeq > 0 ? maxPostSeq : feedPosts.length;

    const trainingPlans = trainingPlansSnap.docs
      .map((doc) => sanitizeTrainingPlan({ id: doc.id, ...(doc.data() || {}) }))
      .filter(Boolean)
      .sort((a, b) => String(b.updatedAt || b.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || "")));

    this.state = this.#normalizeState({
      version: 1,
      challenge: challengeFields,
      members,
      entries,
      cheers,
      feedPosts,
      trainingPlans,
      sheetsSync: rawSheetsSync,
    });

    if (!challengeSnap.exists) {
      await this.db
        .collection("challenges")
        .doc("default")
        .set(serializeChallenge(this.state.challenge, this.state.sheetsSync));
    }
  }

  async mutate(fn) {
    if (this.backend !== "firestore") {
      return fn();
    }
    await this.init();

    const run = async () => {
      const prevState = structuredClone(this.state);
      const prevSeq = this.#cheerSeq;
      const prevPostSeq = this.#postSeq;
      const prevPostSeqById = new Map(this.#postSeqById);
      const ops = [];
      this.#pendingOps = ops;
      try {
        const result = fn();
        this.#pendingOps = null;
        if (ops.length > 0) {
          await this.#commitOps(ops);
        }
        return result;
      } catch (err) {
        this.#pendingOps = null;
        this.state = prevState;
        this.#cheerSeq = prevSeq;
        this.#postSeq = prevPostSeq;
        this.#postSeqById = prevPostSeqById;
        throw err;
      }
    };

    const nextTask = this.#mutex.then(run, run);
    this.#mutex = nextTask.catch(() => {});
    return nextTask;
  }

  #queueOp(op) {
    if (this.backend !== "firestore") return;
    if (!this.#pendingOps) {
      throw new Error("Firestore mutations must be executed via store.mutate(...)");
    }
    this.#pendingOps.push(op);
  }

  async #commitBatchOps(writeOps) {
    if (writeOps.length === 0) return;
    if (writeOps.length === 1) {
      const op = writeOps[0];
      const ref = this.db.collection(op.collection).doc(op.id);
      if (op.type === "set") {
        await ref.set(op.data);
      } else {
        await ref.delete();
      }
      return;
    }

    for (let i = 0; i < writeOps.length; i += MAX_BATCH_OPS) {
      const chunk = writeOps.slice(i, i + MAX_BATCH_OPS);
      const batch = this.db.batch();
      for (const op of chunk) {
        const ref = this.db.collection(op.collection).doc(op.id);
        if (op.type === "set") {
          batch.set(ref, op.data);
        } else {
          batch.delete(ref);
        }
      }
      await batch.commit();
    }
  }

  async #replaceAllInFirestore(nextState) {
    const [existingMembers, existingEntries, existingCheers, existingPosts, existingPlans] = await Promise.all([
      this.db.collection("members").get(),
      this.db.collection("entries").get(),
      this.db.collection("cheers").get(),
      this.db.collection("feedPosts").get(),
      this.db.collection("trainingPlans").get(),
    ]);

    const keepMemberIds = new Set(nextState.members.map((m) => String(m.id)));
    const keepEntryIds = new Set(Object.keys(nextState.entries));
    const keepCheerIds = new Set(nextState.cheers.map((c) => String(c.id)));
    const keepPostIds = new Set((nextState.feedPosts || []).map((p) => String(p.id)));
    const keepPlanIds = new Set((nextState.trainingPlans || []).map((p) => String(p.id)));

    const writeOps = [];

    for (const doc of existingMembers.docs) {
      if (!keepMemberIds.has(doc.id)) {
        writeOps.push({ type: "delete", collection: "members", id: doc.id });
      }
    }
    for (const doc of existingEntries.docs) {
      if (!keepEntryIds.has(doc.id)) {
        writeOps.push({ type: "delete", collection: "entries", id: doc.id });
      }
    }
    for (const doc of existingCheers.docs) {
      if (!keepCheerIds.has(doc.id)) {
        writeOps.push({ type: "delete", collection: "cheers", id: doc.id });
      }
    }
    for (const doc of existingPosts.docs) {
      if (!keepPostIds.has(doc.id)) {
        writeOps.push({ type: "delete", collection: "feedPosts", id: doc.id });
      }
    }
    for (const doc of existingPlans.docs) {
      if (!keepPlanIds.has(doc.id)) {
        writeOps.push({ type: "delete", collection: "trainingPlans", id: doc.id });
      }
    }

    writeOps.push({
      type: "set",
      collection: "challenges",
      id: "default",
      data: serializeChallenge(nextState.challenge, nextState.sheetsSync),
    });

    nextState.members.forEach((member, idx) => {
      writeOps.push({
        type: "set",
        collection: "members",
        id: String(member.id),
        data: serializeMember(member, idx),
      });
    });

    for (const [key, entry] of Object.entries(nextState.entries)) {
      const { memberId, day } = parseEntryKey(key);
      writeOps.push({
        type: "set",
        collection: "entries",
        id: key,
        data: serializeEntry(memberId, day, entry),
      });
    }

    const totalCheers = nextState.cheers.length;
    nextState.cheers.forEach((cheer, idx) => {
      writeOps.push({
        type: "set",
        collection: "cheers",
        id: String(cheer.id),
        data: serializeCheer(cheer, totalCheers - idx),
      });
    });

    const posts = nextState.feedPosts || [];
    posts.forEach((post, idx) => {
      writeOps.push({
        type: "set",
        collection: "feedPosts",
        id: String(post.id),
        data: serializeFeedPost(post, posts.length - idx),
      });
    });

    const plans = nextState.trainingPlans || [];
    plans.forEach((plan) => {
      writeOps.push({
        type: "set",
        collection: "trainingPlans",
        id: String(plan.id),
        data: serializeTrainingPlan(plan),
      });
    });

    await this.#commitBatchOps(writeOps);
  }

  async #commitOps(ops) {
    let lastReplaceIndex = -1;
    for (let i = 0; i < ops.length; i += 1) {
      if (ops[i].type === "replaceAll") lastReplaceIndex = i;
    }

    if (lastReplaceIndex !== -1) {
      await this.#replaceAllInFirestore(ops[lastReplaceIndex].state);
      const trailing = ops.slice(lastReplaceIndex + 1).filter((op) => op.type !== "replaceAll");
      await this.#commitBatchOps(trailing);
      return;
    }

    await this.#commitBatchOps(ops);
  }

  #load() {
    if (fs.existsSync(this.filePath)) {
      const raw = fs.readFileSync(this.filePath, "utf8");
      const parsed = JSON.parse(raw);
      return this.#normalizeState(parsed);
    }
    const seed = createSeedState();
    this.#save(seed);
    return seed;
  }

  #normalizeState(raw) {
    const fallback = createSeedState();
    if (!isPlainObject(raw)) return fallback;
    const rawChallenge = isPlainObject(raw.challenge) ? raw.challenge : {};
    const challenge = {
      ...fallback.challenge,
      ...rawChallenge,
    };
    const title = String(rawChallenge.title ?? fallback.challenge.title).trim().slice(0, 48);
    challenge.title = title || fallback.challenge.title;
    challenge.subtitle = String(rawChallenge.subtitle ?? fallback.challenge.subtitle).trim().slice(0, 64);
    challenge.totalDays = TOTAL_DAYS;
    challenge.activeDay = clamp(Math.trunc(Number(challenge.activeDay) || 1), 1, TOTAL_DAYS);
    challenge.autoSyncDay = rawChallenge.autoSyncDay !== false;
    const rawLimit = rawChallenge.weeklyCheatMealLimit;
    if (
      rawLimit !== undefined &&
      rawLimit !== null &&
      rawLimit !== "" &&
      Number.isFinite(Number(rawLimit))
    ) {
      challenge.weeklyCheatMealLimit = clamp(Math.trunc(Number(rawLimit)), 0, 7);
    } else {
      challenge.weeklyCheatMealLimit = DEFAULT_WEEKLY_CHEAT_LIMIT;
    }
    if (!isValidIsoDate(challenge.startDate)) {
      challenge.startDate = fallback.challenge.startDate;
    }
    if (!isValidTimeZone(challenge.timeZone)) {
      challenge.timeZone = DEFAULT_TIME_ZONE;
    }

    const usedMemberIds = new Set();
    const members = Array.isArray(raw.members) && raw.members.length > 0
      ? raw.members.map((m, i) => {
          const item = isPlainObject(m) ? m : {};
          let id = sanitizeDocId(item.id, `m_${i + 1}`);
          if (usedMemberIds.has(id)) {
            let suffix = i + 1;
            while (usedMemberIds.has(`m_${suffix}`)) suffix += 1;
            id = `m_${suffix}`;
          }
          usedMemberIds.add(id);

          let avatarDataUrl = null;
          if (
            typeof item.avatarDataUrl === "string" &&
            item.avatarDataUrl.length <= MAX_AVATAR_DATA_URL_LEN &&
            AVATAR_DATA_URL_RE.test(item.avatarDataUrl)
          ) {
            avatarDataUrl = item.avatarDataUrl;
          }
          const name = String(item.name || `Friend ${i + 1}`).trim().slice(0, 32) || `Friend ${i + 1}`;
          return {
            id,
            name,
            initials: makeInitials(name),
            accent: /^#[0-9a-fA-F]{6}$/.test(String(item.accent || ""))
              ? String(item.accent)
              : DEFAULT_ACCENTS[i % DEFAULT_ACCENTS.length],
            isHost: Boolean(item.isHost),
            avatarDataUrl,
            currentBook: String(item.currentBook || "").trim().slice(0, 80),
            habitOrder: sanitizeHabitOrder(item.habitOrder),
            fourthWorkoutSlot: sanitizeFourthWorkoutSlot(item.fourthWorkoutSlot),
          };
        })
      : fallback.members;

    const entries = {};
    if (isPlainObject(raw.entries)) {
      for (const [key, val] of Object.entries(raw.entries)) {
        if (!key || key.includes("/") || key.length > 160 || !isPlainObject(val)) continue;
        const base = emptyEntry();
        const litersRaw = Number(val.waterLiters);
        const waterLiters = Number.isFinite(litersRaw)
          ? Math.round(clamp(litersRaw, 0, 6) * 100) / 100
          : base.waterLiters;
        const pagesRaw = Number(val.pagesRead);
        const pagesRead = Number.isFinite(pagesRaw)
          ? clamp(Math.trunc(pagesRaw), 0, 500)
          : base.pagesRead;
        const rawWorkoutNote = String(val.workoutNote || "").trim().slice(0, 160);
        const workoutTypes = sanitizeWorkoutTypes(val.workoutTypes, rawWorkoutNote);
        const workoutNote = rawWorkoutNote || workoutTypes.join(" + ").slice(0, 160);
        const workouts = sanitizeWorkouts(val.workouts);
        const workoutMinutes = computeLegacyWorkoutMinutes({ ...val, workouts });
        entries[key] = {
          workout: Boolean(val.workout || workoutMinutes >= 45),
          workoutMinutes,
          workoutNote,
          workoutTypes,
          workouts,
          noAlcohol: Boolean(val.noAlcohol),
          pagesRead,
          readDone: val.readDone !== undefined ? Boolean(val.readDone) : pagesRead >= 10,
          waterLiters,
          waterDone: val.waterDone !== undefined ? Boolean(val.waterDone) : waterLiters >= 3,
          mindfulEating: Boolean(val.mindfulEating),
          cheatMealUsed: Boolean(val.cheatMealUsed),
          note: String(val.note || "").trim().slice(0, 280),
          updatedAt: typeof val.updatedAt === "string" ? val.updatedAt : null,
        };
      }
    }

    const usedCheerIds = new Set();
    const cheers = [];
    if (Array.isArray(raw.cheers)) {
      for (let i = 0; i < raw.cheers.length && cheers.length < 100; i += 1) {
        const c = raw.cheers[i];
        if (!isPlainObject(c)) continue;
        let id = sanitizeDocId(c.id, `c_${i + 1}`);
        if (usedCheerIds.has(id)) {
          let suffix = i + 1;
          while (usedCheerIds.has(`c_${suffix}`)) suffix += 1;
          id = `c_${suffix}`;
        }
        usedCheerIds.add(id);
        cheers.push({
          id,
          fromMemberId: String(c.fromMemberId || "").trim().slice(0, 128),
          toMemberId: String(c.toMemberId || "").trim().slice(0, 128),
          day: clamp(Math.trunc(Number(c.day) || 1), 1, TOTAL_DAYS),
          message: String(c.message || "").trim().slice(0, 140),
          createdAt: typeof c.createdAt === "string" ? c.createdAt : new Date().toISOString(),
        });
      }
    }

    const usedPostIds = new Set();
    const feedPosts = [];
    if (Array.isArray(raw.feedPosts)) {
      for (let i = 0; i < raw.feedPosts.length && feedPosts.length < 100; i += 1) {
        const normalizedPost = sanitizeFeedPost(raw.feedPosts[i], `fp_${i + 1}`);
        if (!normalizedPost) continue;
        if (usedPostIds.has(normalizedPost.id)) {
          normalizedPost.id = `fp_${crypto.randomBytes(4).toString("hex")}`;
        }
        usedPostIds.add(normalizedPost.id);
        feedPosts.push(normalizedPost);
      }
    }

    const baseSheets = defaultSheetsSync();
    const rawSheets = isPlainObject(raw.sheetsSync) ? raw.sheetsSync : {};
    const endOfDayTime = String(rawSheets.endOfDayTime || "").trim();
    const syncedDayNum = Number(rawSheets.lastSyncedDay);
    const sheetsSync = {
      ...baseSheets,
      webhookUrl: typeof rawSheets.webhookUrl === "string" ? rawSheets.webhookUrl.trim() : baseSheets.webhookUrl,
      secret: typeof rawSheets.secret === "string" ? rawSheets.secret.trim().slice(0, 128) : baseSheets.secret,
      spreadsheetUrl:
        typeof rawSheets.spreadsheetUrl === "string"
          ? rawSheets.spreadsheetUrl.trim()
          : baseSheets.spreadsheetUrl,
      endOfDayTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(endOfDayTime)
        ? endOfDayTime
        : baseSheets.endOfDayTime,
      autoSyncEnabled: Boolean(rawSheets.autoSyncEnabled),
      lastSyncedDay:
        rawSheets.lastSyncedDay !== null &&
        rawSheets.lastSyncedDay !== undefined &&
        rawSheets.lastSyncedDay !== "" &&
        Number.isFinite(syncedDayNum)
          ? clamp(Math.trunc(syncedDayNum), 1, TOTAL_DAYS)
          : null,
      lastSyncedAt: typeof rawSheets.lastSyncedAt === "string" ? rawSheets.lastSyncedAt : null,
      lastSyncStatus: typeof rawSheets.lastSyncStatus === "string" ? rawSheets.lastSyncStatus : null,
      lastSyncError:
        typeof rawSheets.lastSyncError === "string"
          ? rawSheets.lastSyncError.slice(0, 240)
          : null,
    };

    const usedPlanIds = new Set();
    const trainingPlans = [];
    if (Array.isArray(raw.trainingPlans)) {
      for (let i = 0; i < raw.trainingPlans.length && trainingPlans.length < 100; i += 1) {
        const cleanPlan = sanitizeTrainingPlan(raw.trainingPlans[i], { id: `tp_${i + 1}` });
        if (!cleanPlan) continue;
        if (usedPlanIds.has(cleanPlan.id)) {
          cleanPlan.id = `tp_${crypto.randomBytes(5).toString("hex")}`;
        }
        usedPlanIds.add(cleanPlan.id);
        trainingPlans.push(cleanPlan);
      }
    }

    return { version: 1, challenge, members, entries, cheers, feedPosts, trainingPlans, sheetsSync };
  }

  #save(nextState = this.state) {
    if (this.backend === "json") {
      const dir = path.dirname(this.filePath);
      fs.mkdirSync(dir, { recursive: true });
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(nextState, null, 2), "utf8");
      fs.renameSync(tmpPath, this.filePath);
    }
    this.state = nextState;
  }

  getState() {
    return this.state;
  }

  getStateWithStats(dayOverride) {
    const day = dayOverride
      ? clamp(Math.trunc(Number(dayOverride) || this.state.challenge.activeDay), 1, TOTAL_DAYS)
      : this.state.challenge.activeDay;
    const statsByMember = {};
    for (const member of this.state.members) {
      statsByMember[member.id] = computeMemberStats(this.state, member.id, day);
    }
    const rawSheets = this.state.sheetsSync || defaultSheetsSync();
    return {
      ...this.state,
      calendarInfo: computeCalendarDay(
        this.state.challenge.startDate,
        new Date(),
        this.state.challenge.timeZone
      ),
      sheetsSync: {
        webhookUrl: rawSheets.webhookUrl || "",
        spreadsheetUrl: rawSheets.spreadsheetUrl || "",
        hasSecret: Boolean(rawSheets.secret),
        endOfDayTime: rawSheets.endOfDayTime || "23:59",
        autoSyncEnabled: Boolean(rawSheets.autoSyncEnabled),
        lastSyncedDay: rawSheets.lastSyncedDay ?? null,
        lastSyncedAt: rawSheets.lastSyncedAt ?? null,
        lastSyncStatus: rawSheets.lastSyncStatus ?? null,
        lastSyncError: rawSheets.lastSyncError ?? null,
      },
      statsByMember,
    };
  }

  #findMember(memberId) {
    return this.state.members.find((m) => m.id === memberId) || null;
  }

  upsertEntry(memberId, day, patch = {}) {
    if (!this.#findMember(memberId)) {
      const err = new Error(`Member not found: ${memberId}`);
      err.status = 404;
      throw err;
    }
    const dayNum = Math.trunc(Number(day));
    if (!Number.isFinite(dayNum) || dayNum < 1 || dayNum > TOTAL_DAYS) {
      const err = new Error(`Day must be between 1 and ${TOTAL_DAYS}`);
      err.status = 400;
      throw err;
    }

    const key = entryKey(memberId, dayNum);
    const current = getEntry(this.state.entries, memberId, dayNum);
    const next = { ...current };

    if ("workoutMinutes" in patch) {
      const wm = Number(patch.workoutMinutes);
      next.workoutMinutes = Number.isFinite(wm) ? clamp(Math.round(wm), 0, 360) : 0;
      next.workout = "workout" in patch ? Boolean(patch.workout) : next.workoutMinutes >= 45;
    } else if ("workout" in patch) {
      next.workout = Boolean(patch.workout);
      next.workoutMinutes = next.workout ? Math.max(Number(current.workoutMinutes) || 0, 45) : 0;
    }
    if ("workoutTypes" in patch) {
      next.workoutTypes = sanitizeWorkoutTypes(patch.workoutTypes);
      next.workoutNote =
        "workoutNote" in patch
          ? String(patch.workoutNote || "").trim().slice(0, 160)
          : next.workoutTypes.join(" + ").slice(0, 160);
    } else if ("workoutNote" in patch) {
      next.workoutNote = String(patch.workoutNote || "").trim().slice(0, 160);
      next.workoutTypes = sanitizeWorkoutTypes(null, next.workoutNote);
    }
    if ("workouts" in patch) {
      next.workouts = sanitizeWorkouts(patch.workouts);
    }
    if ("noAlcohol" in patch) next.noAlcohol = Boolean(patch.noAlcohol);
    if ("mindfulEating" in patch) next.mindfulEating = Boolean(patch.mindfulEating);
    if ("cheatMealUsed" in patch) next.cheatMealUsed = Boolean(patch.cheatMealUsed);
    if ("note" in patch) next.note = String(patch.note || "").trim().slice(0, 280);

    if ("waterLiters" in patch) {
      const liters = Number(patch.waterLiters);
      const clamped = Number.isFinite(liters) ? clamp(liters, 0, 6) : 0;
      next.waterLiters = Math.round(clamped * 100) / 100;
      next.waterDone = "waterDone" in patch ? Boolean(patch.waterDone) : next.waterLiters >= 3;
    } else if ("waterDone" in patch) {
      const done = Boolean(patch.waterDone);
      next.waterDone = done;
      next.waterLiters = done ? Math.max(Number(current.waterLiters) || 0, 3) : 0;
    }

    if ("pagesRead" in patch) {
      const pages = Number(patch.pagesRead);
      const clamped = Number.isFinite(pages) ? clamp(Math.trunc(pages), 0, 500) : 0;
      next.pagesRead = clamped;
      next.readDone = "readDone" in patch ? Boolean(patch.readDone) : next.pagesRead >= 10;
    } else if ("readDone" in patch) {
      const done = Boolean(patch.readDone);
      next.readDone = done;
      next.pagesRead = done ? Math.max(Math.trunc(Number(current.pagesRead) || 0), 10) : 0;
    }

    next.updatedAt = new Date().toISOString();

    this.state.entries[key] = next;
    if (this.backend === "firestore") {
      this.#queueOp({
        type: "set",
        collection: "entries",
        id: key,
        data: serializeEntry(memberId, dayNum, next),
      });
    } else {
      this.#save();
    }
    return {
      entry: next,
      state: this.getStateWithStats(dayNum),
    };
  }

  addMember({ name, accent, avatarDataUrl, currentBook, habitOrder, fourthWorkoutSlot } = {}) {
    const trimmed = String(name || "").trim().slice(0, 32);
    if (!trimmed) {
      const err = new Error("Name is required");
      err.status = 400;
      throw err;
    }
    const safeAvatar = avatarDataUrl !== undefined ? sanitizeAvatarDataUrl(avatarDataUrl) : null;
    const id = `m_${crypto.randomBytes(4).toString("hex")}`;
    const chosenAccent = /^#[0-9a-fA-F]{6}$/.test(String(accent || ""))
      ? String(accent)
      : DEFAULT_ACCENTS[this.state.members.length % DEFAULT_ACCENTS.length];
    const member = {
      id,
      name: trimmed,
      initials: makeInitials(trimmed),
      accent: chosenAccent,
      isHost: false,
      avatarDataUrl: safeAvatar,
      currentBook: String(currentBook || "").trim().slice(0, 80),
      habitOrder: sanitizeHabitOrder(habitOrder),
      fourthWorkoutSlot: sanitizeFourthWorkoutSlot(fourthWorkoutSlot),
    };
    const order = this.state.members.length;
    this.state.members.push(member);
    if (this.backend === "firestore") {
      this.#queueOp({
        type: "set",
        collection: "members",
        id: member.id,
        data: serializeMember(member, order),
      });
    } else {
      this.#save();
    }
    return { member, state: this.getStateWithStats() };
  }

  updateMember(memberId, { name, accent, avatarDataUrl, currentBook, habitOrder, fourthWorkoutSlot } = {}) {
    const idx = this.state.members.findIndex((m) => m.id === memberId);
    const member = idx === -1 ? null : this.state.members[idx];
    if (!member) {
      const err = new Error(`Member not found: ${memberId}`);
      err.status = 404;
      throw err;
    }
    if (name !== undefined) {
      const trimmed = String(name || "").trim().slice(0, 32);
      if (!trimmed) {
        const err = new Error("Name cannot be empty");
        err.status = 400;
        throw err;
      }
      member.name = trimmed;
      member.initials = makeInitials(trimmed);
    }
    if (accent !== undefined && /^#[0-9a-fA-F]{6}$/.test(String(accent))) {
      member.accent = String(accent);
    }
    if (avatarDataUrl !== undefined) {
      member.avatarDataUrl = sanitizeAvatarDataUrl(avatarDataUrl);
    }
    if (currentBook !== undefined) {
      member.currentBook = String(currentBook || "").trim().slice(0, 80);
    }
    if (habitOrder !== undefined) {
      member.habitOrder = sanitizeHabitOrder(habitOrder);
    }
    if (fourthWorkoutSlot !== undefined) {
      member.fourthWorkoutSlot = sanitizeFourthWorkoutSlot(fourthWorkoutSlot);
    }
    if (this.backend === "firestore") {
      this.#queueOp({
        type: "set",
        collection: "members",
        id: member.id,
        data: serializeMember(member, idx),
      });
    } else {
      this.#save();
    }
    return { member, state: this.getStateWithStats() };
  }

  deleteMember(memberId) {
    if (this.state.members.length <= 1) {
      const err = new Error("At least one crew member must remain");
      err.status = 400;
      throw err;
    }
    const idx = this.state.members.findIndex((m) => m.id === memberId);
    if (idx === -1) {
      const err = new Error(`Member not found: ${memberId}`);
      err.status = 404;
      throw err;
    }
    this.state.members.splice(idx, 1);
    const prefix = `${memberId}:`;
    const deletedEntryKeys = [];
    for (const key of Object.keys(this.state.entries)) {
      if (key.startsWith(prefix)) {
        delete this.state.entries[key];
        deletedEntryKeys.push(key);
      }
    }
    const deletedCheers = [];
    this.state.cheers = this.state.cheers.filter((c) => {
      const remove = c.fromMemberId === memberId || c.toMemberId === memberId;
      if (remove) deletedCheers.push(c);
      return !remove;
    });
    const deletedPosts = [];
    const updatedPosts = [];
    const currentPosts = Array.isArray(this.state.feedPosts) ? this.state.feedPosts : [];
    const remainingPosts = [];
    currentPosts.forEach((p, pIdx) => {
      if (p.authorMemberId === memberId) {
        deletedPosts.push(p);
        return;
      }
      const likesBefore = (p.likeMemberIds || []).length;
      const commentsBefore = (p.comments || []).length;
      p.likeMemberIds = (p.likeMemberIds || []).filter((id) => id !== memberId);
      p.comments = (p.comments || []).filter((c) => c.authorMemberId !== memberId);
      if (p.likeMemberIds.length !== likesBefore || p.comments.length !== commentsBefore) {
        updatedPosts.push({ post: p, seq: currentPosts.length - pIdx });
      }
      remainingPosts.push(p);
    });
    this.state.feedPosts = remainingPosts;

    if (this.backend === "firestore") {
      this.#queueOp({ type: "delete", collection: "members", id: memberId });
      for (const key of deletedEntryKeys) {
        this.#queueOp({ type: "delete", collection: "entries", id: key });
      }
      for (const c of deletedCheers) {
        this.#queueOp({ type: "delete", collection: "cheers", id: String(c.id) });
      }
      for (const p of deletedPosts) {
        this.#queueOp({ type: "delete", collection: "feedPosts", id: String(p.id) });
      }
      for (const item of updatedPosts) {
        this.#queueOp({
          type: "set",
          collection: "feedPosts",
          id: String(item.post.id),
          data: serializeFeedPost(item.post, item.seq),
        });
      }
      this.state.members.forEach((m, order) => {
        this.#queueOp({
          type: "set",
          collection: "members",
          id: String(m.id),
          data: serializeMember(m, order),
        });
      });
    } else {
      this.#save();
    }
    return { state: this.getStateWithStats() };
  }

  completeWorkout(payload = {}) {
    const memberId = String(payload.memberId || "").trim();
    if (!this.#findMember(memberId)) {
      const err = new Error(`Member not found: ${memberId}`);
      err.status = 404;
      throw err;
    }
    const dayNum = clamp(
      Math.trunc(Number(payload.day) || this.state.challenge.activeDay || 1),
      1,
      TOTAL_DAYS
    );
    const durationMinutes = clamp(Math.round(Number(payload.durationMinutes) || 1), 1, 360);
    const exercises = Array.isArray(payload.exercises) ? payload.exercises : [];
    const hasRun = exercises.some((ex) => ex?.kind === "running");
    const hasStrength = exercises.some((ex) => ex?.kind === "strength");
    const inferredType = hasRun && hasStrength ? "Hybrid" : hasRun ? "Run" : "Lift";

    const post = sanitizeFeedPost(
      {
        id: `fp_${crypto.randomBytes(4).toString("hex")}`,
        authorMemberId: memberId,
        day: dayNum,
        title: payload.title || "Training Session",
        tag: payload.tag || `${inferredType} · ${durationMinutes} min`,
        tagColor: payload.tagColor || (durationMinutes >= 45 ? "#28cd41" : "#007aff"),
        durationMinutes,
        calories: payload.calories,
        distanceMiles: payload.distanceMiles,
        avgPace: payload.avgPace,
        totalVolume: payload.totalVolume,
        doneSets: payload.doneSets,
        metrics: payload.metrics,
        exercises,
        likeMemberIds: [],
        comments: [],
        createdAt: new Date().toISOString(),
      },
      `fp_${crypto.randomBytes(4).toString("hex")}`
    );

    if (!Array.isArray(this.state.feedPosts)) this.state.feedPosts = [];
    this.state.feedPosts.unshift(post);
    let evicted = [];
    if (this.state.feedPosts.length > 100) {
      evicted = this.state.feedPosts.slice(100);
      this.state.feedPosts = this.state.feedPosts.slice(0, 100);
    }

    const key = entryKey(memberId, dayNum);
    const current = getEntry(this.state.entries, memberId, dayNum);
    const mergedTypes = sanitizeWorkoutTypes([
      ...(current.workoutTypes || []),
      ...(hasRun ? ["Run"] : []),
      ...(hasStrength || !hasRun ? ["Lift"] : []),
    ]);
    const manualWorkout = {
      id: `manual_${post.id}`,
      source: "manual",
      activityType: inferredType,
      chip: inferredType,
      title: post.title.slice(0, 60),
      startTime: post.createdAt,
      endTime: post.createdAt,
      durationMinutes,
      distanceMiles: post.distanceMiles,
      activeCalories: post.calories,
      avgHeartRate: hasRun ? 148 : 129,
      maxHeartRate: null,
      deviceName: "In-App",
    };
    const nextWorkouts = sanitizeWorkouts([...(current.workouts || []), manualWorkout]);
    const totalLoggedMinutes = clamp(
      nextWorkouts.reduce((acc, w) => acc + (Number(w?.durationMinutes) || 0), 0),
      0,
      360
    );
    const nextMinutes = Math.max(Number(current.workoutMinutes) || 0, totalLoggedMinutes, durationMinutes);
    const nextEntry = {
      ...current,
      workoutMinutes: nextMinutes,
      workout: Boolean(current.workout || nextMinutes >= 45),
      workoutTypes: mergedTypes,
      workoutNote: mergedTypes.join(" + ").slice(0, 160),
      workouts: nextWorkouts,
      updatedAt: new Date().toISOString(),
    };
    this.state.entries[key] = nextEntry;

    if (this.backend === "firestore") {
      this.#postSeq += 1;
      this.#postSeqById.set(String(post.id), this.#postSeq);
      this.#queueOp({
        type: "set",
        collection: "feedPosts",
        id: post.id,
        data: serializeFeedPost(post, this.#postSeq),
      });
      for (const old of evicted) {
        this.#postSeqById.delete(String(old.id));
        this.#queueOp({ type: "delete", collection: "feedPosts", id: String(old.id) });
      }
      this.#queueOp({
        type: "set",
        collection: "entries",
        id: key,
        data: serializeEntry(memberId, dayNum, nextEntry),
      });
    } else {
      this.#save();
    }
    return { post, entry: nextEntry, state: this.getStateWithStats(dayNum) };
  }

  toggleFeedLike(postId, memberId) {
    if (!this.#findMember(memberId)) {
      const err = new Error(`Member not found: ${memberId}`);
      err.status = 404;
      throw err;
    }
    const posts = Array.isArray(this.state.feedPosts) ? this.state.feedPosts : [];
    const idx = posts.findIndex((p) => p.id === postId);
    if (idx === -1) {
      const err = new Error(`Post not found: ${postId}`);
      err.status = 404;
      throw err;
    }
    const post = posts[idx];
    if (!Array.isArray(post.likeMemberIds)) post.likeMemberIds = [];
    const existingIdx = post.likeMemberIds.indexOf(memberId);
    if (existingIdx >= 0) post.likeMemberIds.splice(existingIdx, 1);
    else post.likeMemberIds.unshift(memberId);

    if (this.backend === "firestore") {
      const seq = this.#postSeqById.get(String(post.id)) ?? Math.max(1, this.#postSeq - idx);
      this.#postSeqById.set(String(post.id), seq);
      this.#queueOp({
        type: "set",
        collection: "feedPosts",
        id: post.id,
        data: serializeFeedPost(post, seq),
      });
    } else {
      this.#save();
    }
    return { post, state: this.getStateWithStats() };
  }

  addFeedComment(postId, { authorMemberId, text } = {}) {
    if (!this.#findMember(authorMemberId)) {
      const err = new Error(`Member not found: ${authorMemberId}`);
      err.status = 404;
      throw err;
    }
    const cleanText = String(text || "").trim().slice(0, 280);
    if (!cleanText) {
      const err = new Error("Comment cannot be empty");
      err.status = 400;
      throw err;
    }
    const posts = Array.isArray(this.state.feedPosts) ? this.state.feedPosts : [];
    const idx = posts.findIndex((p) => p.id === postId);
    if (idx === -1) {
      const err = new Error(`Post not found: ${postId}`);
      err.status = 404;
      throw err;
    }
    const post = posts[idx];
    if (!Array.isArray(post.comments)) post.comments = [];
    const comment = {
      id: `fc_${crypto.randomBytes(4).toString("hex")}`,
      authorMemberId,
      text: cleanText,
      createdAt: new Date().toISOString(),
    };
    post.comments.push(comment);
    if (post.comments.length > 100) post.comments = post.comments.slice(-100);

    if (this.backend === "firestore") {
      const seq = this.#postSeqById.get(String(post.id)) ?? Math.max(1, this.#postSeq - idx);
      this.#postSeqById.set(String(post.id), seq);
      this.#queueOp({
        type: "set",
        collection: "feedPosts",
        id: post.id,
        data: serializeFeedPost(post, seq),
      });
    } else {
      this.#save();
    }
    return { post, comment, state: this.getStateWithStats() };
  }

  deleteFeedPost(postId) {
    const posts = Array.isArray(this.state.feedPosts) ? this.state.feedPosts : [];
    const idx = posts.findIndex((p) => p.id === postId);
    if (idx === -1) {
      const err = new Error(`Post not found: ${postId}`);
      err.status = 404;
      throw err;
    }
    posts.splice(idx, 1);
    if (this.backend === "firestore") {
      this.#postSeqById.delete(String(postId));
      this.#queueOp({ type: "delete", collection: "feedPosts", id: String(postId) });
    } else {
      this.#save();
    }
    return { state: this.getStateWithStats() };
  }

  createTrainingPlan(memberId, payload = {}) {
    const member = this.#findMember(memberId);
    if (!member) {
      const err = new Error(`Member not found: ${memberId || "unknown"}`);
      err.status = 404;
      throw err;
    }
    const nowIso = new Date().toISOString();
    const plan = sanitizeTrainingPlan(
      {
        ...payload,
        id: `tp_${crypto.randomBytes(5).toString("hex")}`,
        shareId: makePlanShareId(8),
        authorId: member.id,
        authorName: member.name,
        crewId: "default",
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      { authorId: member.id, authorName: member.name, crewId: "default" }
    );
    if (!plan || plan.sessions.length === 0) {
      const err = new Error("Add at least one workout session to your Training Plan.");
      err.status = 400;
      throw err;
    }
    if (!Array.isArray(this.state.trainingPlans)) this.state.trainingPlans = [];
    this.state.trainingPlans.unshift(plan);
    if (this.state.trainingPlans.length > 100) this.state.trainingPlans = this.state.trainingPlans.slice(0, 100);
    if (this.backend === "firestore") {
      this.#queueOp({
        type: "set",
        collection: "trainingPlans",
        id: String(plan.id),
        data: serializeTrainingPlan(plan),
      });
    } else {
      this.#save();
    }
    return { plan, state: this.getStateWithStats() };
  }

  updateTrainingPlan(planId, patch = {}) {
    const plans = Array.isArray(this.state.trainingPlans) ? this.state.trainingPlans : [];
    const idx = plans.findIndex((p) => p.id === planId);
    if (idx === -1) {
      const err = new Error(`Training Plan not found: ${planId}`);
      err.status = 404;
      throw err;
    }
    const existing = plans[idx];
    const member = this.#findMember(existing.authorId);
    const updated = sanitizeTrainingPlan(
      {
        ...existing,
        ...patch,
        id: existing.id,
        shareId: existing.shareId,
        authorId: existing.authorId,
        authorName: member?.name || existing.authorName,
        crewId: "default",
        createdAt: existing.createdAt,
        updatedAt: new Date().toISOString(),
      },
      existing
    );
    if (!updated || updated.sessions.length === 0) {
      const err = new Error("Add at least one workout session to your Training Plan.");
      err.status = 400;
      throw err;
    }
    plans[idx] = updated;
    if (this.backend === "firestore") {
      this.#queueOp({
        type: "set",
        collection: "trainingPlans",
        id: String(updated.id),
        data: serializeTrainingPlan(updated),
      });
    } else {
      this.#save();
    }
    return { plan: updated, state: this.getStateWithStats() };
  }

  deleteTrainingPlan(planId) {
    const plans = Array.isArray(this.state.trainingPlans) ? this.state.trainingPlans : [];
    const idx = plans.findIndex((p) => p.id === planId);
    if (idx === -1) {
      const err = new Error(`Training Plan not found: ${planId}`);
      err.status = 404;
      throw err;
    }
    const [deletedPlan] = plans.splice(idx, 1);
    if (this.backend === "firestore") {
      this.#queueOp({ type: "delete", collection: "trainingPlans", id: String(planId) });
    } else {
      this.#save();
    }
    return { deletedPlan, state: this.getStateWithStats() };
  }

  /* ---------- Idempotent Founding Crew Bridge Mirroring (V2 -> V1) ---------- */

  syncMirroredEntry(memberId, day, entryObj = {}) {
    if (!this.#findMember(memberId)) return null;
    const dayNum = Math.trunc(Number(day));
    if (!Number.isFinite(dayNum) || dayNum < 1 || dayNum > TOTAL_DAYS) return null;
    const key = entryKey(memberId, dayNum);
    const workouts = sanitizeWorkouts(entryObj.workouts);
    const workoutTypes = sanitizeWorkoutTypes(entryObj.workoutTypes, entryObj.workoutNote);
    const rawMin = Number(entryObj.workoutMinutes);
    const workoutMinutes = Number.isFinite(rawMin)
      ? clamp(Math.round(rawMin), 0, 360)
      : computeLegacyWorkoutMinutes(entryObj);
    const pagesNum = Number(entryObj.pagesRead);
    const pagesRead = Number.isFinite(pagesNum) ? clamp(Math.round(pagesNum), 0, 500) : 0;
    const waterNum = Number(entryObj.waterLiters);
    const waterLiters = Number.isFinite(waterNum) ? clamp(Math.round(waterNum * 100) / 100, 0, 6) : 0;
    const nextEntry = {
      ...emptyEntry(),
      workoutMinutes,
      workout: Boolean(entryObj.workout || workoutMinutes >= 45),
      workoutTypes,
      workoutNote: workoutTypes.join(" + ").slice(0, 160),
      workouts,
      noAlcohol: Boolean(entryObj.noAlcohol),
      pagesRead,
      readDone: Boolean(entryObj.readDone || pagesRead >= 10),
      waterLiters,
      waterDone: Boolean(entryObj.waterDone || waterLiters >= 3),
      mindfulEating: Boolean(entryObj.mindfulEating),
      cheatMealUsed: Boolean(entryObj.cheatMealUsed),
      note: String(entryObj.note || "").slice(0, 280),
      updatedAt:
        typeof entryObj.updatedAt === "string" && entryObj.updatedAt
          ? entryObj.updatedAt
          : new Date().toISOString(),
    };
    this.state.entries[key] = nextEntry;
    if (this.backend === "firestore") {
      this.#queueOp({
        type: "set",
        collection: "entries",
        id: key,
        data: serializeEntry(memberId, dayNum, nextEntry),
      });
    } else {
      this.#save();
    }
    return nextEntry;
  }

  syncMirroredFeedPost(rawPost) {
    if (!rawPost || !rawPost.id || !this.#findMember(rawPost.authorMemberId)) return null;
    if (!Array.isArray(this.state.feedPosts)) this.state.feedPosts = [];
    const idx = this.state.feedPosts.findIndex((p) => p.id === rawPost.id);
    const existing = idx >= 0 ? this.state.feedPosts[idx] : null;
    const mergedRaw = existing
      ? {
          ...existing,
          ...rawPost,
          comments:
            Array.isArray(rawPost.comments) && rawPost.comments.length > 0
              ? rawPost.comments
              : existing.comments || [],
        }
      : rawPost;
    const post = sanitizeFeedPost(mergedRaw, String(rawPost.id));
    if (!post) return null;

    let evicted = [];
    if (idx >= 0) {
      this.state.feedPosts[idx] = post;
    } else {
      this.state.feedPosts.unshift(post);
      if (this.state.feedPosts.length > 100) {
        evicted = this.state.feedPosts.slice(100);
        this.state.feedPosts = this.state.feedPosts.slice(0, 100);
      }
    }

    if (this.backend === "firestore") {
      let seq = this.#postSeqById.get(String(post.id));
      if (seq === undefined) {
        this.#postSeq += 1;
        seq = this.#postSeq;
        this.#postSeqById.set(String(post.id), seq);
      }
      this.#queueOp({
        type: "set",
        collection: "feedPosts",
        id: String(post.id),
        data: serializeFeedPost(post, seq),
      });
      for (const old of evicted) {
        this.#postSeqById.delete(String(old.id));
        this.#queueOp({ type: "delete", collection: "feedPosts", id: String(old.id) });
      }
    } else {
      this.#save();
    }
    return post;
  }

  syncMirroredFeedLike(postId, memberId, liked) {
    if (!this.#findMember(memberId)) return null;
    const posts = Array.isArray(this.state.feedPosts) ? this.state.feedPosts : [];
    const idx = posts.findIndex((p) => p.id === postId);
    if (idx === -1) return null;
    const post = posts[idx];
    if (!Array.isArray(post.likeMemberIds)) post.likeMemberIds = [];
    const existingIdx = post.likeMemberIds.indexOf(memberId);
    let changed = false;
    if (liked && existingIdx === -1) {
      post.likeMemberIds.unshift(memberId);
      changed = true;
    } else if (!liked && existingIdx >= 0) {
      post.likeMemberIds.splice(existingIdx, 1);
      changed = true;
    }
    if (!changed) return post;
    if (this.backend === "firestore") {
      const seq = this.#postSeqById.get(String(post.id)) ?? Math.max(1, this.#postSeq - idx);
      this.#postSeqById.set(String(post.id), seq);
      this.#queueOp({
        type: "set",
        collection: "feedPosts",
        id: String(post.id),
        data: serializeFeedPost(post, seq),
      });
    } else {
      this.#save();
    }
    return post;
  }

  deleteMirroredFeedPost(postId) {
    const posts = Array.isArray(this.state.feedPosts) ? this.state.feedPosts : [];
    const idx = posts.findIndex((p) => p.id === postId);
    if (idx === -1) return false;
    posts.splice(idx, 1);
    if (this.backend === "firestore") {
      this.#postSeqById.delete(String(postId));
      this.#queueOp({ type: "delete", collection: "feedPosts", id: String(postId) });
    } else {
      this.#save();
    }
    return true;
  }

  syncMirroredCheer({ id, fromMemberId, toMemberId, day, message, createdAt } = {}) {
    if (!id || !this.#findMember(fromMemberId) || !this.#findMember(toMemberId)) return null;
    if (this.state.cheers.some((c) => c.id === id)) return null;
    const cleanMsg = String(message || "").trim().slice(0, 140) || "Sending a boost for today!";
    const cheer = {
      id: sanitizeDocId(id, `c_${crypto.randomBytes(4).toString("hex")}`),
      fromMemberId,
      toMemberId,
      day: clamp(Math.trunc(Number(day) || this.state.challenge.activeDay), 1, TOTAL_DAYS),
      message: cleanMsg,
      createdAt: typeof createdAt === "string" && createdAt ? createdAt : new Date().toISOString(),
    };
    this.state.cheers.unshift(cheer);
    let evicted = [];
    if (this.state.cheers.length > 100) {
      evicted = this.state.cheers.slice(100);
      this.state.cheers = this.state.cheers.slice(0, 100);
    }
    if (this.backend === "firestore") {
      this.#cheerSeq += 1;
      this.#queueOp({
        type: "set",
        collection: "cheers",
        id: String(cheer.id),
        data: serializeCheer(cheer, this.#cheerSeq),
      });
      for (const old of evicted) {
        this.#queueOp({ type: "delete", collection: "cheers", id: String(old.id) });
      }
    } else {
      this.#save();
    }
    return cheer;
  }

  syncMirroredMemberProfile(memberId, patch = {}) {
    const idx = this.state.members.findIndex((m) => m.id === memberId);
    if (idx === -1) return null;
    const member = this.state.members[idx];
    let changed = false;
    if (patch.name !== undefined) {
      const trimmed = String(patch.name || "").trim().slice(0, 32);
      if (trimmed && trimmed !== member.name) {
        member.name = trimmed;
        member.initials = makeInitials(trimmed);
        changed = true;
      }
    }
    if (patch.accent !== undefined && /^#[0-9a-fA-F]{6}$/.test(String(patch.accent)) && patch.accent !== member.accent) {
      member.accent = String(patch.accent);
      changed = true;
    }
    if (patch.avatarDataUrl !== undefined) {
      const nextAv = sanitizeAvatarDataUrl(patch.avatarDataUrl);
      if (nextAv !== member.avatarDataUrl) {
        member.avatarDataUrl = nextAv;
        changed = true;
      }
    }
    if (patch.currentBook !== undefined) {
      const nextBook = String(patch.currentBook || "").trim().slice(0, 80);
      if (nextBook !== member.currentBook) {
        member.currentBook = nextBook;
        changed = true;
      }
    }
    if (patch.habitOrder !== undefined) {
      const nextOrder = sanitizeHabitOrder(patch.habitOrder);
      if (JSON.stringify(nextOrder) !== JSON.stringify(member.habitOrder)) {
        member.habitOrder = nextOrder;
        changed = true;
      }
    }
    if (patch.fourthWorkoutSlot !== undefined) {
      const nextSlot = sanitizeFourthWorkoutSlot(patch.fourthWorkoutSlot);
      if (nextSlot !== member.fourthWorkoutSlot) {
        member.fourthWorkoutSlot = nextSlot;
        changed = true;
      }
    }
    if (!changed) return member;
    if (this.backend === "firestore") {
      this.#queueOp({
        type: "set",
        collection: "members",
        id: member.id,
        data: serializeMember(member, idx),
      });
    } else {
      this.#save();
    }
    return member;
  }

  syncMirroredTrainingPlan(rawPlan) {
    if (!rawPlan || !rawPlan.id) return null;
    const member = this.#findMember(rawPlan.authorId);
    if (!member) return null;
    const clean = sanitizeTrainingPlan(
      { ...rawPlan, crewId: "default" },
      {
        id: rawPlan.id,
        shareId: rawPlan.shareId,
        authorId: member.id,
        authorName: member.name,
        crewId: "default",
      }
    );
    if (!clean || clean.sessions.length === 0) return null;
    if (!Array.isArray(this.state.trainingPlans)) this.state.trainingPlans = [];
    const idx = this.state.trainingPlans.findIndex((p) => p.id === clean.id);
    if (idx >= 0) {
      this.state.trainingPlans[idx] = clean;
    } else {
      this.state.trainingPlans.unshift(clean);
      if (this.state.trainingPlans.length > 100) this.state.trainingPlans = this.state.trainingPlans.slice(0, 100);
    }
    if (this.backend === "firestore") {
      this.#queueOp({
        type: "set",
        collection: "trainingPlans",
        id: String(clean.id),
        data: serializeTrainingPlan(clean),
      });
    } else {
      this.#save();
    }
    return clean;
  }

  deleteMirroredTrainingPlan(planId) {
    const plans = Array.isArray(this.state.trainingPlans) ? this.state.trainingPlans : [];
    const idx = plans.findIndex((p) => p.id === planId);
    if (idx === -1) return false;
    plans.splice(idx, 1);
    if (this.backend === "firestore") {
      this.#queueOp({ type: "delete", collection: "trainingPlans", id: String(planId) });
    } else {
      this.#save();
    }
    return true;
  }

  addCheer({ fromMemberId, toMemberId, day, message } = {}) {
    if (!this.#findMember(fromMemberId) || !this.#findMember(toMemberId)) {
      const err = new Error("Invalid cheer sender or recipient");
      err.status = 400;
      throw err;
    }
    const cleanMsg = String(message || "").trim().slice(0, 140) || "Sending a boost for today!";
    const cheer = {
      id: `c_${crypto.randomBytes(4).toString("hex")}`,
      fromMemberId,
      toMemberId,
      day: clamp(Math.trunc(Number(day) || this.state.challenge.activeDay), 1, TOTAL_DAYS),
      message: cleanMsg,
      createdAt: new Date().toISOString(),
    };
    this.state.cheers.unshift(cheer);
    let evicted = [];
    if (this.state.cheers.length > 100) {
      evicted = this.state.cheers.slice(100);
      this.state.cheers = this.state.cheers.slice(0, 100);
    }
    if (this.backend === "firestore") {
      this.#cheerSeq += 1;
      const seq = this.#cheerSeq;
      this.#queueOp({
        type: "set",
        collection: "cheers",
        id: cheer.id,
        data: serializeCheer(cheer, seq),
      });
      for (const old of evicted) {
        this.#queueOp({
          type: "delete",
          collection: "cheers",
          id: String(old.id),
        });
      }
    } else {
      this.#save();
    }
    return { cheer, state: this.getStateWithStats() };
  }

  updateChallenge(patch = {}) {
    if (patch.title !== undefined) {
      const title = String(patch.title || "").trim().slice(0, 48);
      if (title) this.state.challenge.title = title;
    }
    if (patch.subtitle !== undefined) {
      this.state.challenge.subtitle = String(patch.subtitle || "").trim().slice(0, 64);
    }
    if (patch.autoSyncDay !== undefined) {
      this.state.challenge.autoSyncDay = Boolean(patch.autoSyncDay);
    }
    if (patch.timeZone !== undefined && isValidTimeZone(patch.timeZone)) {
      this.state.challenge.timeZone = String(patch.timeZone);
    }
    const startChanged = patch.startDate !== undefined && isValidIsoDate(patch.startDate);
    if (startChanged) {
      this.state.challenge.startDate = String(patch.startDate);
    }
    if (patch.activeDay !== undefined) {
      const d = Math.trunc(Number(patch.activeDay));
      if (Number.isFinite(d)) {
        this.state.challenge.activeDay = clamp(d, 1, TOTAL_DAYS);
      }
    } else if (startChanged && this.state.challenge.autoSyncDay !== false) {
      this.state.challenge.activeDay = computeCalendarDay(
        this.state.challenge.startDate,
        new Date(),
        this.state.challenge.timeZone
      ).day;
    }
    if (this.backend === "firestore") {
      this.#queueOp({
        type: "set",
        collection: "challenges",
        id: "default",
        data: serializeChallenge(this.state.challenge, this.state.sheetsSync),
      });
    } else {
      this.#save();
    }
    return { state: this.getStateWithStats() };
  }

  updateSheetsConfig(patch = {}) {
    const cur = { ...defaultSheetsSync(), ...(this.state.sheetsSync || {}) };
    if (patch.webhookUrl !== undefined) {
      const url = String(patch.webhookUrl || "").trim();
      if (url && !/^https:\/\/.+/.test(url)) {
        const err = new Error("Apps Script Web App URL must start with https://");
        err.status = 400;
        throw err;
      }
      cur.webhookUrl = url;
    }
    if (patch.spreadsheetUrl !== undefined) {
      const sheetUrl = String(patch.spreadsheetUrl || "").trim();
      if (sheetUrl && !/^https:\/\/docs\.google\.com\/spreadsheets\/.+/.test(sheetUrl)) {
        const err = new Error("Google Sheet URL must start with https://docs.google.com/spreadsheets/");
        err.status = 400;
        throw err;
      }
      cur.spreadsheetUrl = sheetUrl;
    }
    if (patch.secret !== undefined) {
      const s = String(patch.secret || "").trim().slice(0, 128);
      // Only overwrite if user provided a non-empty string or explicit clear flag
      if (s || patch.clearSecret) {
        cur.secret = s;
      }
    }
    if (patch.endOfDayTime !== undefined) {
      const t = String(patch.endOfDayTime || "").trim();
      if (/^([01]\d|2[0-3]):[0-5]\d$/.test(t)) {
        cur.endOfDayTime = t;
      }
    }
    if (patch.autoSyncEnabled !== undefined) {
      cur.autoSyncEnabled = Boolean(patch.autoSyncEnabled);
    }
    this.state.sheetsSync = cur;
    if (this.backend === "firestore") {
      this.#queueOp({
        type: "set",
        collection: "challenges",
        id: "default",
        data: serializeChallenge(this.state.challenge, this.state.sheetsSync),
      });
    } else {
      this.#save();
    }
    return { state: this.getStateWithStats() };
  }

  recordSheetsSyncResult({ day, status, error = null, syncedAt = new Date().toISOString() }) {
    const cur = { ...defaultSheetsSync(), ...(this.state.sheetsSync || {}) };
    cur.lastSyncStatus = status;
    cur.lastSyncError = error ? String(error).slice(0, 240) : null;
    if (status === "ok") {
      cur.lastSyncedDay = day;
      cur.lastSyncedAt = syncedAt;
    }
    this.state.sheetsSync = cur;
    if (this.backend === "firestore") {
      this.#queueOp({
        type: "set",
        collection: "challenges",
        id: "default",
        data: serializeChallenge(this.state.challenge, this.state.sheetsSync),
      });
    } else {
      this.#save();
    }
    return { state: this.getStateWithStats() };
  }

  reset() {
    // Clears entries, cheers, and feedPosts back to clean Day 1 while preserving crew members and Sheets config
    const next = {
      version: 1,
      challenge: {
        ...this.state.challenge,
        activeDay: 1,
      },
      members: this.state.members.map((m) => ({
        ...m,
        habitOrder: Array.isArray(m.habitOrder) ? [...m.habitOrder] : null,
        fourthWorkoutSlot: sanitizeFourthWorkoutSlot(m.fourthWorkoutSlot),
      })),
      entries: {},
      cheers: [],
      feedPosts: [],
      trainingPlans: Array.isArray(this.state.trainingPlans) ? this.state.trainingPlans : [],
      sheetsSync: { ...defaultSheetsSync(), ...(this.state.sheetsSync || {}) },
    };
    if (this.backend === "firestore") {
      this.state = next;
      this.#cheerSeq = 0;
      this.#postSeq = 0;
      this.#postSeqById = new Map();
      this.#queueOp({ type: "replaceAll", state: next });
    } else {
      this.#save(next);
    }
    return { state: this.getStateWithStats() };
  }

  importState(payload) {
    if (
      !payload ||
      typeof payload !== "object" ||
      !payload.challenge ||
      !Array.isArray(payload.members) ||
      payload.members.length === 0 ||
      !payload.entries ||
      typeof payload.entries !== "object"
    ) {
      const err = new Error("Backup file must contain challenge, members, and entries.");
      err.status = 400;
      throw err;
    }
    const normalized = this.#normalizeState(payload);
    if (this.backend === "firestore") {
      this.state = normalized;
      this.#cheerSeq = normalized.cheers.length;
      const impPosts = normalized.feedPosts || [];
      this.#postSeq = impPosts.length;
      this.#postSeqById = new Map(impPosts.map((fp, i) => [String(fp.id), impPosts.length - i]));
      this.#queueOp({ type: "replaceAll", state: normalized });
    } else {
      this.#save(normalized);
    }
    return { state: this.getStateWithStats() };
  }
}

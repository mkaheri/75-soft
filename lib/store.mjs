import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export const TOTAL_DAYS = 75;
export const DEFAULT_WEEKLY_CHEAT_LIMIT = 2;
export const DEFAULT_START_DATE = "2026-12-28";
export const MAX_AVATAR_DATA_URL_LEN = 140000;
const AVATAR_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;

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

export function computeCalendarDay(startDateStr, now = new Date()) {
  const [sy, sm, sd] = String(startDateStr || DEFAULT_START_DATE).split("-").map(Number);
  const startUtc = Date.UTC(sy || 2026, (sm || 12) - 1, sd || 28);
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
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
  };
}

export function defaultSheetsSync() {
  return {
    webhookUrl: "",
    secret: "",
    endOfDayTime: "23:55",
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

export function emptyEntry() {
  return {
    workout: false,
    workoutNote: "",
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
  return { ...emptyEntry(), ...existing };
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
  if (entry.workout) count += 1;
  if (entry.noAlcohol) count += 1;
  if (entry.readDone || Number(entry.pagesRead) >= 10) count += 1;
  if (entry.waterDone || Number(entry.waterLiters) >= 3) count += 1;
  if (entry.mindfulEating && !(entry.cheatMealUsed && weeklyCheatCount > limit)) count += 1;
  return count;
}

export function isDayComplete(entry, weeklyCheatCount = 0, limit = DEFAULT_WEEKLY_CHEAT_LIMIT) {
  if (!entry) return false;
  const readOk = Boolean(entry.readDone || Number(entry.pagesRead) >= 10);
  const waterOk = Boolean(entry.waterDone || Number(entry.waterLiters) >= 3);
  const cheatOk = !(entry.cheatMealUsed && weeklyCheatCount > limit);
  return Boolean(entry.workout && entry.noAlcohol && readOk && waterOk && entry.mindfulEating && cheatOk);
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
    if (e.workout) totalWorkouts += 1;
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
    totalWaterLiters: Math.round(totalWaterLiters * 10) / 10,
  };
}

function isoDaysAgo(baseIso, offset) {
  const date = new Date(baseIso);
  date.setUTCDate(date.getUTCDate() - offset);
  return date.toISOString();
}

export function createSeedState() {
  const now = new Date().toISOString();
  const members = [
    { id: "m_1", name: "You", initials: "Y", accent: "#007AFF", isHost: true, avatarDataUrl: null },
    { id: "m_2", name: "Maya", initials: "M", accent: "#FF3B30", isHost: false, avatarDataUrl: null },
    { id: "m_3", name: "Jordan", initials: "J", accent: "#34C759", isHost: false, avatarDataUrl: null },
    { id: "m_4", name: "Elena", initials: "E", accent: "#FF9500", isHost: false, avatarDataUrl: null },
    { id: "m_5", name: "Marcus", initials: "M", accent: "#5856D6", isHost: false, avatarDataUrl: null },
    { id: "m_6", name: "Priya", initials: "P", accent: "#AF52DE", isHost: false, avatarDataUrl: null },
  ];

  const entries = {};
  const set = (memberId, day, patch) => {
    entries[entryKey(memberId, day)] = {
      ...emptyEntry(),
      ...patch,
      updatedAt: isoDaysAgo(now, Math.max(0, 8 - day)),
    };
  };

  const fullDay = (workoutNote, pagesRead, waterLiters, extra = {}) => ({
    workout: true,
    workoutNote,
    noAlcohol: true,
    pagesRead,
    readDone: pagesRead >= 10,
    waterLiters,
    waterDone: waterLiters >= 3,
    mindfulEating: true,
    cheatMealUsed: false,
    note: "",
    ...extra,
  });

  // m_1 ("You"): Days 1-7 complete (1 cheat meal on Day 5), Day 8 at 4/5 (2.0 L water)
  const youWorkouts = ["Walk", "Lift", "Run", "Pilates", "Walk", "Cycle", "Lift"];
  for (let d = 1; d <= 7; d += 1) {
    set(
      "m_1",
      d,
      fullDay(youWorkouts[d - 1], 10 + (d % 3) * 2, 3.0 + (d % 2 === 0 ? 0.5 : 0), {
        cheatMealUsed: d === 5,
        note: d === 5 ? "Friday wood-fired pizza with friends." : d === 7 ? "Week 1 locked in." : "",
      })
    );
  }
  set("m_1", 8, {
    workout: true,
    workoutNote: "Lift",
    noAlcohol: true,
    pagesRead: 10,
    readDone: true,
    waterLiters: 2.0,
    waterDone: false,
    mindfulEating: true,
    cheatMealUsed: false,
    note: "Morning lift done — 1 L left to close Day 8.",
  });

  // m_2 ("Maya"): Days 1-8 complete, 2 cheat meals in Week 1
  const mayaWorkouts = ["Pilates", "Run", "Walk", "Strength", "Pilates", "Cycle", "Walk", "Pilates"];
  for (let d = 1; d <= 8; d += 1) {
    set(
      "m_2",
      d,
      fullDay(mayaWorkouts[d - 1], 14 + (d % 4) * 3, 3.5, {
        cheatMealUsed: d === 3 || d === 6,
        note: d === 8 ? "Pilates done before 8am. Holding strong!" : "",
      })
    );
  }

  // m_3 ("Jordan"): Days 1-6 complete, Day 7 partial (4 pages), Day 8 partial + 1 Week 2 cheat meal
  for (let d = 1; d <= 6; d += 1) {
    set("m_3", d, fullDay(["Run", "Walk", "Lift", "Run", "Walk", "Cycle"][d - 1], 11, 3.0));
  }
  set("m_3", 7, {
    workout: true,
    workoutNote: "Walk",
    noAlcohol: true,
    pagesRead: 4,
    readDone: false,
    waterLiters: 3.0,
    waterDone: true,
    mindfulEating: true,
    cheatMealUsed: false,
    note: "Fell asleep mid-chapter — back at it tomorrow.",
  });
  set("m_3", 8, {
    workout: true,
    workoutNote: "Run",
    noAlcohol: true,
    pagesRead: 6,
    readDone: false,
    waterLiters: 1.5,
    waterDone: false,
    mindfulEating: true,
    cheatMealUsed: true,
    note: "Sunday brunch counted as my first Week 2 treat.",
  });

  // m_4 ("Elena"): Days 1-8 complete, 1 cheat meal on Day 6
  const elenaWorkouts = ["Walk", "Walk", "Yoga", "Run", "Lift", "Walk", "Cycle", "Walk"];
  for (let d = 1; d <= 8; d += 1) {
    set(
      "m_4",
      d,
      fullDay(elenaWorkouts[d - 1], 12 + (d === 8 ? 2 : 0), 3.0, {
        cheatMealUsed: d === 6,
        note: d === 8 ? "Hit 10k steps along the lake." : "",
      })
    );
  }

  // m_5 ("Marcus"): Days 1-4 complete, Day 5 partial, Days 6-7 complete, Day 8 started
  for (let d = 1; d <= 4; d += 1) {
    set(
      "m_5",
      d,
      fullDay(["Lift", "Cycle", "Lift", "Walk"][d - 1], 10, 3.0, { cheatMealUsed: d === 4 })
    );
  }
  set("m_5", 5, {
    workout: false,
    workoutNote: "",
    noAlcohol: true,
    pagesRead: 10,
    readDone: true,
    waterLiters: 2.5,
    waterDone: false,
    mindfulEating: true,
    cheatMealUsed: false,
    note: "Late travel day.",
  });
  set("m_5", 6, fullDay("Lift", 12, 3.0));
  set("m_5", 7, fullDay("Walk", 10, 3.0));
  set("m_5", 8, {
    workout: false,
    workoutNote: "",
    noAlcohol: true,
    pagesRead: 0,
    readDone: false,
    waterLiters: 1.0,
    waterDone: false,
    mindfulEating: true,
    cheatMealUsed: false,
    note: "Hitting the gym after work.",
  });

  // m_6 ("Priya"): Days 1-8 complete, 0 cheat meals used
  const priyaWorkouts = ["Yoga", "Run", "Pilates", "Walk", "Cycle", "Run", "Yoga", "Lift"];
  for (let d = 1; d <= 8; d += 1) {
    set(
      "m_6",
      d,
      fullDay(priyaWorkouts[d - 1], 18, 3.2, {
        cheatMealUsed: false,
        note: d === 8 ? "Trying a new roasted veggie bowl tonight." : "",
      })
    );
  }

  const cheers = [
    {
      id: "c_1",
      fromMemberId: "m_2",
      toMemberId: "m_1",
      day: 8,
      message: "Almost there on water — close that ring!",
      createdAt: isoDaysAgo(now, 0),
    },
    {
      id: "c_2",
      fromMemberId: "m_6",
      toMemberId: "m_4",
      day: 8,
      message: "Lake walk looked unreal today.",
      createdAt: isoDaysAgo(now, 0),
    },
    {
      id: "c_3",
      fromMemberId: "m_4",
      toMemberId: "m_3",
      day: 7,
      message: "Zero alcohol streak intact — keep rolling.",
      createdAt: isoDaysAgo(now, 1),
    },
    {
      id: "c_4",
      fromMemberId: "m_1",
      toMemberId: "m_6",
      day: 7,
      message: "8 straight days and 18 pages a day is wild.",
      createdAt: isoDaysAgo(now, 1),
    },
    {
      id: "c_5",
      fromMemberId: "m_5",
      toMemberId: "m_2",
      day: 6,
      message: "Early Pilates crew setting the pace.",
      createdAt: isoDaysAgo(now, 2),
    },
  ];

  return {
    version: 1,
    challenge: {
      title: "75 Soft",
      subtitle: "New Year Reset",
      startDate: DEFAULT_START_DATE,
      totalDays: TOTAL_DAYS,
      activeDay: 8,
      autoSyncDay: true,
      weeklyCheatMealLimit: DEFAULT_WEEKLY_CHEAT_LIMIT,
    },
    members,
    entries,
    cheers,
    sheetsSync: defaultSheetsSync(),
  };
}

function clamp(num, min, max) {
  return Math.min(max, Math.max(min, num));
}

function isValidIsoDate(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(value || ""));
}

export class ChallengeStore {
  constructor(filePath = path.resolve(process.cwd(), "data/store.json")) {
    this.filePath = filePath;
    this.state = this.#load();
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
    if (!raw || typeof raw !== "object") return fallback;
    const challenge = {
      ...fallback.challenge,
      ...(raw.challenge || {}),
    };
    challenge.totalDays = TOTAL_DAYS;
    challenge.activeDay = clamp(Math.trunc(Number(challenge.activeDay) || 1), 1, TOTAL_DAYS);
    challenge.weeklyCheatMealLimit = clamp(
      Math.trunc(Number(challenge.weeklyCheatMealLimit) || DEFAULT_WEEKLY_CHEAT_LIMIT),
      0,
      7
    );
    if (!isValidIsoDate(challenge.startDate)) {
      challenge.startDate = fallback.challenge.startDate;
    }

    const members = Array.isArray(raw.members) && raw.members.length > 0
      ? raw.members.map((m, i) => {
          let avatarDataUrl = null;
          if (typeof m.avatarDataUrl === "string" && m.avatarDataUrl.length <= MAX_AVATAR_DATA_URL_LEN && AVATAR_DATA_URL_RE.test(m.avatarDataUrl)) {
            avatarDataUrl = m.avatarDataUrl;
          }
          return {
            id: String(m.id || `m_${i + 1}`),
            name: String(m.name || `Friend ${i + 1}`).trim().slice(0, 32) || `Friend ${i + 1}`,
            initials: makeInitials(m.name || `Friend ${i + 1}`),
            accent: /^#[0-9a-fA-F]{6}$/.test(String(m.accent || ""))
              ? String(m.accent)
              : DEFAULT_ACCENTS[i % DEFAULT_ACCENTS.length],
            isHost: Boolean(m.isHost),
            avatarDataUrl,
          };
        })
      : fallback.members;

    const entries = raw.entries && typeof raw.entries === "object" ? raw.entries : {};
    const cheers = Array.isArray(raw.cheers) ? raw.cheers.slice(0, 100) : [];
    const sheetsSync = {
      ...defaultSheetsSync(),
      ...(raw.sheetsSync && typeof raw.sheetsSync === "object" ? raw.sheetsSync : {}),
    };

    return { version: 1, challenge, members, entries, cheers, sheetsSync };
  }

  #save(nextState = this.state) {
    const dir = path.dirname(this.filePath);
    fs.mkdirSync(dir, { recursive: true });
    const tmpPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(nextState, null, 2), "utf8");
    fs.renameSync(tmpPath, this.filePath);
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
      calendarInfo: computeCalendarDay(this.state.challenge.startDate),
      sheetsSync: {
        webhookUrl: rawSheets.webhookUrl || "",
        hasSecret: Boolean(rawSheets.secret),
        endOfDayTime: rawSheets.endOfDayTime || "23:55",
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

    if ("workout" in patch) next.workout = Boolean(patch.workout);
    if ("workoutNote" in patch) next.workoutNote = String(patch.workoutNote || "").trim().slice(0, 60);
    if ("noAlcohol" in patch) next.noAlcohol = Boolean(patch.noAlcohol);
    if ("mindfulEating" in patch) next.mindfulEating = Boolean(patch.mindfulEating);
    if ("cheatMealUsed" in patch) next.cheatMealUsed = Boolean(patch.cheatMealUsed);
    if ("note" in patch) next.note = String(patch.note || "").trim().slice(0, 280);

    if ("waterLiters" in patch) {
      const liters = Number(patch.waterLiters);
      const clamped = Number.isFinite(liters) ? clamp(liters, 0, 6) : 0;
      next.waterLiters = Math.round(clamped * 10) / 10;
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
    this.#save();
    return {
      entry: next,
      state: this.getStateWithStats(dayNum),
    };
  }

  addMember({ name, accent, avatarDataUrl } = {}) {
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
    };
    this.state.members.push(member);
    this.#save();
    return { member, state: this.getStateWithStats() };
  }

  updateMember(memberId, { name, accent, avatarDataUrl } = {}) {
    const member = this.#findMember(memberId);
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
    this.#save();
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
    for (const key of Object.keys(this.state.entries)) {
      if (key.startsWith(prefix)) {
        delete this.state.entries[key];
      }
    }
    this.state.cheers = this.state.cheers.filter(
      (c) => c.fromMemberId !== memberId && c.toMemberId !== memberId
    );
    this.#save();
    return { state: this.getStateWithStats() };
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
    if (this.state.cheers.length > 100) {
      this.state.cheers = this.state.cheers.slice(0, 100);
    }
    this.#save();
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
      this.state.challenge.activeDay = computeCalendarDay(this.state.challenge.startDate).day;
    }
    this.#save();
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
    this.#save();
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
    this.#save();
    return { state: this.getStateWithStats() };
  }

  reset(mode = "fresh") {
    if (mode === "demo") {
      const seed = createSeedState();
      seed.sheetsSync = { ...defaultSheetsSync(), ...(this.state.sheetsSync || {}) };
      this.#save(seed);
      return { state: this.getStateWithStats() };
    }
    // "fresh" preserves customized crew members (with avatars) and Sheets config
    const next = {
      version: 1,
      challenge: {
        ...this.state.challenge,
        activeDay: 1,
      },
      members: this.state.members.map((m) => ({ ...m })),
      entries: {},
      cheers: [],
      sheetsSync: { ...defaultSheetsSync(), ...(this.state.sheetsSync || {}) },
    };
    this.#save(next);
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
    this.#save(normalized);
    return { state: this.getStateWithStats() };
  }
}

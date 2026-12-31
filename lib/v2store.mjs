import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import {
  TOTAL_DAYS,
  DEFAULT_START_DATE,
  DEFAULT_TIME_ZONE,
  DEFAULT_WEEKLY_CHEAT_LIMIT,
  DEFAULT_HABIT_ORDER,
  sanitizeHabitOrder,
  sanitizeFourthWorkoutSlot,
  sanitizeAvatarDataUrl,
  sanitizeWorkoutTypes,
  sanitizeWorkouts,
  computeCalendarDay,
  makeInitials,
  emptyEntry,
  getWeekNumber,
  getDayTickersCount,
  isDayComplete,
  computeMemberStats,
  isValidTimeZone,
  sanitizeTrainingPlan,
  makePlanShareId,
} from "./store.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APPLET_CONFIG_PATH = path.resolve(__dirname, "..", "firebase-applet-config.json");
const DEFAULT_FIRESTORE_DATABASE_ID = "seventy-five-soft-db";
const INVITE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Excludes 0/O/1/I
const MAX_CREW_MEMBERS = 20;
export const LEGACY_CREW_ID = "legacy-dec2026";
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function readAppletConfig() {
  try {
    if (!fs.existsSync(APPLET_CONFIG_PATH)) return null;
    const raw = JSON.parse(fs.readFileSync(APPLET_CONFIG_PATH, "utf8"));
    return raw && typeof raw === "object" ? raw : null;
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

function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function makeInviteCode() {
  const bytes = crypto.randomBytes(6);
  let out = "";
  for (let i = 0; i < 6; i += 1) {
    out += INVITE_ALPHABET[bytes[i] % INVITE_ALPHABET.length];
  }
  return out;
}

function sanitizeHandle(raw, fallbackName = "athlete") {
  const src = String(raw || fallbackName || "athlete")
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/[^a-z0-9_]+/g, "")
    .slice(0, 24);
  return src || `u_${crypto.randomBytes(2).toString("hex")}`;
}

function csvCell(val) {
  const str = String(val ?? "");
  if (/[",\n\r]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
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

function emptyV2Data() {
  return {
    users: {},
    following: {}, // uid -> { targetUid: createdAt }
    followers: {}, // targetUid -> { uid: createdAt }
    crews: {},     // crewId -> { meta, members: {uid: obj}, entries: {"uid:day": obj}, cheers: [] }
    invites: {},   // code -> { code, crewId, createdByUid, active, createdAt }
    feed: {},      // postId -> postObj
    plans: {},     // planId -> trainingPlanObj (V2 owned plans)
    sharedPlans: {}, // shareId -> public read-only trainingPlanObj (V1 + V2)
    legacyClaims: {}, // v1MemberId -> { v1MemberId, uid, crewId, claimedAt }
  };
}

function getEffectiveEntry(crew, uid, day) {
  const raw = crew?.entries?.[`${uid}:${day}`];
  return raw ? { ...emptyEntry(), ...raw, memberId: uid, uid, day } : { ...emptyEntry(), memberId: uid, uid, day };
}

function makeCrewStats(crew, upToDay) {
  const membersList = Object.values(crew.members || {});
  const challengeLike = {
    challenge: {
      startDate: crew.startDate || DEFAULT_START_DATE,
      timeZone: crew.timeZone || DEFAULT_TIME_ZONE,
      totalDays: crew.totalDays || TOTAL_DAYS,
      activeDay: upToDay,
      weeklyCheatMealLimit: crew.weeklyCheatMealLimit ?? DEFAULT_WEEKLY_CHEAT_LIMIT,
    },
    members: membersList.map((m) => ({ ...m, id: m.uid })),
    entries: Object.fromEntries(
      Object.entries(crew.entries || {}).map(([k, e]) => [k, { ...e, memberId: e.uid || e.memberId }])
    ),
  };
  const statsByMember = {};
  for (const m of membersList) {
    statsByMember[m.uid] = computeMemberStats(challengeLike, m.uid, upToDay);
  }
  return statsByMember;
}

function formatCrewMember(m) {
  return {
    id: m.uid,
    uid: m.uid,
    name: m.displayName || m.name || "Member",
    displayName: m.displayName || m.name || "Member",
    handle: m.handle || "",
    initials: m.initials || makeInitials(m.displayName || m.name || "M"),
    accent: HEX_COLOR_RE.test(String(m.accent || "")) ? m.accent : "#E05A3A",
    avatarDataUrl: m.avatarDataUrl ?? null,
    currentBook: String(m.currentBook || ""),
    habitOrder: sanitizeHabitOrder(m.habitOrder),
    fourthWorkoutSlot: sanitizeFourthWorkoutSlot(m.fourthWorkoutSlot),
    role: m.role === "host" ? "host" : "member",
    isHost: m.role === "host",
    isUnclaimedLegacy: Boolean(m.isUnclaimedLegacy),
    legacyMemberId: m.legacyMemberId || null,
    joinedAt: m.joinedAt || new Date().toISOString(),
  };
}

function formatCrewMeta(crew) {
  return {
    id: crew.id,
    title: crew.title || "75 Soft",
    startDate: crew.startDate || DEFAULT_START_DATE,
    timeZone: crew.timeZone || DEFAULT_TIME_ZONE,
    totalDays: crew.totalDays || TOTAL_DAYS,
    weeklyCheatMealLimit: crew.weeklyCheatMealLimit ?? DEFAULT_WEEKLY_CHEAT_LIMIT,
    hostUid: crew.hostUid,
    inviteCode: crew.inviteCode || null,
    isSolo: Boolean(crew.isSolo),
    isLegacy: Boolean(crew.isLegacy),
    memberCount: Object.keys(crew.members || {}).length,
    createdAt: crew.createdAt || new Date().toISOString(),
  };
}

export class V2Store {
  constructor(v1DataFile, options = {}) {
    const ext = path.extname(v1DataFile);
    this.filePath = options.filePath || (ext ? v1DataFile.slice(0, -ext.length) + ".v2.json" : `${v1DataFile}.v2.json`);
    this.backend = shouldUseFirestore(options) ? "firestore" : "json";
    this.db = options.firestore || null;
    const cfg = readAppletConfig();
    this.projectId = options.projectId || process.env.GOOGLE_CLOUD_PROJECT || cfg?.projectId || undefined;
    this.databaseId =
      options.databaseId || process.env.FIRESTORE_DATABASE_ID || cfg?.firestoreDatabaseId || DEFAULT_FIRESTORE_DATABASE_ID;
    this.data = emptyV2Data();
    this.readyPromise = null;
    this.writeQueue = Promise.resolve();
  }

  async ready() {
    if (!this.readyPromise) {
      this.readyPromise = this.#init();
    }
    return this.readyPromise;
  }

  async #init() {
    if (this.backend === "firestore") {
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
      return;
    }
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = JSON.parse(fs.readFileSync(this.filePath, "utf8"));
        this.data = {
          ...emptyV2Data(),
          ...(raw || {}),
          plans: raw?.plans && typeof raw.plans === "object" ? raw.plans : {},
          sharedPlans: raw?.sharedPlans && typeof raw.sharedPlans === "object" ? raw.sharedPlans : {},
        };
      } else {
        this.data = emptyV2Data();
      }
    } catch {
      this.data = emptyV2Data();
    }
  }

  #persistJson() {
    const dir = path.dirname(this.filePath);
    fs.mkdirSync(dir, { recursive: true });
    const tmp = `${this.filePath}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), "utf8");
    fs.renameSync(tmp, this.filePath);
  }

  async #mutate(fn) {
    await this.ready();
    const run = async () => {
      const result = await fn();
      if (this.backend === "json") this.#persistJson();
      return result;
    };
    const next = this.writeQueue.then(run, run);
    this.writeQueue = next.catch(() => {});
    return next;
  }

  /* ---------- Low-level Storage Helpers (JSON & Firestore) ---------- */

  async #getUser(uid) {
    if (this.backend === "firestore") {
      const snap = await this.db.collection("users").doc(uid).get();
      return snap.exists ? { uid, ...snap.data() } : null;
    }
    return this.data.users[uid] ? { ...this.data.users[uid] } : null;
  }

  async #setUser(uid, doc) {
    const clean = { ...doc, uid };
    if (this.backend === "firestore") {
      await this.db.collection("users").doc(uid).set(clean);
    } else {
      this.data.users[uid] = clean;
    }
    return clean;
  }

  async #getCrew(crewId) {
    if (this.backend === "firestore") {
      const ref = this.db.collection("crews").doc(crewId);
      const snap = await ref.get();
      if (!snap.exists) return null;
      const [mSnap, eSnap, cSnap] = await Promise.all([
        ref.collection("members").get(),
        ref.collection("entries").get(),
        ref.collection("cheers").get(),
      ]);
      const members = {};
      mSnap.forEach((d) => { members[d.id] = { uid: d.id, ...d.data() }; });
      const entries = {};
      eSnap.forEach((d) => { entries[d.id] = d.data(); });
      const cheers = [];
      cSnap.forEach((d) => cheers.push(d.data()));
      cheers.sort((a, b) => (b.seq || 0) - (a.seq || 0));
      return { id: crewId, ...snap.data(), members, entries, cheers };
    }
    const c = this.data.crews[crewId];
    return c ? structuredClone(c) : null;
  }

  async #getCrewHeader(crewId) {
    if (this.backend === "firestore") {
      const snap = await this.db.collection("crews").doc(crewId).get();
      return snap.exists ? { id: crewId, ...snap.data() } : null;
    }
    const c = this.data.crews[crewId];
    if (!c) return null;
    const { members, entries, cheers, ...header } = c;
    return { ...header, memberCount: Object.keys(members || {}).length };
  }

  async #saveCrewHeader(crew) {
    const { members, entries, cheers, ...header } = crew;
    const payload = { ...header, memberCount: members ? Object.keys(members).length : (header.memberCount || 0) };
    if (this.backend === "firestore") {
      await this.db.collection("crews").doc(crew.id).set(payload);
    } else {
      if (!this.data.crews[crew.id]) {
        this.data.crews[crew.id] = { ...payload, members: {}, entries: {}, cheers: [] };
      } else {
        Object.assign(this.data.crews[crew.id], payload);
      }
    }
  }

  async #setCrewMember(crewId, uid, memberObj) {
    if (this.backend === "firestore") {
      await this.db.collection("crews").doc(crewId).collection("members").doc(uid).set(memberObj);
    } else {
      this.data.crews[crewId].members[uid] = memberObj;
    }
  }

  async #deleteCrewMember(crewId, uid) {
    if (this.backend === "firestore") {
      await this.db.collection("crews").doc(crewId).collection("members").doc(uid).delete();
    } else if (this.data.crews[crewId]) {
      delete this.data.crews[crewId].members[uid];
    }
  }

  async #setCrewEntry(crewId, uid, day, entryObj) {
    const key = `${uid}:${day}`;
    if (this.backend === "firestore") {
      await this.db.collection("crews").doc(crewId).collection("entries").doc(key).set(entryObj);
    } else {
      this.data.crews[crewId].entries[key] = entryObj;
    }
  }

  async #addCheerDoc(crewId, cheer) {
    if (this.backend === "firestore") {
      await this.db.collection("crews").doc(crewId).collection("cheers").doc(cheer.id).set(cheer);
    } else {
      this.data.crews[crewId].cheers.unshift(cheer);
      if (this.data.crews[crewId].cheers.length > 100) this.data.crews[crewId].cheers.length = 100;
    }
  }

  async #getInvite(code) {
    const c = String(code || "").trim().toUpperCase();
    if (!c) return null;
    if (this.backend === "firestore") {
      const snap = await this.db.collection("invites").doc(c).get();
      return snap.exists ? snap.data() : null;
    }
    return this.data.invites[c] ? { ...this.data.invites[c] } : null;
  }

  async #setInvite(code, obj) {
    const c = String(code || "").trim().toUpperCase();
    if (this.backend === "firestore") {
      await this.db.collection("invites").doc(c).set(obj);
    } else {
      this.data.invites[c] = obj;
    }
  }

  async #getPlan(planId) {
    const id = String(planId || "").trim();
    if (!id) return null;
    if (this.backend === "firestore") {
      const snap = await this.db.collection("plans").doc(id).get();
      return snap.exists ? sanitizeTrainingPlan({ id: snap.id, ...(snap.data() || {}) }) : null;
    }
    const raw = this.data.plans?.[id];
    return raw ? sanitizeTrainingPlan(raw) : null;
  }

  async #setPlan(plan) {
    if (this.backend === "firestore") {
      await this.db.collection("plans").doc(plan.id).set(plan);
    } else {
      if (!this.data.plans) this.data.plans = {};
      this.data.plans[plan.id] = plan;
    }
  }

  async #deletePlan(planId) {
    if (this.backend === "firestore") {
      await this.db.collection("plans").doc(planId).delete();
    } else if (this.data.plans) {
      delete this.data.plans[planId];
    }
  }

  async #listAllPlans() {
    if (this.backend === "firestore") {
      const snap = await this.db.collection("plans").get();
      const out = [];
      snap.forEach((d) => {
        const clean = sanitizeTrainingPlan({ id: d.id, ...(d.data() || {}) });
        if (clean) out.push(clean);
      });
      return out;
    }
    return Object.values(this.data.plans || {})
      .map((p) => sanitizeTrainingPlan(p))
      .filter(Boolean);
  }

  async #getSharedPlanDoc(shareId) {
    const code = String(shareId || "").trim().toUpperCase();
    if (!code) return null;
    if (this.backend === "firestore") {
      const snap = await this.db.collection("sharedPlans").doc(code).get();
      return snap.exists ? sanitizeTrainingPlan(snap.data() || {}) : null;
    }
    const raw = this.data.sharedPlans?.[code];
    return raw ? sanitizeTrainingPlan(raw) : null;
  }

  async #setSharedPlan(plan) {
    const code = String(plan.shareId || "").trim().toUpperCase();
    if (!code) return;
    if (this.backend === "firestore") {
      await this.db.collection("sharedPlans").doc(code).set({ ...plan, shareId: code });
    } else {
      if (!this.data.sharedPlans) this.data.sharedPlans = {};
      this.data.sharedPlans[code] = { ...plan, shareId: code };
    }
  }

  async #deleteSharedPlanDoc(shareId) {
    const code = String(shareId || "").trim().toUpperCase();
    if (!code) return;
    if (this.backend === "firestore") {
      await this.db.collection("sharedPlans").doc(code).delete();
    } else if (this.data.sharedPlans) {
      delete this.data.sharedPlans[code];
    }
  }

  async #getLegacyClaim(v1MemberId) {
    if (this.backend === "firestore") {
      const snap = await this.db.collection("legacyClaims").doc(v1MemberId).get();
      return snap.exists ? snap.data() : null;
    }
    return this.data.legacyClaims[v1MemberId] || null;
  }

  async #listLegacyClaims() {
    if (this.backend === "firestore") {
      const snap = await this.db.collection("legacyClaims").get();
      const out = {};
      snap.forEach((d) => { out[d.id] = d.data(); });
      return out;
    }
    return { ...this.data.legacyClaims };
  }

  async #setLegacyClaim(v1MemberId, obj) {
    if (this.backend === "firestore") {
      await this.db.collection("legacyClaims").doc(v1MemberId).set(obj);
    } else {
      this.data.legacyClaims[v1MemberId] = obj;
    }
  }

  async #listFollowing(uid) {
    if (this.backend === "firestore") {
      const snap = await this.db.collection("users").doc(uid).collection("following").get();
      return snap.docs.map((d) => d.id);
    }
    return Object.keys(this.data.following[uid] || {});
  }

  async #listFollowers(uid) {
    if (this.backend === "firestore") {
      const snap = await this.db.collection("users").doc(uid).collection("followers").get();
      return snap.docs.map((d) => d.id);
    }
    return Object.keys(this.data.followers[uid] || {});
  }

  async #setFeedPost(post) {
    if (this.backend === "firestore") {
      await this.db.collection("feed").doc(post.id).set(post);
    } else {
      this.data.feed[post.id] = post;
    }
  }

  async #getFeedPost(postId) {
    if (this.backend === "firestore") {
      const snap = await this.db.collection("feed").doc(postId).get();
      return snap.exists ? snap.data() : null;
    }
    return this.data.feed[postId] ? structuredClone(this.data.feed[postId]) : null;
  }

  async #deleteFeedPostDoc(postId) {
    if (this.backend === "firestore") {
      await this.db.collection("feed").doc(postId).delete();
    } else {
      delete this.data.feed[postId];
    }
  }

  async #listAllFeedPosts(limit = 120) {
    if (this.backend === "firestore") {
      const snap = await this.db.collection("feed").orderBy("createdAt", "desc").limit(limit).get();
      return snap.docs.map((d) => d.data());
    }
    return Object.values(this.data.feed)
      .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
      .slice(0, limit);
  }

  async #generateUniqueInviteCode() {
    for (let i = 0; i < 12; i += 1) {
      const code = makeInviteCode();
      const existing = await this.#getInvite(code);
      if (!existing) return code;
    }
    return makeInviteCode();
  }

  /* ---------- Public API ---------- */

  async getMe(uid, v1State = null) {
    await this.ready();
    const user = await this.#getUser(uid);
    const claims = await this.#listLegacyClaims();
    const v1LegacyProfiles = Array.isArray(v1State?.members)
      ? v1State.members.map((m) => ({
          id: m.id,
          name: m.name,
          initials: m.initials || makeInitials(m.name),
          accent: m.accent || "#E05A3A",
          claimed: Boolean(claims[m.id]),
          claimedByMe: claims[m.id]?.uid === uid,
        }))
      : [];

    if (!user) {
      return { user: null, crews: [], activeCrewId: null, v1LegacyProfiles };
    }

    const joinedIds = Array.isArray(user.crewIds) ? user.crewIds : [];
    const crews = [];
    for (const cid of joinedIds) {
      const c = await this.#getCrewHeader(cid);
      if (c) crews.push(formatCrewMeta(c));
    }
    const activeCrewId = crews.some((c) => c.id === user.activeCrewId)
      ? user.activeCrewId
      : crews[0]?.id || null;

    return {
      user: { ...user, activeCrewId },
      crews,
      activeCrewId,
      v1LegacyProfiles,
    };
  }

  async bootstrapUser(uid, payload = {}, authClaims = {}) {
    return this.#mutate(async () => {
      const existing = await this.#getUser(uid);
      if (existing) {
        return { user: existing, alreadyExisted: true };
      }
      const displayName =
        String(payload.displayName || authClaims.name || authClaims.email?.split("@")[0] || "Athlete")
          .trim()
          .slice(0, 32) || "Athlete";
      const provider = String(payload.provider || authClaims.provider || "apple").slice(0, 24);
      const user = {
        uid,
        displayName,
        email: String(authClaims.email || payload.email || "").trim().slice(0, 120) || null,
        provider,
        handle: sanitizeHandle(payload.handle || displayName),
        bio: String(payload.bio || "").trim().slice(0, 160),
        initials: makeInitials(displayName),
        accent: HEX_COLOR_RE.test(String(payload.accent || "")) ? payload.accent : "#E05A3A",
        avatarDataUrl: payload.avatarDataUrl ? sanitizeAvatarDataUrl(payload.avatarDataUrl) : null,
        currentBook: String(payload.currentBook || "").trim().slice(0, 80),
        habitOrder: sanitizeHabitOrder(payload.habitOrder) || [...DEFAULT_HABIT_ORDER],
        fourthWorkoutSlot: sanitizeFourthWorkoutSlot(payload.fourthWorkoutSlot),
        feedVisibility: payload.feedVisibility === "crew" ? "crew" : "followers",
        gymDarkMode: payload.gymDarkMode !== false,
        notificationPrefs: {
          reminderEnabled: true,
          reminderTime: "20:30",
          crewCheers: true,
          workoutSummaries: true,
        },
        crewIds: [],
        activeCrewId: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await this.#setUser(uid, user);
      return { user, alreadyExisted: false };
    });
  }

  async updateUser(uid, patch = {}) {
    return this.#mutate(async () => {
      const user = await this.#getUser(uid);
      if (!user) throw httpError(404, "User profile not found.");

      if (patch.displayName !== undefined) {
        const name = String(patch.displayName || "").trim().slice(0, 32);
        if (name) {
          user.displayName = name;
          user.initials = makeInitials(name);
        }
      }
      if (patch.handle !== undefined) {
        user.handle = sanitizeHandle(patch.handle, user.displayName);
      }
      if (patch.bio !== undefined) {
        user.bio = String(patch.bio || "").trim().slice(0, 160);
      }
      if (patch.accent !== undefined && HEX_COLOR_RE.test(String(patch.accent))) {
        user.accent = String(patch.accent);
      }
      if (patch.avatarDataUrl !== undefined) {
        user.avatarDataUrl = patch.avatarDataUrl ? sanitizeAvatarDataUrl(patch.avatarDataUrl) : null;
      }
      if (patch.currentBook !== undefined) {
        user.currentBook = String(patch.currentBook || "").trim().slice(0, 80);
      }
      if (patch.habitOrder !== undefined) {
        user.habitOrder = sanitizeHabitOrder(patch.habitOrder) || [...DEFAULT_HABIT_ORDER];
      }
      if (patch.fourthWorkoutSlot !== undefined) {
        user.fourthWorkoutSlot = sanitizeFourthWorkoutSlot(patch.fourthWorkoutSlot);
      }
      if (patch.feedVisibility !== undefined) {
        user.feedVisibility = patch.feedVisibility === "crew" ? "crew" : "followers";
      }
      if (patch.gymDarkMode !== undefined) {
        user.gymDarkMode = Boolean(patch.gymDarkMode);
      }
      if (patch.activeCrewId !== undefined && Array.isArray(user.crewIds) && user.crewIds.includes(patch.activeCrewId)) {
        user.activeCrewId = patch.activeCrewId;
      }
      if (patch.notificationPrefs && typeof patch.notificationPrefs === "object") {
        const np = { ...(user.notificationPrefs || {}) };
        if (patch.notificationPrefs.reminderEnabled !== undefined) np.reminderEnabled = Boolean(patch.notificationPrefs.reminderEnabled);
        if (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(patch.notificationPrefs.reminderTime || ""))) {
          np.reminderTime = String(patch.notificationPrefs.reminderTime);
        }
        if (patch.notificationPrefs.crewCheers !== undefined) np.crewCheers = Boolean(patch.notificationPrefs.crewCheers);
        if (patch.notificationPrefs.workoutSummaries !== undefined) np.workoutSummaries = Boolean(patch.notificationPrefs.workoutSummaries);
        user.notificationPrefs = np;
      }
      user.updatedAt = new Date().toISOString();
      await this.#setUser(uid, user);

      // Sync profile fields into joined crews so Crew Pulse Strip stays current
      for (const cid of user.crewIds || []) {
        const crew = await this.#getCrew(cid);
        if (crew?.members?.[uid]) {
          await this.#setCrewMember(cid, uid, {
            ...crew.members[uid],
            displayName: user.displayName,
            handle: user.handle,
            initials: user.initials,
            accent: user.accent,
            avatarDataUrl: user.avatarDataUrl,
            currentBook: user.currentBook,
            habitOrder: user.habitOrder,
            fourthWorkoutSlot: user.fourthWorkoutSlot,
          });
        }
      }
      return { user };
    });
  }

  async createCrew(uid, payload = {}) {
    return this.#mutate(async () => {
      const user = await this.#getUser(uid);
      if (!user) throw httpError(400, "Complete profile bootstrap first.");

      const isSolo = Boolean(payload.isSolo);
      const crewId = `crew_${crypto.randomBytes(5).toString("hex")}`;
      const inviteCode = isSolo ? null : await this.#generateUniqueInviteCode();
      const title =
        String(payload.title || (isSolo ? `${user.displayName}'s 75 Soft` : "My 75 Soft Crew"))
          .trim()
          .slice(0, 48) || "75 Soft";
      const timeZone = isValidTimeZone(payload.timeZone) ? String(payload.timeZone) : DEFAULT_TIME_ZONE;
      const startDate = ISO_DATE_RE.test(String(payload.startDate || ""))
        ? String(payload.startDate)
        : new Date().toISOString().slice(0, 10);
      const weeklyCheatMealLimit = clamp(
        Number.isFinite(Number(payload.weeklyCheatMealLimit))
          ? Math.trunc(Number(payload.weeklyCheatMealLimit))
          : DEFAULT_WEEKLY_CHEAT_LIMIT,
        0,
        7
      );
      const nowIso = new Date().toISOString();
      const memberObj = {
        uid,
        displayName: user.displayName,
        handle: user.handle,
        initials: user.initials,
        accent: user.accent,
        avatarDataUrl: user.avatarDataUrl,
        currentBook: user.currentBook,
        habitOrder: user.habitOrder,
        fourthWorkoutSlot: user.fourthWorkoutSlot,
        role: "host",
        joinedAt: nowIso,
      };
      const crew = {
        id: crewId,
        title,
        startDate,
        timeZone,
        totalDays: TOTAL_DAYS,
        weeklyCheatMealLimit,
        hostUid: uid,
        inviteCode,
        isSolo,
        isLegacy: false,
        memberCount: 1,
        createdAt: nowIso,
      };
      await this.#saveCrewHeader({ ...crew, members: { [uid]: memberObj } });
      await this.#setCrewMember(crewId, uid, memberObj);
      if (inviteCode) {
        await this.#setInvite(inviteCode, {
          code: inviteCode,
          crewId,
          createdByUid: uid,
          active: true,
          createdAt: nowIso,
        });
      }
      const nextCrewIds = Array.from(new Set([...(user.crewIds || []), crewId]));
      user.crewIds = nextCrewIds;
      user.activeCrewId = crewId;
      user.updatedAt = nowIso;
      await this.#setUser(uid, user);
      return { crew: formatCrewMeta({ ...crew, members: { [uid]: memberObj } }), inviteCode };
    });
  }

  #v1PostToV2Post(v1Post, claims = {}) {
    if (!v1Post || !v1Post.id) return null;
    const mapUid = (mId) => claims[mId]?.uid || `legacy_${mId}`;
    const likes = Array.isArray(v1Post.likeMemberIds) ? v1Post.likeMemberIds : [];
    const kudosUids = Array.from(new Set(likes.filter(Boolean).map(mapUid)));
    const durationMinutes = clamp(Math.round(Number(v1Post.durationMinutes) || 0), 0, 1440);
    return {
      id: String(v1Post.id),
      authorUid: mapUid(v1Post.authorMemberId),
      crewId: LEGACY_CREW_ID,
      visibility: "followers",
      type: v1Post.tag === "5/5 Day" ? "perfect_day" : "workout",
      day: clamp(Math.trunc(Number(v1Post.day) || 1), 1, TOTAL_DAYS),
      title: String(v1Post.title || "Training Session").trim().slice(0, 80) || "Training Session",
      tag: String(v1Post.tag || "Workout").trim().slice(0, 40) || "Workout",
      iconSlug:
        typeof v1Post.iconSlug === "string" && v1Post.iconSlug.trim()
          ? v1Post.iconSlug.trim().slice(0, 40)
          : "strength",
      durationMinutes,
      calories: v1Post.calories != null && Number.isFinite(Number(v1Post.calories)) ? Math.round(Number(v1Post.calories)) : null,
      distanceMiles:
        v1Post.distanceMiles != null && Number.isFinite(Number(v1Post.distanceMiles)) && Number(v1Post.distanceMiles) > 0
          ? Math.round(Number(v1Post.distanceMiles) * 100) / 100
          : null,
      totalVolume:
        v1Post.totalVolume != null && Number.isFinite(Number(v1Post.totalVolume))
          ? Math.round(Number(v1Post.totalVolume))
          : null,
      doneSets: clamp(Math.trunc(Number(v1Post.doneSets) || 0), 0, 500),
      metrics: Array.isArray(v1Post.metrics) && v1Post.metrics.length
        ? v1Post.metrics.slice(0, 4)
        : [{ label: "Duration", val: `${durationMinutes} / 45m` }],
      exercises: Array.isArray(v1Post.exercises) ? v1Post.exercises.slice(0, 30) : [],
      caption: "",
      kudosUids,
      createdAt: typeof v1Post.createdAt === "string" && v1Post.createdAt ? v1Post.createdAt : new Date().toISOString(),
    };
  }

  #v1PlanToV2Plan(v1Plan, claims = {}) {
    if (!v1Plan || !v1Plan.id) return null;
    const authorUid = claims[v1Plan.authorId]?.uid || `legacy_${v1Plan.authorId}`;
    return sanitizeTrainingPlan(
      {
        ...v1Plan,
        authorId: authorUid,
        crewId: LEGACY_CREW_ID,
      },
      {
        id: v1Plan.id,
        shareId: v1Plan.shareId,
        authorId: authorUid,
        authorName: v1Plan.authorName || "Athlete",
        crewId: LEGACY_CREW_ID,
      }
    );
  }

  async #updateCheerDoc(crewId, cheer) {
    if (this.backend === "firestore") {
      await this.db.collection("crews").doc(crewId).collection("cheers").doc(String(cheer.id)).set(cheer);
    } else if (this.data.crews[crewId]) {
      const list = this.data.crews[crewId].cheers || [];
      const idx = list.findIndex((c) => c.id === cheer.id);
      if (idx >= 0) list[idx] = cheer;
      else list.unshift(cheer);
    }
  }

  async resolveLegacyMemberId(uid) {
    await this.ready();
    const s = String(uid || "").trim();
    if (!s) return null;
    if (s.startsWith("legacy_")) return s.slice("legacy_".length) || null;
    const claims = await this.#listLegacyClaims();
    for (const [v1MemberId, c] of Object.entries(claims)) {
      if (c?.uid === s) return v1MemberId;
    }
    const crewMember =
      this.backend === "firestore"
        ? (await this.db.collection("crews").doc(LEGACY_CREW_ID).collection("members").doc(s).get()).data()
        : this.data.crews[LEGACY_CREW_ID]?.members?.[s];
    return crewMember?.legacyMemberId || null;
  }

  async resolveLegacyV2Uid(v1MemberId) {
    await this.ready();
    const claim = await this.#getLegacyClaim(String(v1MemberId || "").trim());
    return claim?.uid || `legacy_${v1MemberId}`;
  }

  async #reconcileLegacyFromV1Inner(legacyCrew, v1State, claims = null) {
    if (!legacyCrew || !v1State || !Array.isArray(v1State.members)) return;
    const claimsMap = claims || (await this.#listLegacyClaims());
    const nowIso = new Date().toISOString();
    let headerChanged = false;

    for (const m of v1State.members) {
      const targetUid = claimsMap[m.id]?.uid || `legacy_${m.id}`;
      if (!legacyCrew.members?.[targetUid] && !legacyCrew.members?.[`legacy_${m.id}`]) {
        const placeholderUid = `legacy_${m.id}`;
        const mObj = {
          uid: placeholderUid,
          displayName: m.name,
          handle: sanitizeHandle(m.name),
          initials: m.initials || makeInitials(m.name),
          accent: m.accent || "#E05A3A",
          avatarDataUrl: m.avatarDataUrl ?? null,
          currentBook: m.currentBook || "",
          habitOrder: sanitizeHabitOrder(m.habitOrder),
          fourthWorkoutSlot: sanitizeFourthWorkoutSlot(m.fourthWorkoutSlot),
          role: m.isHost ? "host" : "member",
          isUnclaimedLegacy: true,
          legacyMemberId: m.id,
          joinedAt: nowIso,
        };
        legacyCrew.members[placeholderUid] = mObj;
        await this.#setCrewMember(LEGACY_CREW_ID, placeholderUid, mObj);
        headerChanged = true;
      }
    }
    if (headerChanged) {
      await this.#saveCrewHeader(legacyCrew);
    }

    for (const [k, e] of Object.entries(v1State.entries || {})) {
      const sep = k.lastIndexOf(":");
      if (sep === -1) continue;
      const mId = k.slice(0, sep);
      const day = Math.trunc(Number(k.slice(sep + 1)) || 1);
      const targetUid = claimsMap[mId]?.uid || `legacy_${mId}`;
      const existing = legacyCrew.entries?.[`${targetUid}:${day}`];
      const v1Ts = String(e?.updatedAt || "");
      const v2Ts = String(existing?.updatedAt || "");
      if (!existing || (v1Ts && v1Ts > v2Ts)) {
        const cloned = {
          ...emptyEntry(),
          ...e,
          uid: targetUid,
          memberId: targetUid,
          day,
          workoutMinutes: computeLegacyWorkoutMinutes(e),
        };
        legacyCrew.entries[`${targetUid}:${day}`] = cloned;
        await this.#setCrewEntry(LEGACY_CREW_ID, targetUid, day, cloned);
      }
    }

    const existingCheerIds = new Set((legacyCrew.cheers || []).map((c) => String(c.id)));
    let maxCheerSeq = (legacyCrew.cheers || []).reduce((m, c) => Math.max(m, Number(c.seq) || 0), 0);
    for (const chItem of v1State.cheers || []) {
      const cid = String(chItem.id || "");
      if (!cid || existingCheerIds.has(cid)) continue;
      maxCheerSeq += 1;
      const cheer = {
        id: cid,
        fromUid: claimsMap[chItem.fromMemberId]?.uid || `legacy_${chItem.fromMemberId}`,
        toUid: claimsMap[chItem.toMemberId]?.uid || `legacy_${chItem.toMemberId}`,
        day: clamp(Math.trunc(Number(chItem.day) || 1), 1, TOTAL_DAYS),
        message: String(chItem.message || "").slice(0, 140),
        createdAt: chItem.createdAt || nowIso,
        seq: chItem.seq || maxCheerSeq,
      };
      legacyCrew.cheers.push(cheer);
      existingCheerIds.add(cid);
      await this.#addCheerDoc(LEGACY_CREW_ID, cheer);
    }

    if (Array.isArray(v1State.feedPosts) && v1State.feedPosts.length > 0) {
      const existingPosts = await this.#listAllFeedPosts(200);
      const existingPostIds = new Set(existingPosts.map((p) => String(p.id)));
      for (const fp of v1State.feedPosts) {
        if (!fp?.id || existingPostIds.has(String(fp.id))) continue;
        const mapped = this.#v1PostToV2Post(fp, claimsMap);
        if (mapped) {
          await this.#setFeedPost(mapped);
          existingPostIds.add(mapped.id);
        }
      }
    }

    if (Array.isArray(v1State.trainingPlans) && v1State.trainingPlans.length > 0) {
      const existingPlans = await this.#listAllPlans();
      const existingPlanIds = new Set(existingPlans.map((p) => String(p.id)));
      for (const vp of v1State.trainingPlans) {
        if (!vp?.id || existingPlanIds.has(String(vp.id))) continue;
        const mapped = this.#v1PlanToV2Plan(vp, claimsMap);
        if (mapped) {
          await this.#setPlan(mapped);
          existingPlanIds.add(mapped.id);
        }
      }
    }
  }

  async reconcileLegacyFromV1(v1State) {
    if (!v1State || !Array.isArray(v1State.members)) return;
    return this.#mutate(async () => {
      const legacyCrew = await this.#getCrew(LEGACY_CREW_ID);
      if (!legacyCrew) return;
      await this.#reconcileLegacyFromV1Inner(legacyCrew, v1State);
    });
  }

  async collectNewerLegacyUpdatesForV1(v1State) {
    await this.ready();
    if (!v1State || !Array.isArray(v1State.members)) return null;
    const legacyCrew = await this.#getCrew(LEGACY_CREW_ID);
    if (!legacyCrew) return null;

    const claims = await this.#listLegacyClaims();
    const uidToLegacy = new Map();
    for (const [mId, c] of Object.entries(claims)) {
      if (c?.uid) uidToLegacy.set(c.uid, mId);
    }
    for (const [mUid, m] of Object.entries(legacyCrew.members || {})) {
      if (m?.legacyMemberId) uidToLegacy.set(mUid, m.legacyMemberId);
      else if (mUid.startsWith("legacy_")) uidToLegacy.set(mUid, mUid.slice("legacy_".length));
    }
    const validV1Members = new Set(v1State.members.map((m) => m.id));
    const mapUidToV1 = (u) => {
      const mId = uidToLegacy.get(u) || (String(u || "").startsWith("legacy_") ? String(u).slice("legacy_".length) : null);
      return mId && validV1Members.has(mId) ? mId : null;
    };

    const entries = [];
    for (const [k, e] of Object.entries(legacyCrew.entries || {})) {
      const sep = k.lastIndexOf(":");
      if (sep === -1) continue;
      const u = k.slice(0, sep);
      const day = Math.trunc(Number(k.slice(sep + 1)) || e.day || 1);
      const v1MemberId = mapUidToV1(u);
      if (!v1MemberId) continue;
      const v1Existing = v1State.entries?.[`${v1MemberId}:${day}`];
      const v2Ts = String(e?.updatedAt || "");
      const v1Ts = String(v1Existing?.updatedAt || "");
      if (v2Ts && (!v1Existing || v2Ts > v1Ts)) {
        entries.push({ memberId: v1MemberId, day, entry: e });
      }
    }

    const v1PostIds = new Set((v1State.feedPosts || []).map((p) => String(p.id)));
    const allPosts = await this.#listAllFeedPosts(200);
    const posts = [];
    for (const p of allPosts) {
      if (p.crewId !== LEGACY_CREW_ID || v1PostIds.has(String(p.id))) continue;
      const authorMemberId = mapUidToV1(p.authorUid);
      if (!authorMemberId) continue;
      posts.push({ post: p, authorMemberId, likeMemberIds: (p.kudosUids || []).map(mapUidToV1).filter(Boolean) });
    }

    const v1CheerIds = new Set((v1State.cheers || []).map((c) => String(c.id)));
    const cheers = [];
    for (const c of legacyCrew.cheers || []) {
      if (!c?.id || v1CheerIds.has(String(c.id))) continue;
      const fromMemberId = mapUidToV1(c.fromUid);
      const toMemberId = mapUidToV1(c.toUid);
      if (!fromMemberId || !toMemberId) continue;
      cheers.push({
        id: c.id,
        fromMemberId,
        toMemberId,
        day: c.day,
        message: c.message,
        createdAt: c.createdAt,
      });
    }

    const v1PlanIds = new Set((v1State.trainingPlans || []).map((p) => String(p.id)));
    const allPlans = await this.#listAllPlans();
    const plans = [];
    for (const pl of allPlans) {
      if (pl.crewId !== LEGACY_CREW_ID || v1PlanIds.has(String(pl.id))) continue;
      const authorId = mapUidToV1(pl.authorId);
      if (!authorId) continue;
      plans.push({ ...pl, authorId, crewId: "default" });
    }

    if (!entries.length && !posts.length && !cheers.length && !plans.length) return null;
    return { entries, posts, cheers, plans };
  }

  /* ---------- Targeted V1 -> V2 Write-Through Helpers ---------- */

  async mirrorFromV1Entry(v1MemberId, dayNum, v1Entry) {
    return this.#mutate(async () => {
      const legacyCrew = await this.#getCrewHeader(LEGACY_CREW_ID);
      if (!legacyCrew) return;
      const claim = await this.#getLegacyClaim(v1MemberId);
      const targetUid = claim?.uid || `legacy_${v1MemberId}`;
      const day = clamp(Math.trunc(Number(dayNum) || 1), 1, TOTAL_DAYS);
      const cloned = {
        ...emptyEntry(),
        ...v1Entry,
        uid: targetUid,
        memberId: targetUid,
        day,
        workoutMinutes: computeLegacyWorkoutMinutes(v1Entry),
      };
      await this.#setCrewEntry(LEGACY_CREW_ID, targetUid, day, cloned);
    });
  }

  async mirrorFromV1FeedPost(v1Post) {
    return this.#mutate(async () => {
      const legacyCrew = await this.#getCrewHeader(LEGACY_CREW_ID);
      if (!legacyCrew || !v1Post?.id) return;
      const claims = await this.#listLegacyClaims();
      const mapped = this.#v1PostToV2Post(v1Post, claims);
      if (mapped) await this.#setFeedPost(mapped);
    });
  }

  async mirrorFromV1FeedLike(postId, v1MemberId, liked) {
    return this.#mutate(async () => {
      const legacyCrew = await this.#getCrewHeader(LEGACY_CREW_ID);
      if (!legacyCrew || !postId || !v1MemberId) return;
      const post = await this.#getFeedPost(postId);
      if (!post) return;
      const claim = await this.#getLegacyClaim(v1MemberId);
      const targetUid = claim?.uid || `legacy_${v1MemberId}`;
      const list = Array.isArray(post.kudosUids) ? [...post.kudosUids] : [];
      const idx = list.indexOf(targetUid);
      let changed = false;
      if (liked && idx === -1) {
        list.push(targetUid);
        changed = true;
      } else if (!liked && idx >= 0) {
        list.splice(idx, 1);
        changed = true;
      }
      if (changed) {
        post.kudosUids = list;
        await this.#setFeedPost(post);
      }
    });
  }

  async mirrorFromV1DeleteFeedPost(postId) {
    return this.#mutate(async () => {
      const legacyCrew = await this.#getCrewHeader(LEGACY_CREW_ID);
      if (!legacyCrew || !postId) return;
      await this.#deleteFeedPostDoc(String(postId));
    });
  }

  async mirrorFromV1Cheer(v1Cheer) {
    return this.#mutate(async () => {
      const legacyCrew = await this.#getCrew(LEGACY_CREW_ID);
      if (!legacyCrew || !v1Cheer?.id) return;
      if ((legacyCrew.cheers || []).some((c) => c.id === v1Cheer.id)) return;
      const claims = await this.#listLegacyClaims();
      const maxSeq = (legacyCrew.cheers || []).reduce((m, c) => Math.max(m, Number(c.seq) || 0), 0);
      const cheer = {
        id: String(v1Cheer.id),
        fromUid: claims[v1Cheer.fromMemberId]?.uid || `legacy_${v1Cheer.fromMemberId}`,
        toUid: claims[v1Cheer.toMemberId]?.uid || `legacy_${v1Cheer.toMemberId}`,
        day: clamp(Math.trunc(Number(v1Cheer.day) || 1), 1, TOTAL_DAYS),
        message: String(v1Cheer.message || "").slice(0, 140),
        createdAt: v1Cheer.createdAt || new Date().toISOString(),
        seq: maxSeq + 1,
      };
      await this.#addCheerDoc(LEGACY_CREW_ID, cheer);
    });
  }

  async mirrorFromV1MemberAdded(v1Member) {
    return this.#mutate(async () => {
      const legacyCrew = await this.#getCrew(LEGACY_CREW_ID);
      if (!legacyCrew || !v1Member?.id) return;
      const placeholderUid = `legacy_${v1Member.id}`;
      if (legacyCrew.members?.[placeholderUid]) return;
      const mObj = {
        uid: placeholderUid,
        displayName: v1Member.name,
        handle: sanitizeHandle(v1Member.name),
        initials: v1Member.initials || makeInitials(v1Member.name),
        accent: v1Member.accent || "#E05A3A",
        avatarDataUrl: v1Member.avatarDataUrl ?? null,
        currentBook: v1Member.currentBook || "",
        habitOrder: sanitizeHabitOrder(v1Member.habitOrder),
        fourthWorkoutSlot: sanitizeFourthWorkoutSlot(v1Member.fourthWorkoutSlot),
        role: v1Member.isHost ? "host" : "member",
        isUnclaimedLegacy: true,
        legacyMemberId: v1Member.id,
        joinedAt: new Date().toISOString(),
      };
      legacyCrew.members[placeholderUid] = mObj;
      await this.#setCrewMember(LEGACY_CREW_ID, placeholderUid, mObj);
      await this.#saveCrewHeader(legacyCrew);
    });
  }

  async mirrorFromV1MemberUpdated(v1Member) {
    return this.#mutate(async () => {
      const legacyCrew = await this.#getCrew(LEGACY_CREW_ID);
      if (!legacyCrew || !v1Member?.id) return;
      const claim = await this.#getLegacyClaim(v1Member.id);
      const targetUid = claim?.uid || `legacy_${v1Member.id}`;
      const existing = legacyCrew.members?.[targetUid];
      if (existing) {
        const updated = {
          ...existing,
          displayName: v1Member.name || existing.displayName,
          initials: v1Member.initials || makeInitials(v1Member.name || existing.displayName),
          accent: HEX_COLOR_RE.test(String(v1Member.accent || "")) ? v1Member.accent : existing.accent,
          avatarDataUrl: v1Member.avatarDataUrl !== undefined ? v1Member.avatarDataUrl : existing.avatarDataUrl,
          currentBook: v1Member.currentBook !== undefined ? String(v1Member.currentBook || "") : existing.currentBook,
          habitOrder: v1Member.habitOrder !== undefined ? sanitizeHabitOrder(v1Member.habitOrder) : existing.habitOrder,
          fourthWorkoutSlot:
            v1Member.fourthWorkoutSlot !== undefined
              ? sanitizeFourthWorkoutSlot(v1Member.fourthWorkoutSlot)
              : existing.fourthWorkoutSlot,
        };
        await this.#setCrewMember(LEGACY_CREW_ID, targetUid, updated);
      }
      if (claim?.uid) {
        const user = await this.#getUser(claim.uid);
        if (user) {
          if (v1Member.name) {
            user.displayName = v1Member.name;
            user.initials = v1Member.initials || makeInitials(v1Member.name);
          }
          if (HEX_COLOR_RE.test(String(v1Member.accent || ""))) user.accent = v1Member.accent;
          if (v1Member.avatarDataUrl !== undefined) user.avatarDataUrl = v1Member.avatarDataUrl;
          if (v1Member.currentBook !== undefined) user.currentBook = String(v1Member.currentBook || "");
          if (v1Member.habitOrder !== undefined) user.habitOrder = sanitizeHabitOrder(v1Member.habitOrder) || user.habitOrder;
          if (v1Member.fourthWorkoutSlot !== undefined) {
            user.fourthWorkoutSlot = sanitizeFourthWorkoutSlot(v1Member.fourthWorkoutSlot);
          }
          user.updatedAt = new Date().toISOString();
          await this.#setUser(claim.uid, user);
        }
      }
    });
  }

  async mirrorFromV1PlanUpsert(v1Plan) {
    return this.#mutate(async () => {
      const legacyCrew = await this.#getCrewHeader(LEGACY_CREW_ID);
      if (!legacyCrew || !v1Plan?.id) return;
      const claims = await this.#listLegacyClaims();
      const mapped = this.#v1PlanToV2Plan(v1Plan, claims);
      if (mapped) await this.#setPlan(mapped);
    });
  }

  async mirrorFromV1PlanDelete(planId) {
    return this.#mutate(async () => {
      const legacyCrew = await this.#getCrewHeader(LEGACY_CREW_ID);
      if (!legacyCrew || !planId) return;
      await this.#deletePlan(String(planId));
    });
  }

  async claimLegacyProfile(uid, v1MemberId, v1State) {
    return this.#mutate(async () => {
      const user = await this.#getUser(uid);
      if (!user) throw httpError(400, "Complete profile bootstrap first.");
      if (!v1State || !Array.isArray(v1State.members)) {
        throw httpError(404, "V1 legacy data not available.");
      }
      const v1Member = v1State.members.find((m) => m.id === v1MemberId);
      if (!v1Member) throw httpError(404, "Legacy profile not found.");

      const existingClaim = await this.#getLegacyClaim(v1MemberId);
      if (existingClaim && existingClaim.uid !== uid) {
        throw httpError(409, "That legacy profile has already been claimed.");
      }

      const nowIso = new Date().toISOString();
      const claims = await this.#listLegacyClaims();
      // Non-destructively ensure /crews/legacy-dec2026 exists by cloning V1 snapshot read-only
      let legacyCrew = await this.#getCrew(LEGACY_CREW_ID);
      if (!legacyCrew) {
        const ch = v1State.challenge || {};
        const inviteCode = await this.#generateUniqueInviteCode();
        legacyCrew = {
          id: LEGACY_CREW_ID,
          title: ch.title || "Beyond (Founding Crew)",
          startDate: ch.startDate || DEFAULT_START_DATE,
          timeZone: ch.timeZone || DEFAULT_TIME_ZONE,
          totalDays: ch.totalDays || TOTAL_DAYS,
          weeklyCheatMealLimit: ch.weeklyCheatMealLimit ?? DEFAULT_WEEKLY_CHEAT_LIMIT,
          hostUid: uid,
          inviteCode,
          isSolo: false,
          isLegacy: true,
          memberCount: v1State.members.length,
          createdAt: nowIso,
          members: {},
          entries: {},
          cheers: [],
        };
        await this.#saveCrewHeader(legacyCrew);
        await this.#setInvite(inviteCode, {
          code: inviteCode,
          crewId: LEGACY_CREW_ID,
          createdByUid: uid,
          active: true,
          createdAt: nowIso,
        });
        for (const m of v1State.members) {
          const placeholderUid = `legacy_${m.id}`;
          const mObj = {
            uid: placeholderUid,
            displayName: m.name,
            handle: sanitizeHandle(m.name),
            initials: m.initials || makeInitials(m.name),
            accent: m.accent || "#E05A3A",
            avatarDataUrl: m.avatarDataUrl ?? null,
            currentBook: m.currentBook || "",
            habitOrder: sanitizeHabitOrder(m.habitOrder),
            fourthWorkoutSlot: sanitizeFourthWorkoutSlot(m.fourthWorkoutSlot),
            role: m.isHost ? "host" : "member",
            isUnclaimedLegacy: true,
            legacyMemberId: m.id,
            joinedAt: nowIso,
          };
          legacyCrew.members[placeholderUid] = mObj;
          await this.#setCrewMember(LEGACY_CREW_ID, placeholderUid, mObj);
        }
        // Clone V1 entries read-only into placeholder slots
        for (const [k, e] of Object.entries(v1State.entries || {})) {
          const sep = k.lastIndexOf(":");
          if (sep === -1) continue;
          const mId = k.slice(0, sep);
          const day = Math.trunc(Number(k.slice(sep + 1)) || 1);
          const placeholderUid = `legacy_${mId}`;
          const cloned = {
            ...emptyEntry(),
            ...e,
            uid: placeholderUid,
            memberId: placeholderUid,
            day,
            workoutMinutes: computeLegacyWorkoutMinutes(e),
          };
          legacyCrew.entries[`${placeholderUid}:${day}`] = cloned;
          await this.#setCrewEntry(LEGACY_CREW_ID, placeholderUid, day, cloned);
        }
        for (const chItem of v1State.cheers || []) {
          const cheer = {
            id: chItem.id || `c_${crypto.randomBytes(4).toString("hex")}`,
            fromUid: `legacy_${chItem.fromMemberId}`,
            toUid: `legacy_${chItem.toMemberId}`,
            day: chItem.day || 1,
            message: chItem.message || "",
            createdAt: chItem.createdAt || nowIso,
            seq: chItem.seq || 1,
          };
          legacyCrew.cheers.push(cheer);
          await this.#addCheerDoc(LEGACY_CREW_ID, cheer);
        }
        // Clone V1 feedPosts into /feed
        for (const fp of v1State.feedPosts || []) {
          const mappedPost = this.#v1PostToV2Post(fp, claims);
          if (mappedPost) await this.#setFeedPost(mappedPost);
        }
        // Clone V1 trainingPlans into /plans & /sharedPlans
        for (const vp of v1State.trainingPlans || []) {
          const mappedPlan = this.#v1PlanToV2Plan(vp, claims);
          if (mappedPlan) {
            await this.#setPlan(mappedPlan);
            await this.#setSharedPlan(mappedPlan);
          }
        }
      } else {
        await this.#reconcileLegacyFromV1Inner(legacyCrew, v1State, claims);
      }

      // Bind placeholder member + entries + cheers + feed posts + plans to real uid (leaving V1 untouched!)
      const placeholderUid = `legacy_${v1MemberId}`;
      const existingPlaceholder = legacyCrew.members?.[placeholderUid];
      const claimedMember = {
        uid,
        displayName: existingPlaceholder?.displayName || v1Member.name || user.displayName,
        handle: user.handle || sanitizeHandle(v1Member.name),
        initials: existingPlaceholder?.initials || v1Member.initials || user.initials,
        accent: existingPlaceholder?.accent || v1Member.accent || user.accent,
        avatarDataUrl: existingPlaceholder?.avatarDataUrl ?? v1Member.avatarDataUrl ?? user.avatarDataUrl,
        currentBook: existingPlaceholder?.currentBook || v1Member.currentBook || user.currentBook,
        habitOrder: sanitizeHabitOrder(existingPlaceholder?.habitOrder || v1Member.habitOrder) || user.habitOrder,
        fourthWorkoutSlot: sanitizeFourthWorkoutSlot(existingPlaceholder?.fourthWorkoutSlot || v1Member.fourthWorkoutSlot),
        role: v1Member.isHost ? "host" : existingPlaceholder?.role || "member",
        isUnclaimedLegacy: false,
        legacyMemberId: v1MemberId,
        joinedAt: existingPlaceholder?.joinedAt || nowIso,
      };
      if (existingPlaceholder) {
        await this.#deleteCrewMember(LEGACY_CREW_ID, placeholderUid);
      }
      await this.#setCrewMember(LEGACY_CREW_ID, uid, claimedMember);

      // Copy placeholder entries to real uid
      for (const [k, e] of Object.entries(legacyCrew.entries || {})) {
        if (!k.startsWith(`${placeholderUid}:`)) continue;
        const day = Number(k.slice(placeholderUid.length + 1)) || e.day || 1;
        await this.#setCrewEntry(LEGACY_CREW_ID, uid, day, { ...e, uid, memberId: uid, day });
        if (this.backend === "firestore") {
          await this.db.collection("crews").doc(LEGACY_CREW_ID).collection("entries").doc(k).delete();
        } else {
          delete this.data.crews[LEGACY_CREW_ID].entries[k];
        }
      }

      // Re-attribute placeholder cheers to real uid
      for (const chItem of legacyCrew.cheers || []) {
        let changed = false;
        const nextCheer = { ...chItem };
        if (nextCheer.fromUid === placeholderUid) {
          nextCheer.fromUid = uid;
          changed = true;
        }
        if (nextCheer.toUid === placeholderUid) {
          nextCheer.toUid = uid;
          changed = true;
        }
        if (changed) {
          await this.#updateCheerDoc(LEGACY_CREW_ID, nextCheer);
        }
      }

      // Re-attribute placeholder feed posts & kudos to real uid
      const allPosts = await this.#listAllFeedPosts(200);
      for (const p of allPosts) {
        if (p.crewId !== LEGACY_CREW_ID) continue;
        let changed = false;
        const nextPost = { ...p };
        if (nextPost.authorUid === placeholderUid) {
          nextPost.authorUid = uid;
          changed = true;
        }
        if (Array.isArray(nextPost.kudosUids) && nextPost.kudosUids.includes(placeholderUid)) {
          nextPost.kudosUids = Array.from(
            new Set(nextPost.kudosUids.map((id) => (id === placeholderUid ? uid : id)))
          );
          changed = true;
        }
        if (changed) await this.#setFeedPost(nextPost);
      }

      // Re-attribute placeholder Training Plans to real uid
      const allPlans = await this.#listAllPlans();
      for (const pl of allPlans) {
        if (pl.crewId === LEGACY_CREW_ID && pl.authorId === placeholderUid) {
          const nextPlan = { ...pl, authorId: uid };
          await this.#setPlan(nextPlan);
          if (nextPlan.shareId) await this.#setSharedPlan(nextPlan);
        }
      }

      if (v1Member.isHost) {
        legacyCrew.hostUid = uid;
      }
      legacyCrew.members[uid] = claimedMember;
      delete legacyCrew.members[placeholderUid];
      await this.#saveCrewHeader(legacyCrew);

      await this.#setLegacyClaim(v1MemberId, { v1MemberId, uid, crewId: LEGACY_CREW_ID, claimedAt: nowIso });

      // Update user profile from legacy profile if user hasn't customized yet
      user.displayName = claimedMember.displayName;
      user.initials = claimedMember.initials;
      user.accent = claimedMember.accent;
      if (claimedMember.avatarDataUrl && !user.avatarDataUrl) user.avatarDataUrl = claimedMember.avatarDataUrl;
      if (claimedMember.currentBook && !user.currentBook) user.currentBook = claimedMember.currentBook;
      if (claimedMember.habitOrder) user.habitOrder = claimedMember.habitOrder;
      if (claimedMember.fourthWorkoutSlot) user.fourthWorkoutSlot = claimedMember.fourthWorkoutSlot;
      user.crewIds = Array.from(new Set([...(user.crewIds || []), LEGACY_CREW_ID]));
      user.activeCrewId = LEGACY_CREW_ID;
      user.updatedAt = nowIso;
      await this.#setUser(uid, user);

      return { crew: formatCrewMeta(legacyCrew), user, claimedMemberId: v1MemberId };
    });
  }

  async getInvitePreview(code) {
    await this.ready();
    const inv = await this.#getInvite(code);
    if (!inv || !inv.active) {
      throw httpError(404, "Invite code is invalid or expired.");
    }
    const crew = await this.#getCrewHeader(inv.crewId);
    if (!crew) throw httpError(404, "Crew no longer exists.");
    return {
      code: inv.code,
      crewId: crew.id,
      title: crew.title,
      memberCount: crew.memberCount || 1,
      startDate: crew.startDate,
      timeZone: crew.timeZone,
      active: true,
    };
  }

  async joinCrewByInvite(uid, code) {
    return this.#mutate(async () => {
      const user = await this.#getUser(uid);
      if (!user) throw httpError(400, "Complete profile bootstrap first.");
      const inv = await this.#getInvite(code);
      if (!inv || !inv.active) throw httpError(404, "Invite code is invalid or expired.");
      const crew = await this.#getCrew(inv.crewId);
      if (!crew) throw httpError(404, "Crew no longer exists.");

      if (!crew.members[uid]) {
        if (Object.keys(crew.members).length >= MAX_CREW_MEMBERS) {
          throw httpError(409, `This crew is at the ${MAX_CREW_MEMBERS}-member limit.`);
        }
        const memberObj = {
          uid,
          displayName: user.displayName,
          handle: user.handle,
          initials: user.initials,
          accent: user.accent,
          avatarDataUrl: user.avatarDataUrl,
          currentBook: user.currentBook,
          habitOrder: user.habitOrder,
          fourthWorkoutSlot: user.fourthWorkoutSlot,
          role: "member",
          joinedAt: new Date().toISOString(),
        };
        crew.members[uid] = memberObj;
        await this.#setCrewMember(crew.id, uid, memberObj);
        await this.#saveCrewHeader(crew);
      }

      user.crewIds = Array.from(new Set([...(user.crewIds || []), crew.id]));
      user.activeCrewId = crew.id;
      user.updatedAt = new Date().toISOString();
      await this.#setUser(uid, user);
      return { crew: formatCrewMeta(crew), user };
    });
  }

  async updateCrew(uid, crewId, patch = {}) {
    return this.#mutate(async () => {
      const crew = await this.#getCrew(crewId);
      if (!crew) throw httpError(404, "Crew not found.");
      if (crew.hostUid !== uid && crew.members?.[uid]?.role !== "host") {
        throw httpError(403, "Only the crew host can update settings.");
      }
      if (patch.title !== undefined) {
        const t = String(patch.title || "").trim().slice(0, 48);
        if (t) crew.title = t;
      }
      if (patch.startDate !== undefined && ISO_DATE_RE.test(String(patch.startDate))) {
        crew.startDate = String(patch.startDate);
      }
      if (patch.timeZone !== undefined && isValidTimeZone(patch.timeZone)) {
        crew.timeZone = String(patch.timeZone);
      }
      if (patch.weeklyCheatMealLimit !== undefined) {
        crew.weeklyCheatMealLimit = clamp(Math.trunc(Number(patch.weeklyCheatMealLimit) || 0), 0, 7);
      }
      if (patch.regenerateInvite) {
        if (crew.inviteCode) {
          const oldInv = await this.#getInvite(crew.inviteCode);
          if (oldInv) await this.#setInvite(crew.inviteCode, { ...oldInv, active: false });
        }
        const nextCode = await this.#generateUniqueInviteCode();
        crew.inviteCode = nextCode;
        crew.isSolo = false;
        await this.#setInvite(nextCode, {
          code: nextCode,
          crewId,
          createdByUid: uid,
          active: true,
          createdAt: new Date().toISOString(),
        });
      }
      await this.#saveCrewHeader(crew);
      return { crew: formatCrewMeta(crew) };
    });
  }

  async leaveCrew(uid, crewId) {
    return this.#mutate(async () => {
      const crew = await this.#getCrew(crewId);
      if (!crew) throw httpError(404, "Crew not found.");
      if (!crew.members?.[uid]) throw httpError(404, "Not a member of this crew.");
      delete crew.members[uid];
      await this.#deleteCrewMember(crewId, uid);

      const remaining = Object.values(crew.members);
      if (remaining.length > 0 && crew.hostUid === uid) {
        const nextHost = remaining.find((m) => !m.isUnclaimedLegacy) || remaining[0];
        nextHost.role = "host";
        crew.hostUid = nextHost.uid;
        await this.#setCrewMember(crewId, nextHost.uid, nextHost);
      }
      if (remaining.length === 0 && crew.inviteCode) {
        const inv = await this.#getInvite(crew.inviteCode);
        if (inv) await this.#setInvite(crew.inviteCode, { ...inv, active: false });
      }
      await this.#saveCrewHeader(crew);

      const user = await this.#getUser(uid);
      if (user) {
        user.crewIds = (user.crewIds || []).filter((id) => id !== crewId);
        if (user.activeCrewId === crewId) user.activeCrewId = user.crewIds[0] || null;
        await this.#setUser(uid, user);
      }
      return { ok: true, activeCrewId: user?.activeCrewId || null };
    });
  }

  async removeCrewMember(hostUid, crewId, targetUid) {
    return this.#mutate(async () => {
      const crew = await this.#getCrew(crewId);
      if (!crew) throw httpError(404, "Crew not found.");
      if (crew.hostUid !== hostUid && crew.members?.[hostUid]?.role !== "host") {
        throw httpError(403, "Only the crew host can remove members.");
      }
      if (targetUid === hostUid) throw httpError(400, "Use Leave Crew to exit yourself.");
      if (!crew.members?.[targetUid]) throw httpError(404, "Member not found.");
      delete crew.members[targetUid];
      await this.#deleteCrewMember(crewId, targetUid);
      await this.#saveCrewHeader(crew);
      const targetUser = await this.#getUser(targetUid);
      if (targetUser) {
        targetUser.crewIds = (targetUser.crewIds || []).filter((id) => id !== crewId);
        if (targetUser.activeCrewId === crewId) targetUser.activeCrewId = targetUser.crewIds[0] || null;
        await this.#setUser(targetUid, targetUser);
      }
      return { ok: true, crew: formatCrewMeta(crew) };
    });
  }

  async getCrewState(uid, crewId, dayParam) {
    await this.ready();
    const crew = await this.#getCrew(crewId);
    if (!crew) throw httpError(404, "Crew not found.");
    if (!crew.members?.[uid]) throw httpError(403, "Not a member of this crew.");

    const cal = computeCalendarDay(crew.startDate || DEFAULT_START_DATE, new Date(), crew.timeZone || DEFAULT_TIME_ZONE);
    const upToDay = dayParam && Number.isFinite(Number(dayParam)) ? clamp(Math.trunc(Number(dayParam)), 1, TOTAL_DAYS) : cal.day;
    const statsByMember = makeCrewStats(crew, upToDay);
    const members = Object.values(crew.members)
      .map(formatCrewMember)
      .sort((a, b) => (a.uid === uid ? -1 : b.uid === uid ? 1 : a.name.localeCompare(b.name)));

    return {
      crew: formatCrewMeta(crew),
      challenge: {
        title: crew.title,
        startDate: crew.startDate,
        timeZone: crew.timeZone,
        totalDays: crew.totalDays || TOTAL_DAYS,
        activeDay: cal.day,
        weeklyCheatMealLimit: crew.weeklyCheatMealLimit ?? DEFAULT_WEEKLY_CHEAT_LIMIT,
      },
      members,
      entries: crew.entries || {},
      cheers: (crew.cheers || []).slice(0, 50),
      statsByMember,
      calendarInfo: cal,
    };
  }

  async upsertCrewEntry(uid, crewId, dayNum, patch = {}) {
    return this.#mutate(async () => {
      const crew = await this.#getCrew(crewId);
      if (!crew) throw httpError(404, "Crew not found.");
      if (!crew.members?.[uid]) throw httpError(403, "Not a member of this crew.");
      const day = clamp(Math.trunc(Number(dayNum) || 1), 1, TOTAL_DAYS);
      const limit = crew.weeklyCheatMealLimit ?? DEFAULT_WEEKLY_CHEAT_LIMIT;

      const cur = getEffectiveEntry(crew, uid, day);
      const week = getWeekNumber(day);
      const weekCheatsBefore = this.#countWeekCheats(crew, uid, week);
      const wasComplete = isDayComplete(cur, weekCheatsBefore, limit);

      const next = { ...cur };
      if (patch.workouts !== undefined) {
        next.workouts = sanitizeWorkouts(patch.workouts).map((w, i) => ({
          ...w,
          iconSlug: typeof patch.workouts[i]?.iconSlug === "string" ? patch.workouts[i].iconSlug.slice(0, 40) : null,
        }));
      }
      if (patch.workoutTypes !== undefined || patch.workoutNote !== undefined) {
        next.workoutTypes = sanitizeWorkoutTypes(patch.workoutTypes, patch.workoutNote);
        next.workoutNote = next.workoutTypes.join(" + ").slice(0, 160);
      }
      if (patch.workoutMinutes !== undefined) {
        next.workoutMinutes = clamp(Math.round(Number(patch.workoutMinutes) || 0), 0, 360);
      }
      if (patch.workout !== undefined) {
        next.workout = Boolean(patch.workout);
        if (next.workout && !next.workoutMinutes) next.workoutMinutes = 45;
        if (!next.workout && patch.workoutMinutes === undefined) next.workoutMinutes = 0;
      } else if (patch.workoutMinutes !== undefined) {
        next.workout = next.workoutMinutes >= 45;
      }
      if (patch.noAlcohol !== undefined) next.noAlcohol = Boolean(patch.noAlcohol);
      if (patch.pagesRead !== undefined) {
        next.pagesRead = clamp(Math.round(Number(patch.pagesRead) || 0), 0, 500);
        next.readDone = next.pagesRead >= 10;
      } else if (patch.readDone !== undefined) {
        next.readDone = Boolean(patch.readDone);
        next.pagesRead = next.readDone ? Math.max(next.pagesRead || 0, 10) : 0;
      }
      if (patch.waterLiters !== undefined) {
        next.waterLiters = clamp(Math.round((Number(patch.waterLiters) || 0) * 100) / 100, 0, 6);
        next.waterDone = next.waterLiters >= 3;
      } else if (patch.waterDone !== undefined) {
        next.waterDone = Boolean(patch.waterDone);
        next.waterLiters = next.waterDone ? Math.max(next.waterLiters || 0, 3) : 0;
      }
      if (patch.mindfulEating !== undefined) next.mindfulEating = Boolean(patch.mindfulEating);
      if (patch.cheatMealUsed !== undefined) next.cheatMealUsed = Boolean(patch.cheatMealUsed);
      if (patch.note !== undefined) next.note = String(patch.note || "").slice(0, 280);
      next.uid = uid;
      next.memberId = uid;
      next.day = day;
      next.updatedAt = new Date().toISOString();

      crew.entries[`${uid}:${day}`] = next;
      await this.#setCrewEntry(crewId, uid, day, next);

      let milestonePost = null;
      const weekCheatsAfter = this.#countWeekCheats(crew, uid, week);
      const nowComplete = isDayComplete(next, weekCheatsAfter, limit);
      if (!wasComplete && nowComplete) {
        const user = await this.#getUser(uid);
        if (user && user.feedVisibility !== "private") {
          const postId = `p_${crypto.randomBytes(5).toString("hex")}`;
          milestonePost = {
            id: postId,
            authorUid: uid,
            crewId,
            visibility: user.feedVisibility || "followers",
            type: "perfect_day",
            day,
            title: `Closed all 5 habits — Day ${day}`,
            tag: "5/5 Day",
            iconSlug: "strength",
            durationMinutes: next.workoutMinutes || 45,
            calories: null,
            distanceMiles: null,
            totalVolume: null,
            metrics: [
              { label: "Habits", val: "5/5" },
              { label: "Exercise", val: `${next.workoutMinutes || 45}m` },
              { label: "Water", val: `${next.waterLiters || 3}L` },
            ],
            exercises: [],
            caption: "",
            kudosUids: [],
            createdAt: new Date().toISOString(),
          };
          await this.#setFeedPost(milestonePost);
        }
      }

      const cal = computeCalendarDay(crew.startDate, new Date(), crew.timeZone);
      return { entry: next, statsByMember: makeCrewStats(crew, Math.max(cal.day, day)), milestonePost };
    });
  }

  #countWeekCheats(crew, uid, week) {
    const start = (week - 1) * 7 + 1;
    const end = Math.min(TOTAL_DAYS, week * 7);
    let count = 0;
    for (let d = start; d <= end; d += 1) {
      if (crew.entries?.[`${uid}:${d}`]?.cheatMealUsed) count += 1;
    }
    return count;
  }

  async addCrewCheer(uid, crewId, { toUid, day, message }) {
    return this.#mutate(async () => {
      const crew = await this.#getCrew(crewId);
      if (!crew) throw httpError(404, "Crew not found.");
      if (!crew.members?.[uid]) throw httpError(403, "Not a member of this crew.");
      const msg = String(message || "").trim().slice(0, 140);
      if (!msg) throw httpError(400, "Cheer message cannot be empty.");
      const maxSeq = (crew.cheers || []).reduce((m, c) => Math.max(m, Number(c.seq) || 0), 0);
      const cheer = {
        id: `c_${crypto.randomBytes(4).toString("hex")}`,
        fromUid: uid,
        toUid: String(toUid || uid),
        day: clamp(Math.trunc(Number(day) || 1), 1, TOTAL_DAYS),
        message: msg,
        createdAt: new Date().toISOString(),
        seq: maxSeq + 1,
      };
      await this.#addCheerDoc(crewId, cheer);
      return { cheer };
    });
  }

  async completeWorkout(uid, payload = {}) {
    return this.#mutate(async () => {
      const user = await this.#getUser(uid);
      if (!user) throw httpError(404, "User profile not found.");
      const crewId = payload.crewId || user.activeCrewId;
      const day = clamp(Math.trunc(Number(payload.day) || 1), 1, TOTAL_DAYS);
      const durationMinutes = clamp(Math.round(Number(payload.durationMinutes) || 0), 1, 720);
      const iconSlug = typeof payload.iconSlug === "string" && payload.iconSlug.trim()
        ? payload.iconSlug.trim().slice(0, 40)
        : "strength";
      const title = String(payload.title || "Training Session").trim().slice(0, 80) || "Training Session";
      const tag = String(payload.tag || "Strength").trim().slice(0, 40) || "Strength";
      const nowIso = new Date().toISOString();

      let updatedEntry = null;
      if (crewId) {
        const crew = await this.#getCrew(crewId);
        if (crew && crew.members?.[uid]) {
          const cur = getEffectiveEntry(crew, uid, day);
          const session = {
            id: `app_${crypto.randomBytes(4).toString("hex")}`,
            source: "manual",
            activityType: tag,
            chip: tag,
            iconSlug,
            title,
            startTime: nowIso,
            endTime: nowIso,
            durationMinutes,
            distanceMiles: Number.isFinite(Number(payload.distanceMiles)) && Number(payload.distanceMiles) > 0
              ? Math.round(Number(payload.distanceMiles) * 100) / 100
              : null,
            activeCalories: Number.isFinite(Number(payload.calories)) && Number(payload.calories) > 0
              ? Math.round(Number(payload.calories))
              : null,
            avgHeartRate: null,
            maxHeartRate: null,
            deviceName: "In-App",
          };
          const nextWorkouts = [...(cur.workouts || []), session].slice(-12);
          const summed = nextWorkouts.reduce((acc, w) => acc + (Number(w.durationMinutes) || 0), 0);
          const nextMin = Math.max(Number(cur.workoutMinutes) || 0, Math.round(summed));
          const nextTypes = sanitizeWorkoutTypes([...(cur.workoutTypes || []), tag]);
          updatedEntry = {
            ...cur,
            uid,
            memberId: uid,
            day,
            workouts: nextWorkouts,
            workoutTypes: nextTypes,
            workoutNote: nextTypes.join(" + ").slice(0, 160),
            workoutMinutes: clamp(nextMin, 0, 360),
            workout: cur.workout || nextMin >= 45,
            updatedAt: nowIso,
          };
          await this.#setCrewEntry(crewId, uid, day, updatedEntry);
        }
      }

      let post = null;
      if (payload.postToFeed !== false) {
        const postId = `p_${crypto.randomBytes(5).toString("hex")}`;
        post = {
          id: postId,
          authorUid: uid,
          crewId: crewId || null,
          visibility: user.feedVisibility || "followers",
          type: "workout",
          day,
          title,
          tag,
          iconSlug,
          durationMinutes,
          calories: Number.isFinite(Number(payload.calories)) ? Math.round(Number(payload.calories)) : null,
          distanceMiles: Number.isFinite(Number(payload.distanceMiles)) && Number(payload.distanceMiles) > 0
            ? Math.round(Number(payload.distanceMiles) * 100) / 100
            : null,
          totalVolume: Number.isFinite(Number(payload.totalVolume)) ? Math.round(Number(payload.totalVolume)) : null,
          doneSets: clamp(Math.trunc(Number(payload.doneSets) || 0), 0, 500),
          metrics: Array.isArray(payload.metrics) ? payload.metrics.slice(0, 4) : [{ label: "Duration", val: `${durationMinutes} / 45m` }],
          exercises: Array.isArray(payload.exercises) ? payload.exercises.slice(0, 30) : [],
          caption: String(payload.caption || "").trim().slice(0, 240),
          kudosUids: [],
          createdAt: nowIso,
        };
        await this.#setFeedPost(post);
      }

      return { post, entry: updatedEntry, crewId: crewId || null };
    });
  }

  async getFeed(uid, { scope = "crew", crewId = null, limit = 40 } = {}) {
    await this.ready();
    const user = await this.#getUser(uid);
    const activeCrewId = crewId || user?.activeCrewId || null;
    const allPosts = await this.#listAllFeedPosts(160);

    let filtered = [];
    let activeCrewDoc = null;
    if (scope === "following") {
      const followingSet = new Set(await this.#listFollowing(uid));
      followingSet.add(uid);
      filtered = allPosts.filter(
        (p) => followingSet.has(p.authorUid) && (p.authorUid === uid || p.visibility !== "private")
      );
    } else {
      if (!activeCrewId) return { posts: [] };
      const crew = await this.#getCrewHeader(activeCrewId);
      if (!crew) return { posts: [] };
      activeCrewDoc = await this.#getCrew(activeCrewId);
      if (!activeCrewDoc?.members?.[uid]) throw httpError(403, "Not a member of this crew.");
      filtered = allPosts.filter(
        (p) => p.crewId === activeCrewId && (p.authorUid === uid || p.visibility !== "private")
      );
    }

    const userCache = new Map();
    const crewCache = new Map();
    if (activeCrewDoc && activeCrewId) crewCache.set(activeCrewId, activeCrewDoc);
    const enriched = [];
    for (const p of filtered.slice(0, clamp(Number(limit) || 40, 1, 100))) {
      let author = userCache.get(p.authorUid);
      if (author === undefined) {
        author = await this.#getUser(p.authorUid);
        if (!author && p.crewId) {
          let cDoc = crewCache.get(p.crewId);
          if (cDoc === undefined) {
            cDoc = await this.#getCrew(p.crewId);
            crewCache.set(p.crewId, cDoc);
          }
          const cm = cDoc?.members?.[p.authorUid];
          if (cm) {
            author = {
              uid: cm.uid,
              displayName: cm.displayName || cm.name || "Member",
              handle: cm.handle || sanitizeHandle(cm.displayName || cm.name),
              initials: cm.initials || makeInitials(cm.displayName || cm.name || "M"),
              accent: cm.accent || "#E05A3A",
              avatarDataUrl: cm.avatarDataUrl || null,
            };
          }
        }
        userCache.set(p.authorUid, author);
      }
      enriched.push({
        ...p,
        author: author
          ? {
              uid: author.uid,
              displayName: author.displayName,
              handle: author.handle,
              initials: author.initials,
              accent: author.accent,
              avatarDataUrl: author.avatarDataUrl || null,
            }
          : {
              uid: p.authorUid,
              displayName: "Athlete",
              handle: "",
              initials: "A",
              accent: "#E05A3A",
              avatarDataUrl: null,
            },
        kudosUids: Array.isArray(p.kudosUids) ? p.kudosUids : [],
      });
    }
    return { posts: enriched };
  }

  async toggleFeedKudos(uid, postId) {
    return this.#mutate(async () => {
      const post = await this.#getFeedPost(postId);
      if (!post) throw httpError(404, "Post not found.");
      const list = Array.isArray(post.kudosUids) ? [...post.kudosUids] : [];
      const idx = list.indexOf(uid);
      let cheered = false;
      if (idx >= 0) {
        list.splice(idx, 1);
      } else {
        list.push(uid);
        cheered = true;
      }
      post.kudosUids = list;
      await this.#setFeedPost(post);
      return { postId, cheered, kudosUids: list, kudosCount: list.length, crewId: post.crewId || null };
    });
  }

  async deleteFeedPost(uid, postId) {
    return this.#mutate(async () => {
      const post = await this.#getFeedPost(postId);
      if (!post) throw httpError(404, "Post not found.");
      if (post.authorUid !== uid) throw httpError(403, "Only the author can delete this post.");
      await this.#deleteFeedPostDoc(postId);
      return { ok: true, postId, crewId: post.crewId || null };
    });
  }

  async followUser(uid, targetUid) {
    return this.#mutate(async () => {
      if (uid === targetUid) throw httpError(400, "Cannot follow yourself.");
      const target = await this.#getUser(targetUid);
      if (!target) throw httpError(404, "User not found.");
      const nowIso = new Date().toISOString();
      if (this.backend === "firestore") {
        await Promise.all([
          this.db.collection("users").doc(uid).collection("following").doc(targetUid).set({ targetUid, createdAt: nowIso }),
          this.db.collection("users").doc(targetUid).collection("followers").doc(uid).set({ followerUid: uid, createdAt: nowIso }),
        ]);
      } else {
        this.data.following[uid] = this.data.following[uid] || {};
        this.data.following[uid][targetUid] = nowIso;
        this.data.followers[targetUid] = this.data.followers[targetUid] || {};
        this.data.followers[targetUid][uid] = nowIso;
      }
      return { ok: true, following: true };
    });
  }

  async unfollowUser(uid, targetUid) {
    return this.#mutate(async () => {
      if (this.backend === "firestore") {
        await Promise.all([
          this.db.collection("users").doc(uid).collection("following").doc(targetUid).delete(),
          this.db.collection("users").doc(targetUid).collection("followers").doc(uid).delete(),
        ]);
      } else {
        delete this.data.following[uid]?.[targetUid];
        delete this.data.followers[targetUid]?.[uid];
      }
      return { ok: true, following: false };
    });
  }

  async getUserProfile(viewerUid, targetUid) {
    await this.ready();
    const user = await this.#getUser(targetUid);
    if (!user && String(targetUid || "").startsWith("legacy_")) {
      const legacyCrew = await this.#getCrew(LEGACY_CREW_ID);
      const cm = legacyCrew?.members?.[targetUid];
      if (cm) {
        const allPosts = await this.#listAllFeedPosts(120);
        const recentPosts = allPosts.filter((p) => p.authorUid === targetUid && p.crewId === LEGACY_CREW_ID);
        const cal = computeCalendarDay(legacyCrew.startDate, new Date(), legacyCrew.timeZone);
        const st = makeCrewStats(legacyCrew, cal.day)[targetUid];
        return {
          user: {
            uid: cm.uid,
            displayName: cm.displayName || cm.name || "Member",
            handle: cm.handle || sanitizeHandle(cm.displayName || cm.name),
            bio: "",
            initials: cm.initials || makeInitials(cm.displayName || cm.name || "M"),
            accent: cm.accent || "#E05A3A",
            avatarDataUrl: cm.avatarDataUrl || null,
            currentBook: cm.currentBook || "",
          },
          stats: {
            day: cal.day,
            currentStreak: st?.currentStreak || 0,
            perfectDays: st?.perfectDays || 0,
            totalWorkouts: recentPosts.filter((p) => p.type === "workout").length,
          },
          followingCount: 0,
          followersCount: 0,
          isFollowing: false,
          isSelf: false,
          isLegacyPlaceholder: true,
          crews: [formatCrewMeta(legacyCrew)],
          recentPosts: recentPosts.slice(0, 15),
        };
      }
    }
    if (!user) throw httpError(404, "User not found.");
    const [following, followers, allPosts] = await Promise.all([
      this.#listFollowing(targetUid),
      this.#listFollowers(targetUid),
      this.#listAllFeedPosts(120),
    ]);
    const recentPosts = allPosts.filter(
      (p) => p.authorUid === targetUid && (targetUid === viewerUid || p.visibility !== "private")
    );
    const crews = [];
    for (const cid of user.crewIds || []) {
      const c = await this.#getCrewHeader(cid);
      if (c) crews.push(formatCrewMeta(c));
    }

    let primaryStats = { day: 1, currentStreak: 0, perfectDays: 0, totalWorkouts: recentPosts.filter((p) => p.type === "workout").length };
    if (user.activeCrewId) {
      const crew = await this.#getCrew(user.activeCrewId);
      if (crew?.members?.[targetUid]) {
        const cal = computeCalendarDay(crew.startDate, new Date(), crew.timeZone);
        const st = makeCrewStats(crew, cal.day)[targetUid];
        if (st) {
          primaryStats = {
            day: cal.day,
            currentStreak: st.currentStreak || 0,
            perfectDays: st.perfectDays || 0,
            totalWorkouts: recentPosts.filter((p) => p.type === "workout").length,
          };
        }
      }
    }

    return {
      user: {
        uid: user.uid,
        displayName: user.displayName,
        handle: user.handle,
        bio: user.bio || "",
        initials: user.initials,
        accent: user.accent,
        avatarDataUrl: user.avatarDataUrl || null,
        currentBook: user.currentBook || "",
      },
      stats: primaryStats,
      followingCount: following.length,
      followersCount: followers.length,
      isFollowing: followers.includes(viewerUid),
      isSelf: viewerUid === targetUid,
      crews,
      recentPosts: recentPosts.slice(0, 15),
    };
  }

  async deleteAccount(uid) {
    return this.#mutate(async () => {
      const user = await this.#getUser(uid);
      const crewIds = Array.isArray(user?.crewIds) ? user.crewIds : [];

      for (const cid of crewIds) {
        const crew = await this.#getCrew(cid);
        if (!crew) continue;
        delete crew.members[uid];
        await this.#deleteCrewMember(cid, uid);
        for (const k of Object.keys(crew.entries || {})) {
          if (k.startsWith(`${uid}:`)) {
            if (this.backend === "firestore") {
              await this.db.collection("crews").doc(cid).collection("entries").doc(k).delete();
            } else {
              delete this.data.crews[cid].entries[k];
            }
          }
        }
        const remaining = Object.values(crew.members);
        if (remaining.length === 0) {
          if (crew.inviteCode) {
            const inv = await this.#getInvite(crew.inviteCode);
            if (inv) await this.#setInvite(crew.inviteCode, { ...inv, active: false });
          }
          if (this.backend === "firestore") {
            await this.db.collection("crews").doc(cid).delete();
          } else {
            delete this.data.crews[cid];
          }
        } else {
          if (crew.hostUid === uid) {
            const nextHost = remaining.find((m) => !m.isUnclaimedLegacy) || remaining[0];
            nextHost.role = "host";
            crew.hostUid = nextHost.uid;
            await this.#setCrewMember(cid, nextHost.uid, nextHost);
          }
          await this.#saveCrewHeader(crew);
        }
      }

      // Delete authored feed posts
      const allPosts = await this.#listAllFeedPosts(300);
      for (const p of allPosts) {
        if (p.authorUid === uid) await this.#deleteFeedPostDoc(p.id);
      }

      // Delete authored training plans and their public shared copies
      const allPlans = await this.#listAllPlans();
      for (const pl of allPlans) {
        if (pl.authorId === uid) {
          await this.#deletePlan(pl.id);
          if (pl.shareId) await this.#deleteSharedPlanDoc(pl.shareId);
        }
      }

      // Release legacy claims owned by uid
      const claims = await this.#listLegacyClaims();
      for (const [mId, c] of Object.entries(claims)) {
        if (c.uid === uid) {
          if (this.backend === "firestore") {
            await this.db.collection("legacyClaims").doc(mId).delete();
          } else {
            delete this.data.legacyClaims[mId];
          }
        }
      }

      // Remove follow edges and user doc
      const following = await this.#listFollowing(uid);
      const followers = await this.#listFollowers(uid);
      if (this.backend === "firestore") {
        const userRef = this.db.collection("users").doc(uid);
        await Promise.all([
          ...following.map((t) => this.db.collection("users").doc(t).collection("followers").doc(uid).delete()),
          ...followers.map((f) => this.db.collection("users").doc(f).collection("following").doc(uid).delete()),
          ...following.map((t) => userRef.collection("following").doc(t).delete()),
          ...followers.map((f) => userRef.collection("followers").doc(f).delete()),
        ]);
        await userRef.delete();
      } else {
        for (const t of following) delete this.data.followers[t]?.[uid];
        for (const f of followers) delete this.data.following[f]?.[uid];
        delete this.data.following[uid];
        delete this.data.followers[uid];
        delete this.data.users[uid];
      }
      return { ok: true, deletedUid: uid };
    });
  }

  /* ---------- Shareable Training Plans (V1 + V2 cross-platform) ---------- */

  async publishSharedPlan(plan) {
    const clean = sanitizeTrainingPlan(plan);
    if (!clean) throw httpError(400, "Invalid training plan");
    return this.#mutate(async () => {
      await this.#setSharedPlan(clean);
      return clean;
    });
  }

  async unpublishSharedPlan(shareId) {
    const code = String(shareId || "").trim().toUpperCase();
    if (!code) return;
    return this.#mutate(async () => {
      await this.#deleteSharedPlanDoc(code);
    });
  }

  async getSharedPlan(shareId) {
    await this.ready();
    return this.#getSharedPlanDoc(shareId);
  }

  async listPlans(uid, crewId = null) {
    await this.ready();
    const all = await this.#listAllPlans();
    const user = await this.#getUser(uid);
    const memberCrewIds = new Set(Array.isArray(user?.crewIds) ? user.crewIds : []);
    const activeCrewId = crewId && memberCrewIds.has(crewId) ? crewId : null;
    const myPlans = all
      .filter((p) => p.authorId === uid)
      .sort((a, b) => String(b.updatedAt || b.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || "")));
    const crewPlans = all
      .filter((p) => {
        if (!p.sharedWithCrew || !p.crewId) return false;
        if (activeCrewId) return p.crewId === activeCrewId;
        return memberCrewIds.has(p.crewId);
      })
      .sort((a, b) => String(b.updatedAt || b.createdAt || "").localeCompare(String(a.updatedAt || a.createdAt || "")));
    return { myPlans, crewPlans };
  }

  async createPlan(uid, payload = {}) {
    return this.#mutate(async () => {
      const user = await this.#getUser(uid);
      if (!user) throw httpError(404, "User profile not found");
      const rawCrewId = payload.crewId || (Array.isArray(user.crewIds) ? user.crewIds[0] : null) || null;
      const crewId = rawCrewId && (user.crewIds || []).includes(rawCrewId) ? rawCrewId : null;
      const nowIso = new Date().toISOString();
      const plan = sanitizeTrainingPlan(
        {
          ...payload,
          id: `tp_${crypto.randomBytes(5).toString("hex")}`,
          shareId: makePlanShareId(8),
          authorId: uid,
          authorName: user.displayName || "Athlete",
          crewId,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
        { authorId: uid, authorName: user.displayName || "Athlete", crewId }
      );
      if (!plan || plan.sessions.length === 0) {
        throw httpError(400, "Add at least one workout session to your Training Plan.");
      }
      await this.#setPlan(plan);
      await this.#setSharedPlan(plan);
      return { plan };
    });
  }

  async updatePlan(uid, planId, patch = {}) {
    return this.#mutate(async () => {
      const existing = await this.#getPlan(planId);
      if (!existing) throw httpError(404, "Training Plan not found");
      if (existing.authorId !== uid) throw httpError(403, "Only the creator can edit this Training Plan");
      const user = await this.#getUser(uid);
      const nextCrewId =
        patch.crewId !== undefined
          ? patch.crewId && (user?.crewIds || []).includes(patch.crewId)
            ? patch.crewId
            : existing.crewId
          : existing.crewId;
      const updated = sanitizeTrainingPlan(
        {
          ...existing,
          ...patch,
          id: existing.id,
          shareId: existing.shareId,
          authorId: existing.authorId,
          authorName: user?.displayName || existing.authorName,
          crewId: nextCrewId,
          createdAt: existing.createdAt,
          updatedAt: new Date().toISOString(),
        },
        existing
      );
      if (!updated || updated.sessions.length === 0) {
        throw httpError(400, "Add at least one workout session to your Training Plan.");
      }
      await this.#setPlan(updated);
      await this.#setSharedPlan(updated);
      return { plan: updated };
    });
  }

  async deletePlan(uid, planId) {
    return this.#mutate(async () => {
      const existing = await this.#getPlan(planId);
      if (!existing) throw httpError(404, "Training Plan not found");
      if (existing.authorId !== uid) throw httpError(403, "Only the creator can delete this Training Plan");
      await this.#deletePlan(planId);
      if (existing.shareId) await this.#deleteSharedPlanDoc(existing.shareId);
      return { ok: true, deletedPlanId: planId, crewId: existing.crewId || null };
    });
  }

  async importSharedPlan(uid, shareId, crewId = null) {
    return this.#mutate(async () => {
      const user = await this.#getUser(uid);
      if (!user) throw httpError(404, "User profile not found");
      const src = await this.#getSharedPlanDoc(shareId);
      if (!src) throw httpError(404, "Shared Training Plan not found");
      const targetCrewId =
        crewId && (user.crewIds || []).includes(crewId)
          ? crewId
          : (Array.isArray(user.crewIds) ? user.crewIds[0] : null) || null;
      const nowIso = new Date().toISOString();
      const cloned = sanitizeTrainingPlan({
        ...src,
        id: `tp_${crypto.randomBytes(5).toString("hex")}`,
        shareId: makePlanShareId(8),
        authorId: uid,
        authorName: user.displayName || "Athlete",
        crewId: targetCrewId,
        sharedWithCrew: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      await this.#setPlan(cloned);
      await this.#setSharedPlan(cloned);
      return { plan: cloned };
    });
  }

  async exportUserData(uid) {
    await this.ready();
    const me = await this.getMe(uid);
    const entriesByCrew = {};
    for (const c of me.crews) {
      const full = await this.#getCrew(c.id);
      entriesByCrew[c.id] = Object.fromEntries(
        Object.entries(full?.entries || {}).filter(([k]) => k.startsWith(`${uid}:`))
      );
    }
    const posts = (await this.#listAllFeedPosts(200)).filter((p) => p.authorUid === uid);
    return { exportedAt: new Date().toISOString(), user: me.user, crews: me.crews, entriesByCrew, posts };
  }

  async exportUserCsv(uid) {
    const exp = await this.exportUserData(uid);
    const header = ["Crew", "Day", "ExerciseDone", "WorkoutMinutes", "Workouts", "NoAlcohol", "Pages", "WaterLiters", "Mindful", "CheatMeal", "Note"];
    const rows = [header.join(",")];
    for (const c of exp.crews) {
      const entries = Object.values(exp.entriesByCrew[c.id] || {}).sort((a, b) => (a.day || 0) - (b.day || 0));
      for (const e of entries) {
        rows.push(
          [
            c.title,
            e.day,
            e.workout ? "yes" : "no",
            e.workoutMinutes || 0,
            e.workoutNote || "",
            e.noAlcohol ? "yes" : "no",
            e.pagesRead || 0,
            e.waterLiters || 0,
            e.mindfulEating ? "yes" : "no",
            e.cheatMealUsed ? "yes" : "no",
            e.note || "",
          ].map(csvCell).join(",")
        );
      }
    }
    return rows.join("\n");
  }
}

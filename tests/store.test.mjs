import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  ChallengeStore,
  computeCalendarDay,
  getWeekNumber,
  getWeekDayRange,
  getWeeklyCheatMeals,
  isDayComplete,
  getDayTickersCount,
  computeMemberStats,
  makeAuthToken,
  isValidAuthToken,
  verifyPasscode,
} from "../lib/store.mjs";
import {
  SHEET_COLUMNS,
  buildDailySheetRows,
  buildCsvExport,
  pushDayToGoogleSheet,
} from "../lib/sheets.mjs";

function makeTempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "75-soft-test-"));
  const filePath = path.join(dir, "store.json");
  return {
    dir,
    filePath,
    store: new ChallengeStore(filePath),
    cleanup() {
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

test("clean seed creates 6 members on Day 1 with zero demo entries and Dec 28 CST config", () => {
  const ctx = makeTempStore();
  try {
    const state = ctx.store.getStateWithStats();
    assert.equal(state.challenge.title, "75 Soft");
    assert.equal(state.challenge.totalDays, 75);
    assert.equal(state.challenge.activeDay, 1);
    assert.equal(state.challenge.startDate, "2026-12-28");
    assert.equal(state.challenge.timeZone, "America/Chicago");
    assert.equal(state.sheetsSync.endOfDayTime, "23:59");
    assert.equal(state.members.length, 6);
    assert.equal(Object.keys(state.entries).length, 0);
    assert.equal(state.cheers.length, 0);
    assert.equal(state.statsByMember.m_1.completedTodayCount, 0);
    assert.equal(state.statsByMember.m_1.isTodayComplete, false);
  } finally {
    ctx.cleanup();
  }
});

test("upsertEntry persists to disk and survives reloading a new ChallengeStore", () => {
  const ctx = makeTempStore();
  try {
    ctx.store.upsertEntry("m_1", 1, {
      workout: true,
      workoutNote: "Tennis",
      noAlcohol: true,
      pagesRead: 10,
      waterLiters: 3.0,
      mindfulEating: true,
    });
    const reloaded = new ChallengeStore(ctx.filePath);
    const state = reloaded.getStateWithStats(1);
    const entry = state.entries["m_1:1"];
    assert.equal(entry.workoutNote, "Tennis");
    assert.equal(entry.waterLiters, 3.0);
    assert.equal(entry.waterDone, true);
    assert.equal(entry.readDone, true);
    assert.equal(state.statsByMember.m_1.completedTodayCount, 5);
    assert.equal(state.statsByMember.m_1.isTodayComplete, true);
    assert.equal(state.statsByMember.m_1.currentStreak, 1);
  } finally {
    ctx.cleanup();
  }
});

test("isDayComplete enforces all 5 rules strictly", () => {
  const base = {
    workout: true,
    noAlcohol: true,
    pagesRead: 10,
    readDone: true,
    waterLiters: 3,
    waterDone: true,
    mindfulEating: true,
    cheatMealUsed: false,
  };
  assert.equal(isDayComplete(base, 0, 2), true);
  assert.equal(getDayTickersCount(base, 0, 2), 5);
  assert.equal(isDayComplete({ ...base, workout: false }, 0, 2), false);
  assert.equal(isDayComplete({ ...base, noAlcohol: false }, 0, 2), false);
  assert.equal(isDayComplete({ ...base, pagesRead: 9, readDone: false }, 0, 2), false);
  assert.equal(isDayComplete({ ...base, waterLiters: 2.5, waterDone: false }, 0, 2), false);
  assert.equal(isDayComplete({ ...base, mindfulEating: false }, 0, 2), false);
  assert.equal(getDayTickersCount({ ...base, workout: false, waterLiters: 1, waterDone: false }, 0, 2), 3);
});

test("weekly cheat meal budget resets on Week 2 and flags 3rd cheat meal in Week 1", () => {
  const ctx = makeTempStore();
  try {
    assert.equal(getWeekNumber(1), 1);
    assert.equal(getWeekNumber(7), 1);
    assert.equal(getWeekNumber(8), 2);
    assert.deepEqual(getWeekDayRange(1), { start: 1, end: 7 });
    assert.deepEqual(getWeekDayRange(11), { start: 71, end: 75 });

    ctx.store.upsertEntry("m_1", 2, { cheatMealUsed: true, mindfulEating: true });
    ctx.store.upsertEntry("m_1", 5, { cheatMealUsed: true, mindfulEating: true });
    let state = ctx.store.getState();
    assert.equal(getWeeklyCheatMeals(state.entries, "m_1", 1), 2);
    assert.equal(computeMemberStats(state, "m_1", 7).cheatBudgetExceeded, false);
    assert.equal(computeMemberStats(state, "m_1", 7).weeklyCheatMealsRemaining, 0);

    ctx.store.upsertEntry("m_1", 6, { cheatMealUsed: true, mindfulEating: true });
    state = ctx.store.getState();
    assert.equal(getWeeklyCheatMeals(state.entries, "m_1", 1), 3);
    assert.equal(computeMemberStats(state, "m_1", 7).cheatBudgetExceeded, true);
    assert.equal(isDayComplete(state.entries["m_1:6"], 3, 2), false);

    ctx.store.upsertEntry("m_1", 8, { cheatMealUsed: true, mindfulEating: true });
    state = ctx.store.getState();
    assert.equal(getWeeklyCheatMeals(state.entries, "m_1", 2), 1);
    assert.equal(computeMemberStats(state, "m_1", 8).cheatBudgetExceeded, false);
    assert.equal(computeMemberStats(state, "m_1", 8).weeklyCheatMealsRemaining, 1);
  } finally {
    ctx.cleanup();
  }
});

test("members support renaming, currentBook, avatarDataUrl, and deleting except last", () => {
  const ctx = makeTempStore();
  try {
    const tinyPng = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    const added = ctx.store.addMember({ name: "Sonia Park", accent: "#00A3A3", currentBook: "Atomic Habits" });
    assert.equal(added.member.initials, "SP");
    assert.equal(added.member.currentBook, "Atomic Habits");

    const updated = ctx.store.updateMember(added.member.id, { name: "Sonia", avatarDataUrl: tinyPng, currentBook: "Deep Work" });
    assert.equal(updated.member.name, "Sonia");
    assert.equal(updated.member.currentBook, "Deep Work");
    assert.equal(updated.member.avatarDataUrl, tinyPng);

    assert.throws(
      () => ctx.store.updateMember(added.member.id, { avatarDataUrl: "https://evil.example/a.png" }),
      (err) => err.status === 400
    );

    const afterDelete = ctx.store.deleteMember(added.member.id);
    assert.equal(afterDelete.state.members.length, 6);

    for (const m of afterDelete.state.members.slice(1)) {
      ctx.store.deleteMember(m.id);
    }
    const lastId = ctx.store.getState().members[0].id;
    assert.throws(() => ctx.store.deleteMember(lastId), /At least one crew member/);
  } finally {
    ctx.cleanup();
  }
});

test("passcode helpers verify 1998 and reject wrong codes", () => {
  assert.equal(verifyPasscode("1998", "1998"), true);
  assert.equal(verifyPasscode("0000", "1998"), false);
  assert.equal(verifyPasscode("", "1998"), false);
  const token = makeAuthToken("1998");
  assert.equal(isValidAuthToken(token, "1998"), true);
  assert.equal(isValidAuthToken(token, "9999"), false);
  assert.equal(isValidAuthToken("tampered", "1998"), false);
});

test("computeCalendarDay respects America/Chicago timezone", () => {
  // 2026-12-28 05:30 UTC is 2026-12-27 23:30 CST (still before Dec 28 start!)
  const beforeCst = computeCalendarDay("2026-12-28", new Date("2026-12-28T05:30:00Z"), "America/Chicago");
  assert.equal(beforeCst.isBeforeStart, true);
  // 2026-12-28 06:05 UTC is 2026-12-28 00:05 CST (Day 1!)
  const day1Cst = computeCalendarDay("2026-12-28", new Date("2026-12-28T06:05:00Z"), "America/Chicago");
  assert.equal(day1Cst.day, 1);
  assert.equal(day1Cst.isBeforeStart, false);
  assert.equal(day1Cst.endDate, "2027-03-12");
});

test("Google Sheets 17-column rows include Book and pushDayToGoogleSheet succeeds", async () => {
  const ctx = makeTempStore();
  try {
    assert.equal(SHEET_COLUMNS.length, 17);
    assert.equal(SHEET_COLUMNS[9], "Book");
    ctx.store.updateMember("m_1", { currentBook: "Can't Hurt Me" });
    ctx.store.updateSheetsConfig({
      webhookUrl: "https://script.google.com/macros/s/test-id/exec",
      secret: "my-secret",
      endOfDayTime: "23:59",
      autoSyncEnabled: true,
    });

    const rows = buildDailySheetRows(ctx.store.getState(), 1);
    assert.equal(rows[0].currentBook, "Can't Hurt Me");
    assert.equal(rows[0].date, "2026-12-28");

    const csv = buildCsvExport(ctx.store.getState());
    assert.ok(csv.includes("Pages Read,Book,Water (L)"));
    assert.ok(csv.includes("Can't Hurt Me"));

    let captured = null;
    const mockFetch = async (_url, init) => {
      captured = JSON.parse(init.body);
      return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true }) };
    };
    const res = await pushDayToGoogleSheet(ctx.store.getState(), 1, mockFetch);
    assert.equal(res.ok, true);
    assert.equal(captured.rows[0].currentBook, "Can't Hurt Me");
  } finally {
    ctx.cleanup();
  }
});

test("multi-select workoutTypes and Apple Health workouts persist, dedupe, sort, and clear cleanly", () => {
  const ctx = makeTempStore();
  try {
    // Legacy workoutNote hydration
    ctx.store.upsertEntry("m_1", 1, { workout: true, workoutNote: "Run + Lift" });
    let e1 = ctx.store.getState().entries["m_1:1"];
    assert.deepEqual(e1.workoutTypes, ["Run", "Lift"]);
    assert.equal(e1.workoutNote, "Run + Lift");

    // Structured Apple Health workouts (out of order + duplicate id + Lift without distance)
    ctx.store.upsertEntry("m_1", 1, {
      workout: true,
      workoutTypes: ["Run", "Lift", "run", "Yoga"],
      workouts: [
        {
          id: "w_lift",
          source: "apple_health",
          activityType: "Weight Training",
          chip: "Lift",
          title: "Upper Body Lift",
          startTime: "2026-12-28T18:05:00Z",
          endTime: "2026-12-28T18:40:00Z",
          durationMinutes: 35,
          distanceMiles: 0,
          activeCalories: 342.4,
          avgHeartRate: 126.2,
          maxHeartRate: 150,
          deviceName: "Apple Watch",
        },
        {
          id: "w_run",
          source: "apple_health",
          activityType: "Running",
          chip: "Run",
          title: "Morning Run",
          startTime: "2026-12-28T13:15:00Z",
          endTime: "2026-12-28T13:40:00Z",
          durationMinutes: 25,
          distanceMiles: 2.354,
          activeCalories: 283,
          avgHeartRate: 152,
          maxHeartRate: 169,
          deviceName: "Apple Watch",
        },
        {
          id: "w_run",
          source: "apple_health",
          activityType: "Running",
          chip: "Run",
          title: "Duplicate Run",
          startTime: "2026-12-28T13:15:00Z",
          endTime: "2026-12-28T13:40:00Z",
          durationMinutes: 25,
        },
      ],
    });
    const reloaded = new ChallengeStore(ctx.filePath);
    e1 = reloaded.getState().entries["m_1:1"];
    assert.deepEqual(e1.workoutTypes, ["Run", "Lift", "Yoga"]);
    assert.equal(e1.workoutNote, "Run + Lift + Yoga");
    assert.equal(e1.workouts.length, 2);
    assert.equal(e1.workouts[0].id, "w_run");
    assert.equal(e1.workouts[0].distanceMiles, 2.35);
    assert.equal(e1.workouts[1].id, "w_lift");
    assert.equal(e1.workouts[1].distanceMiles, null);
    assert.equal(e1.workouts[1].activeCalories, 342);
    assert.equal(e1.workouts[1].avgHeartRate, 126);

    // Clear day removes workoutTypes and workouts
    reloaded.upsertEntry("m_1", 1, {
      workout: false,
      workoutNote: "",
      workoutTypes: [],
      workouts: [],
    });
    const cleared = reloaded.getState().entries["m_1:1"];
    assert.deepEqual(cleared.workoutTypes, []);
    assert.deepEqual(cleared.workouts, []);
    assert.equal(cleared.workoutNote, "");
  } finally {
    ctx.cleanup();
  }
});

test("server supports capacitor://localhost CORS and Authorization Bearer auth", async () => {
  const { spawn } = await import("node:child_process");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "75-soft-srv-"));
  const dataFile = path.join(dir, "store.json");
  const port = 34567;
  const proc = spawn(process.execPath, ["server.mjs"], {
    cwd: path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."),
    env: {
      ...process.env,
      PORT: String(port),
      HOST: "127.0.0.1",
      STORE_BACKEND: "json",
      DATA_FILE: dataFile,
      GROUP_PASSCODE: "1998",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("server start timeout")), 5000);
      proc.stdout.on("data", (buf) => {
        if (String(buf).includes("listening")) {
          clearTimeout(timer);
          resolve();
        }
      });
      proc.on("exit", (code) => {
        clearTimeout(timer);
        reject(new Error(`server exited early with ${code}`));
      });
    });

    const base = `http://127.0.0.1:${port}`;
    const preflight = await fetch(`${base}/api/state`, {
      method: "OPTIONS",
      headers: { Origin: "capacitor://localhost" },
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get("access-control-allow-origin"), "capacitor://localhost");
    assert.match(preflight.headers.get("access-control-allow-headers") || "", /Authorization/i);

    const verifyRes = await fetch(`${base}/api/auth/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "capacitor://localhost" },
      body: JSON.stringify({ passcode: "1998" }),
    });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.headers.get("access-control-allow-origin"), "capacitor://localhost");
    const verifyBody = await verifyRes.json();
    assert.equal(verifyBody.ok, true);
    assert.equal(typeof verifyBody.token, "string");
    assert.ok(verifyBody.token.length >= 32);

    const stateRes = await fetch(`${base}/api/state`, {
      headers: {
        Origin: "capacitor://localhost",
        Authorization: `Bearer ${verifyBody.token}`,
      },
    });
    assert.equal(stateRes.status, 200);
    assert.equal(stateRes.headers.get("access-control-allow-origin"), "capacitor://localhost");
    const stateBody = await stateRes.json();
    assert.equal(stateBody.members.length, 6);

    const unauthRes = await fetch(`${base}/api/state`, {
      headers: { Authorization: "Bearer badtoken" },
    });
    assert.equal(unauthRes.status, 401);
  } finally {
    proc.kill("SIGTERM");
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("member habitOrder persists across reloads, sanitizes duplicates/unknowns, stays independent, and clears on null", () => {
  const ctx = makeTempStore();
  try {
    ctx.store.updateMember("m_1", {
      habitOrder: ["water", "workout", "bogus", "water", "read"],
    });
    const reloaded = new ChallengeStore(ctx.filePath);
    const m1 = reloaded.getState().members.find((m) => m.id === "m_1");
    const m2 = reloaded.getState().members.find((m) => m.id === "m_2");
    assert.deepEqual(m1.habitOrder, ["water", "workout", "read", "noAlcohol", "mindful"]);
    assert.equal(m2.habitOrder, null);

    reloaded.updateMember("m_1", { habitOrder: null });
    const reloadedAgain = new ChallengeStore(ctx.filePath);
    assert.equal(reloadedAgain.getState().members.find((m) => m.id === "m_1").habitOrder, null);
  } finally {
    ctx.cleanup();
  }
});

test("waterLiters preserves 0.25L snaps, fourthWorkoutSlot persists per member, and workoutMinutes hydrates legacy entries", () => {
  const ctx = makeTempStore();
  try {
    ctx.store.upsertEntry("m_1", 1, { waterLiters: 2.75 });
    ctx.store.upsertEntry("m_2", 1, { workout: true, workoutNote: "Run" });
    ctx.store.updateMember("m_1", { fourthWorkoutSlot: "Basketball" });

    const reloaded = new ChallengeStore(ctx.filePath);
    assert.equal(reloaded.getState().entries["m_1:1"].waterLiters, 2.75);
    assert.equal(reloaded.getState().entries["m_1:1"].waterDone, false);
    assert.equal(reloaded.getState().entries["m_2:1"].workoutMinutes, 45);
    assert.equal(reloaded.getState().entries["m_2:1"].workout, true);
    assert.equal(reloaded.getState().members.find((m) => m.id === "m_1").fourthWorkoutSlot, "Basketball");
    assert.equal(reloaded.getState().members.find((m) => m.id === "m_2").fourthWorkoutSlot, null);

    reloaded.upsertEntry("m_1", 1, { waterLiters: 3.25 });
    assert.equal(reloaded.getState().entries["m_1:1"].waterLiters, 3.25);
    assert.equal(reloaded.getState().entries["m_1:1"].waterDone, true);
  } finally {
    ctx.cleanup();
  }
});

test("completeWorkout creates feedPost, updates day entry duration sum, and supports likes/comments/delete", () => {
  const ctx = makeTempStore();
  try {
    const first = ctx.store.completeWorkout({
      memberId: "m_1",
      day: 1,
      title: "Morning Session",
      durationMinutes: 25,
      exercises: [
        { id: "bench_press", name: "Bench Press", group: "Chest", kind: "strength", best: "135 × 10", setsDetail: ["135×10"] },
      ],
      doneSets: 3,
      totalVolume: 4050,
    });
    assert.equal(first.entry.workoutMinutes, 25);
    assert.equal(first.entry.workout, false);
    assert.equal(ctx.store.getState().feedPosts.length, 1);

    const second = ctx.store.completeWorkout({
      memberId: "m_1",
      day: 1,
      title: "Evening Run",
      durationMinutes: 22,
      distanceMiles: 2.1,
      exercises: [
        { id: "outdoor_run", name: "Outdoor Run", group: "Running", kind: "running", best: "2.1 mi · 22 min", setsDetail: ["2.1 mi / 22m"] },
      ],
      doneSets: 1,
    });
    assert.equal(second.entry.workoutMinutes, 47);
    assert.equal(second.entry.workout, true);
    assert.deepEqual(second.entry.workoutTypes, ["Lift", "Run"]);

    const postId = second.post.id;
    ctx.store.toggleFeedLike(postId, "m_2");
    ctx.store.toggleFeedLike(postId, "m_3");
    assert.deepEqual(ctx.store.getState().feedPosts[0].likeMemberIds, ["m_3", "m_2"]);
    ctx.store.toggleFeedLike(postId, "m_2");
    assert.deepEqual(ctx.store.getState().feedPosts[0].likeMemberIds, ["m_3"]);

    ctx.store.addFeedComment(postId, { authorMemberId: "m_4", text: "Strong finish!" });
    const reloaded = new ChallengeStore(ctx.filePath);
    const savedPost = reloaded.getState().feedPosts.find((p) => p.id === postId);
    assert.equal(savedPost.comments.length, 1);
    assert.equal(savedPost.comments[0].text, "Strong finish!");

    reloaded.deleteFeedPost(postId);
    assert.equal(reloaded.getState().feedPosts.length, 1);
  } finally {
    ctx.cleanup();
  }
});


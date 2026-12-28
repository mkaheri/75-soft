import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  ChallengeStore,
  getWeekNumber,
  getWeekDayRange,
  getWeeklyCheatMeals,
  isDayComplete,
  getDayTickersCount,
  computeMemberStats,
} from "../lib/store.mjs";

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

test("seed creates 6 members, Day 8 active, and valid 75-day config", () => {
  const ctx = makeTempStore();
  try {
    const state = ctx.store.getStateWithStats();
    assert.equal(state.challenge.title, "75 Soft");
    assert.equal(state.challenge.totalDays, 75);
    assert.equal(state.challenge.activeDay, 8);
    assert.equal(state.challenge.weeklyCheatMealLimit, 2);
    assert.equal(state.members.length, 6);
    assert.ok(fs.existsSync(ctx.filePath));
    // m_1 Day 8 is intentionally 4/5 (2.0 L water) so completing water closes the ring
    assert.equal(state.statsByMember.m_1.completedTodayCount, 4);
    assert.equal(state.statsByMember.m_1.isTodayComplete, false);
  } finally {
    ctx.cleanup();
  }
});

test("upsertEntry persists to disk and survives reloading a new ChallengeStore", () => {
  const ctx = makeTempStore();
  try {
    ctx.store.upsertEntry("m_1", 8, { waterLiters: 3.0 });
    const reloaded = new ChallengeStore(ctx.filePath);
    const state = reloaded.getStateWithStats(8);
    const entry = state.entries["m_1:8"];
    assert.equal(entry.waterLiters, 3.0);
    assert.equal(entry.waterDone, true);
    assert.equal(state.statsByMember.m_1.completedTodayCount, 5);
    assert.equal(state.statsByMember.m_1.isTodayComplete, true);
    assert.equal(state.statsByMember.m_1.currentStreak, 8);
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

    // m_1 already has 1 cheat meal in Week 1 (Day 5). Adding Day 2 => 2/2 (still valid).
    ctx.store.upsertEntry("m_1", 2, { cheatMealUsed: true });
    let state = ctx.store.getState();
    assert.equal(getWeeklyCheatMeals(state.entries, "m_1", 1), 2);
    assert.equal(computeMemberStats(state, "m_1", 7).cheatBudgetExceeded, false);
    assert.equal(computeMemberStats(state, "m_1", 7).weeklyCheatMealsRemaining, 0);

    // Adding a 3rd cheat meal in Week 1 (Day 3) flags budget exceeded.
    ctx.store.upsertEntry("m_1", 3, { cheatMealUsed: true });
    state = ctx.store.getState();
    assert.equal(getWeeklyCheatMeals(state.entries, "m_1", 1), 3);
    assert.equal(computeMemberStats(state, "m_1", 7).cheatBudgetExceeded, true);
    assert.equal(isDayComplete(state.entries["m_1:3"], 3, 2), false);

    // Week 2 (Day 8) starts a fresh weekly count.
    ctx.store.upsertEntry("m_1", 8, { cheatMealUsed: true });
    state = ctx.store.getState();
    assert.equal(getWeeklyCheatMeals(state.entries, "m_1", 2), 1);
    assert.equal(computeMemberStats(state, "m_1", 8).cheatBudgetExceeded, false);
    assert.equal(computeMemberStats(state, "m_1", 8).weeklyCheatMealsRemaining, 1);
  } finally {
    ctx.cleanup();
  }
});

test("adding, renaming, and deleting members works and blocks deleting the last member", () => {
  const ctx = makeTempStore();
  try {
    const added = ctx.store.addMember({ name: "Sonia Park", accent: "#00A3A3" });
    assert.equal(added.member.name, "Sonia Park");
    assert.equal(added.member.initials, "SP");
    assert.equal(added.state.members.length, 7);

    const renamed = ctx.store.updateMember(added.member.id, { name: "Sonia", accent: "#FF2D55" });
    assert.equal(renamed.member.name, "Sonia");
    assert.equal(renamed.member.initials, "S");
    assert.equal(renamed.member.accent, "#FF2D55");

    ctx.store.upsertEntry(added.member.id, 1, { workout: true });
    const afterDelete = ctx.store.deleteMember(added.member.id);
    assert.equal(afterDelete.state.members.length, 6);
    assert.equal(afterDelete.state.entries[`${added.member.id}:1`], undefined);

    // Delete until 1 remains, then confirm deleting the final member throws
    const ids = afterDelete.state.members.slice(1).map((m) => m.id);
    for (const id of ids) {
      ctx.store.deleteMember(id);
    }
    const lastId = ctx.store.getState().members[0].id;
    assert.throws(() => ctx.store.deleteMember(lastId), /At least one crew member/);
  } finally {
    ctx.cleanup();
  }
});

test("reset fresh clears entries and cheers while preserving custom member names", () => {
  const ctx = makeTempStore();
  try {
    ctx.store.updateMember("m_1", { name: "Mahir" });
    ctx.store.reset("fresh");
    const state = ctx.store.getStateWithStats();
    assert.equal(state.challenge.activeDay, 1);
    assert.equal(state.members[0].name, "Mahir");
    assert.equal(Object.keys(state.entries).length, 0);
    assert.equal(state.cheers.length, 0);
  } finally {
    ctx.cleanup();
  }
});

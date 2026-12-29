import test from "node:test";
import assert from "node:assert/strict";
import {
  ChallengeStore,
  getWeeklyCheatMeals,
  computeMemberStats,
  isDayComplete,
} from "../lib/store.mjs";

function createMockFirestore() {
  const collections = new Map();
  let failNextCommit = null;

  function ensureCollection(name) {
    if (!collections.has(name)) {
      collections.set(name, new Map());
    }
    return collections.get(name);
  }

  function makeDocSnapshot(id, data) {
    return {
      id,
      exists: data !== undefined,
      data: () => (data === undefined ? undefined : structuredClone(data)),
    };
  }

  function makeDocRef(collectionName, id) {
    return {
      collectionName,
      id,
      async get() {
        const col = ensureCollection(collectionName);
        return makeDocSnapshot(id, col.get(id));
      },
      async set(data) {
        if (failNextCommit) {
          const err = failNextCommit;
          failNextCommit = null;
          throw err;
        }
        const col = ensureCollection(collectionName);
        col.set(id, structuredClone(data));
      },
      async delete() {
        if (failNextCommit) {
          const err = failNextCommit;
          failNextCommit = null;
          throw err;
        }
        const col = ensureCollection(collectionName);
        col.delete(id);
      },
    };
  }

  const db = {
    collection(name) {
      return {
        doc(id) {
          return makeDocRef(name, id);
        },
        async get() {
          const col = ensureCollection(name);
          const docs = [];
          for (const [id, data] of col.entries()) {
            docs.push(makeDocSnapshot(id, data));
          }
          return { docs, size: docs.length, empty: docs.length === 0 };
        },
      };
    },
    batch() {
      const queued = [];
      return {
        set(ref, data) {
          queued.push({ type: "set", ref, data: structuredClone(data) });
        },
        delete(ref) {
          queued.push({ type: "delete", ref });
        },
        async commit() {
          if (failNextCommit) {
            const err = failNextCommit;
            failNextCommit = null;
            throw err;
          }
          for (const op of queued) {
            const col = ensureCollection(op.ref.collectionName);
            if (op.type === "set") {
              col.set(op.ref.id, structuredClone(op.data));
            } else {
              col.delete(op.ref.id);
            }
          }
        },
      };
    },
    _failNextCommit(err) {
      failNextCommit = err;
    },
    _getCollection(name) {
      return ensureCollection(name);
    },
  };

  return db;
}

async function makeStore(db) {
  const store = new ChallengeStore("/unused/store.json", {
    firestore: db,
    databaseId: "seventy-five-soft-db",
  });
  await store.init();
  return store;
}

const TINY_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

test("Firestore seeds clean Day 1 (Dec 28 CST) with 0 entries/cheers and hydrates in a new instance", async () => {
  const db = createMockFirestore();
  const store = await makeStore(db);
  assert.equal(store.backend, "firestore");
  assert.equal(store.describeBackend(), "firestore (seventy-five-soft-db)");
  const initial = store.getStateWithStats();
  assert.equal(initial.challenge.title, "75 Soft");
  assert.equal(initial.challenge.totalDays, 75);
  assert.equal(initial.challenge.activeDay, 1);
  assert.equal(initial.challenge.startDate, "2026-12-28");
  assert.equal(initial.challenge.timeZone, "America/Chicago");
  assert.equal(initial.challenge.autoSyncDay, true);
  assert.equal(initial.sheetsSync.endOfDayTime, "23:59");
  assert.equal(initial.sheetsSync.hasSecret, false);
  assert.equal(initial.members.length, 6);
  assert.equal(Object.keys(initial.entries).length, 0);
  assert.equal(initial.cheers.length, 0);
  assert.equal(db._getCollection("challenges").has("default"), true);
  assert.equal(db._getCollection("members").size, 6);
  assert.equal(db._getCollection("entries").size, 0);
  assert.equal(db._getCollection("cheers").size, 0);

  const reloaded = await makeStore(db);
  assert.deepEqual(reloaded.getState(), store.getState());
  assert.equal(reloaded.getStateWithStats().statsByMember.m_1.completedTodayCount, 0);
});

test("Firestore upsertEntry persists Tennis workout, 5 rules, and weekly 2-cheat-meal rollover", async () => {
  const db = createMockFirestore();
  const store = await makeStore(db);

  await store.mutate(() =>
    store.upsertEntry("m_1", 1, {
      workout: true,
      workoutNote: "Tennis",
      noAlcohol: true,
      pagesRead: 10,
      waterLiters: 3.0,
      mindfulEating: true,
    })
  );
  await store.mutate(() => store.upsertEntry("m_1", 2, { cheatMealUsed: true, mindfulEating: true }));
  await store.mutate(() => store.upsertEntry("m_1", 5, { cheatMealUsed: true, mindfulEating: true }));
  await store.mutate(() => store.upsertEntry("m_1", 6, { cheatMealUsed: true, mindfulEating: true }));
  await store.mutate(() => store.upsertEntry("m_1", 8, { cheatMealUsed: true, mindfulEating: true }));

  const reloaded = await makeStore(db);
  const state = reloaded.getStateWithStats(1);
  assert.equal(state.entries["m_1:1"].workoutNote, "Tennis");
  assert.equal(state.entries["m_1:1"].waterDone, true);
  assert.equal(state.entries["m_1:1"].readDone, true);
  assert.equal(state.statsByMember.m_1.completedTodayCount, 5);
  assert.equal(state.statsByMember.m_1.isTodayComplete, true);

  assert.equal(getWeeklyCheatMeals(state.entries, "m_1", 1), 3);
  assert.equal(computeMemberStats(state, "m_1", 7).cheatBudgetExceeded, true);
  assert.equal(isDayComplete(state.entries["m_1:6"], 3, 2), false);

  assert.equal(getWeeklyCheatMeals(state.entries, "m_1", 2), 1);
  assert.equal(computeMemberStats(state, "m_1", 8).cheatBudgetExceeded, false);
  assert.equal(computeMemberStats(state, "m_1", 8).weeklyCheatMealsRemaining, 1);
});

test("Firestore crew CRUD persists avatarDataUrl and currentBook, cascades deletes, and guards last member", async () => {
  const db = createMockFirestore();
  const store = await makeStore(db);

  const added = await store.mutate(() =>
    store.addMember({
      name: "Sonia Park",
      accent: "#00A3A3",
      currentBook: "Atomic Habits",
      avatarDataUrl: TINY_PNG,
    })
  );
  assert.equal(added.member.initials, "SP");
  assert.equal(added.member.currentBook, "Atomic Habits");
  assert.equal(added.member.avatarDataUrl, TINY_PNG);

  await store.mutate(() =>
    store.updateMember(added.member.id, {
      name: "Sonia",
      accent: "#FF2D55",
      currentBook: "Deep Work",
    })
  );
  await store.mutate(() => store.upsertEntry(added.member.id, 1, { workout: true }));
  await store.mutate(() =>
    store.addCheer({ fromMemberId: added.member.id, toMemberId: "m_1", day: 1, message: "Go!" })
  );

  let reloaded = await makeStore(db);
  assert.equal(reloaded.getState().members[6].name, "Sonia");
  assert.equal(reloaded.getState().members[6].accent, "#FF2D55");
  assert.equal(reloaded.getState().members[6].currentBook, "Deep Work");
  assert.equal(reloaded.getState().members[6].avatarDataUrl, TINY_PNG);

  await store.mutate(() => store.deleteMember(added.member.id));
  reloaded = await makeStore(db);
  assert.equal(reloaded.getState().members.length, 6);
  assert.equal(reloaded.getState().entries[`${added.member.id}:1`], undefined);
  assert.equal(
    reloaded.getState().cheers.some((c) => c.fromMemberId === added.member.id),
    false
  );
  const orders = [...db._getCollection("members").values()].map((m) => m.order).sort((a, b) => a - b);
  assert.deepEqual(orders, [0, 1, 2, 3, 4, 5]);

  const toDelete = reloaded.getState().members.slice(1).map((m) => m.id);
  for (const id of toDelete) {
    await store.mutate(() => store.deleteMember(id));
  }
  const lastId = store.getState().members[0].id;
  await assert.rejects(
    () => store.mutate(() => store.deleteMember(lastId)),
    /At least one crew member/
  );
});

test("Firestore cheers stay ordered newest-first and evict beyond 100", async () => {
  const db = createMockFirestore();
  const store = await makeStore(db);

  for (let i = 1; i <= 105; i += 1) {
    await store.mutate(() =>
      store.addCheer({
        fromMemberId: "m_1",
        toMemberId: "m_2",
        day: 1,
        message: `Cheer #${i}`,
      })
    );
  }

  const reloaded = await makeStore(db);
  assert.equal(reloaded.getState().cheers.length, 100);
  assert.equal(db._getCollection("cheers").size, 100);
  assert.equal(reloaded.getState().cheers[0].message, "Cheer #105");
  assert.equal(reloaded.getState().cheers[99].message, "Cheer #6");
});

test("Firestore persists challenge schedule, sheetsSync config/results, reset preserving members & sheets, and importState cleanup", async () => {
  const db = createMockFirestore();
  const store = await makeStore(db);

  await store.mutate(() =>
    store.updateChallenge({
      title: "75 Soft Crew",
      subtitle: "Winter",
      startDate: "2027-01-04",
      timeZone: "America/New_York",
      autoSyncDay: false,
      activeDay: 5,
    })
  );
  await store.mutate(() =>
    store.updateSheetsConfig({
      webhookUrl: "https://script.google.com/macros/s/abc/exec",
      spreadsheetUrl: "https://docs.google.com/spreadsheets/d/123/edit",
      secret: "top-secret-token",
      endOfDayTime: "22:30",
      autoSyncEnabled: true,
    })
  );
  await store.mutate(() =>
    store.recordSheetsSyncResult({
      day: 5,
      status: "ok",
      syncedAt: "2027-01-08T22:30:00.000Z",
    })
  );
  await store.mutate(() =>
    store.updateMember("m_1", { name: "Mahir", currentBook: "Meditations", avatarDataUrl: TINY_PNG })
  );
  await store.mutate(() => store.upsertEntry("m_1", 5, { workout: true }));
  await store.mutate(() =>
    store.addCheer({ fromMemberId: "m_1", toMemberId: "m_2", day: 5, message: "Nice!" })
  );

  let reloaded = await makeStore(db);
  assert.equal(reloaded.getState().challenge.title, "75 Soft Crew");
  assert.equal(reloaded.getState().challenge.timeZone, "America/New_York");
  assert.equal(reloaded.getState().challenge.autoSyncDay, false);
  assert.equal(reloaded.getState().sheetsSync.secret, "top-secret-token");
  assert.equal(reloaded.getState().sheetsSync.lastSyncedDay, 5);
  const publicStats = reloaded.getStateWithStats();
  assert.equal(publicStats.sheetsSync.hasSecret, true);
  assert.equal("secret" in publicStats.sheetsSync, false);

  await store.mutate(() => store.reset());
  reloaded = await makeStore(db);
  assert.equal(reloaded.getState().challenge.activeDay, 1);
  assert.equal(reloaded.getState().members[0].name, "Mahir");
  assert.equal(reloaded.getState().members[0].currentBook, "Meditations");
  assert.equal(reloaded.getState().members[0].avatarDataUrl, TINY_PNG);
  assert.equal(reloaded.getState().sheetsSync.secret, "top-secret-token");
  assert.equal(Object.keys(reloaded.getState().entries).length, 0);
  assert.equal(reloaded.getState().cheers.length, 0);
  assert.equal(db._getCollection("entries").size, 0);
  assert.equal(db._getCollection("cheers").size, 0);

  const imported = {
    challenge: {
      title: "Imported Crew",
      subtitle: "Backup",
      startDate: "2027-03-01",
      timeZone: "America/Chicago",
      activeDay: 3,
      weeklyCheatMealLimit: 2,
    },
    members: [{ id: "m_a", name: "Alex", accent: "#007AFF", isHost: true, currentBook: "Dune" }],
    entries: {
      "m_a:1": {
        workout: true,
        workoutNote: "Run",
        noAlcohol: true,
        pagesRead: 10,
        readDone: true,
        waterLiters: 3,
        waterDone: true,
        mindfulEating: true,
        cheatMealUsed: false,
        note: "Day 1 done",
        updatedAt: "2027-03-01T12:00:00.000Z",
      },
    },
    cheers: [],
  };
  await store.mutate(() => store.importState(imported));
  reloaded = await makeStore(db);
  assert.equal(reloaded.getState().challenge.title, "Imported Crew");
  assert.equal(reloaded.getState().members[0].currentBook, "Dune");
  assert.equal(db._getCollection("members").size, 1);
  assert.equal(db._getCollection("entries").size, 1);
  assert.equal(db._getCollection("cheers").size, 0);
});

test("Firestore hydrates legacy docs lacking sheetsSync, avatarDataUrl, and currentBook and rolls back failed writes", async () => {
  const db = createMockFirestore();
  db._getCollection("challenges").set("default", {
    version: 1,
    title: "75 Soft",
    subtitle: "New Year Reset",
    startDate: "2027-01-01",
    totalDays: 75,
    activeDay: 8,
    weeklyCheatMealLimit: 2,
  });
  db._getCollection("members").set("m_1", {
    id: "m_1",
    name: "You",
    initials: "Y",
    accent: "#007AFF",
    isHost: true,
    order: 0,
  });

  const store = await makeStore(db);
  assert.equal(store.getState().challenge.timeZone, "America/Chicago");
  assert.equal(store.getState().challenge.autoSyncDay, true);
  assert.equal(store.getState().sheetsSync.endOfDayTime, "23:59");
  assert.equal(store.getState().members[0].avatarDataUrl, null);
  assert.equal(store.getState().members[0].currentBook, "");

  const before = structuredClone(store.getState());
  db._failNextCommit(new Error("Simulated Firestore write failure"));
  await assert.rejects(
    () =>
      store.mutate(() =>
        store.addCheer({
          fromMemberId: "m_1",
          toMemberId: "m_1",
          day: 8,
          message: "Should roll back",
        })
      ),
    /Simulated Firestore write failure/
  );
  assert.deepEqual(store.getState(), before);

  db._failNextCommit(new Error("Simulated batch failure"));
  await assert.rejects(
    () => store.mutate(() => store.reset()),
    /Simulated batch failure/
  );
  assert.deepEqual(store.getState(), before);
});

test("Firestore never wipes existing members or entries when challenges/default is missing", async () => {
  const db = createMockFirestore();
  db._getCollection("members").set("m_1", {
    id: "m_1",
    name: "Mahir",
    initials: "M",
    accent: "#007AFF",
    isHost: true,
    avatarDataUrl: TINY_PNG,
    currentBook: "Dune",
    order: 0,
  });
  db._getCollection("entries").set("m_1:1", {
    memberId: "m_1",
    day: 1,
    workout: true,
    workoutNote: "Tennis",
  });

  const store = await makeStore(db);
  assert.equal(store.getState().members.length, 1);
  assert.equal(store.getState().members[0].name, "Mahir");
  assert.equal(store.getState().members[0].currentBook, "Dune");
  assert.equal(store.getState().entries["m_1:1"].workout, true);
  assert.equal(store.getState().entries["m_1:1"].workoutNote, "Tennis");
  assert.equal(store.getState().entries["m_1:1"].pagesRead, 0);
  assert.equal(store.getState().entries["m_1:1"].waterLiters, 0);
  assert.equal(db._getCollection("challenges").has("default"), true);
});

test("ChallengeStore preserves weeklyCheatMealLimit: 0 and normalizes partial entries and malformed keys", async () => {
  const db = createMockFirestore();
  const store = await makeStore(db);

  await store.mutate(() =>
    store.importState({
      challenge: {
        title: "   Strict Crew   ",
        startDate: "2026-12-28",
        timeZone: "America/Chicago",
        activeDay: 2,
        weeklyCheatMealLimit: 0,
      },
      members: [
        { id: "bad/id", name: "Alex", accent: "#007AFF", isHost: true },
        { id: "m_1", name: "Sam", accent: "not-a-color" },
      ],
      entries: {
        "m_1:1": { workout: 1, pagesRead: 999, waterLiters: 8.44, note: "x".repeat(400) },
        "bad/key": { workout: true },
      },
      cheers: [
        { id: "c/bad", fromMemberId: "m_1", toMemberId: "m_1", day: 99, message: "Hi!" },
        "not-an-object",
      ],
    })
  );

  const state = store.getState();
  assert.equal(state.challenge.title, "Strict Crew");
  assert.equal(state.challenge.weeklyCheatMealLimit, 0);
  assert.equal(state.members[0].id, "m_1");
  assert.equal(state.members[1].id, "m_2");
  assert.equal(state.entries["bad/key"], undefined);
  assert.equal(state.entries["m_1:1"].workout, true);
  assert.equal(state.entries["m_1:1"].pagesRead, 500);
  assert.equal(state.entries["m_1:1"].waterLiters, 6);
  assert.equal(state.entries["m_1:1"].note.length, 280);
  assert.equal(state.cheers.length, 1);
  assert.equal(state.cheers[0].id, "c_1");
  assert.equal(state.cheers[0].day, 75);
});

test("ChallengeStore refuses ephemeral JSON on Cloud Run and rejects invalid FIRESTORE_DATABASE_ID", () => {
  const savedKService = process.env.K_SERVICE;
  const savedBackend = process.env.STORE_BACKEND;
  const savedAllow = process.env.ALLOW_EPHEMERAL_JSON_ON_CLOUD_RUN;
  const savedDbId = process.env.FIRESTORE_DATABASE_ID;
  try {
    process.env.K_SERVICE = "seventy-five-soft";
    process.env.STORE_BACKEND = "json";
    delete process.env.ALLOW_EPHEMERAL_JSON_ON_CLOUD_RUN;
    assert.throws(
      () => new ChallengeStore("/tmp/nonexistent-75soft.json"),
      /ephemeral JSON storage/
    );

    delete process.env.K_SERVICE;
    delete process.env.STORE_BACKEND;
    process.env.FIRESTORE_DATABASE_ID = "INVALID DB!";
    assert.throws(
      () => new ChallengeStore("/unused.json", { backend: "firestore" }),
      /Invalid FIRESTORE_DATABASE_ID/
    );
  } finally {
    if (savedKService === undefined) delete process.env.K_SERVICE;
    else process.env.K_SERVICE = savedKService;
    if (savedBackend === undefined) delete process.env.STORE_BACKEND;
    else process.env.STORE_BACKEND = savedBackend;
    if (savedAllow === undefined) delete process.env.ALLOW_EPHEMERAL_JSON_ON_CLOUD_RUN;
    else process.env.ALLOW_EPHEMERAL_JSON_ON_CLOUD_RUN = savedAllow;
    if (savedDbId === undefined) delete process.env.FIRESTORE_DATABASE_ID;
    else process.env.FIRESTORE_DATABASE_ID = savedDbId;
  }
});

test("Firestore persists and rehydrates multi-select workoutTypes and Apple Health workouts[]", async () => {
  const db = createMockFirestore();
  const store = await makeStore(db);

  await store.mutate(() =>
    store.upsertEntry("m_1", 2, {
      workout: true,
      workoutTypes: ["Run", "Lift"],
      workouts: [
        {
          id: "hk_1",
          source: "apple_health",
          activityType: "Running",
          chip: "Run",
          title: "Outdoor Run",
          startTime: "2026-12-29T13:15:00Z",
          endTime: "2026-12-29T14:04:00Z",
          durationMinutes: 49,
          distanceMiles: 4.62,
          activeCalories: 518,
          avgHeartRate: 154,
          maxHeartRate: 172,
          deviceName: "Apple Watch",
        },
        {
          id: "hk_2",
          source: "apple_health",
          activityType: "Weight Training",
          chip: "Lift",
          title: "Upper Body Lift",
          startTime: "2026-12-29T23:00:00Z",
          endTime: "2026-12-29T23:35:00Z",
          durationMinutes: 35,
          distanceMiles: null,
          activeCalories: 310,
          avgHeartRate: 128,
          maxHeartRate: 149,
          deviceName: "Apple Watch",
        },
      ],
    })
  );

  const reloaded = await makeStore(db);
  const entry = reloaded.getState().entries["m_1:2"];
  assert.deepEqual(entry.workoutTypes, ["Run", "Lift"]);
  assert.equal(entry.workoutNote, "Run + Lift");
  assert.equal(entry.workouts.length, 2);
  assert.equal(entry.workouts[0].title, "Outdoor Run");
  assert.equal(entry.workouts[0].distanceMiles, 4.62);
  assert.equal(entry.workouts[1].title, "Upper Body Lift");
  assert.equal(entry.workouts[1].distanceMiles, null);
});

test("Firestore persists per-member habitOrder across rehydration and reset, and hydrates legacy members to null", async () => {
  const db = createMockFirestore();
  const store = await makeStore(db);

  assert.equal(store.getState().members[0].habitOrder, null);
  await store.mutate(() =>
    store.updateMember("m_1", { habitOrder: ["mindful", "read", "invalid", "read"] })
  );

  // Simulate legacy member doc lacking habitOrder
  const legacyDoc = { ...db._getCollection("members").get("m_2") };
  delete legacyDoc.habitOrder;
  db._getCollection("members").set("m_2", legacyDoc);

  let reloaded = await makeStore(db);
  assert.deepEqual(reloaded.getState().members[0].habitOrder, [
    "mindful",
    "read",
    "workout",
    "noAlcohol",
    "water",
  ]);
  assert.equal(reloaded.getState().members[1].habitOrder, null);

  await reloaded.mutate(() => reloaded.reset());
  reloaded = await makeStore(db);
  assert.deepEqual(reloaded.getState().members[0].habitOrder, [
    "mindful",
    "read",
    "workout",
    "noAlcohol",
    "water",
  ]);
});

test("Firestore hydrates V1 legacy docs lacking workoutMinutes, fourthWorkoutSlot, and feedPosts with zero data loss", async () => {
  const db = createMockFirestore();
  db._getCollection("challenges").set("default", {
    version: 1,
    title: "75 Soft",
    subtitle: "New Year Reset",
    startDate: "2026-12-28",
    timeZone: "America/Chicago",
    totalDays: 75,
    activeDay: 1,
    autoSyncDay: true,
    weeklyCheatMealLimit: 2,
  });
  db._getCollection("members").set("m_1", {
    id: "m_1",
    name: "Mahir",
    initials: "M",
    accent: "#007AFF",
    isHost: true,
    currentBook: "Inspired",
    order: 0,
  });
  db._getCollection("entries").set("m_1:1", {
    memberId: "m_1",
    day: 1,
    workout: true,
    noAlcohol: true,
    pagesRead: 10,
    readDone: true,
    waterLiters: 3,
    waterDone: true,
    mindfulEating: true,
  });

  const store = await makeStore(db);
  const state = store.getStateWithStats(1);
  assert.equal(state.members[0].fourthWorkoutSlot, null);
  assert.equal(state.entries["m_1:1"].workoutMinutes, 45);
  assert.equal(state.entries["m_1:1"].workout, true);
  assert.equal(state.statsByMember.m_1.perfectDays, 1);
  assert.equal(state.statsByMember.m_1.currentStreak, 1);
  assert.deepEqual(state.feedPosts, []);
});

test("Firestore persists feedPosts, likes, comments, fourthWorkoutSlot, and cascades member deletion cleanly", async () => {
  const db = createMockFirestore();
  const store = await makeStore(db);

  await store.mutate(() => store.updateMember("m_2", { fourthWorkoutSlot: "Soccer" }));
  const completed = await store.mutate(() =>
    store.completeWorkout({
      memberId: "m_1",
      day: 1,
      title: "Afternoon Push",
      durationMinutes: 50,
      totalVolume: 8400,
      doneSets: 8,
      exercises: [
        { id: "bench_press", name: "Bench Press", group: "Chest", kind: "strength", best: "185×5", setsDetail: ["185×5"] },
      ],
    })
  );
  const postId = completed.post.id;
  await store.mutate(() => store.toggleFeedLike(postId, "m_2"));
  await store.mutate(() => store.addFeedComment(postId, { authorMemberId: "m_3", text: "Solid work!" }));
  await store.mutate(() =>
    store.completeWorkout({
      memberId: "m_2",
      day: 1,
      title: "Friend Run",
      durationMinutes: 30,
      distanceMiles: 3.1,
      exercises: [
        { id: "outdoor_run", name: "Outdoor Run", group: "Running", kind: "running", best: "3.1 mi", setsDetail: ["3.1 mi"] },
      ],
    })
  );

  let reloaded = await makeStore(db);
  assert.equal(reloaded.getState().members.find((m) => m.id === "m_2").fourthWorkoutSlot, "Soccer");
  assert.equal(reloaded.getState().feedPosts.length, 2);
  const saved = reloaded.getState().feedPosts.find((p) => p.id === postId);
  assert.deepEqual(saved.likeMemberIds, ["m_2"]);
  assert.equal(saved.comments[0].text, "Solid work!");

  // Deleting m_2 removes m_2's authored post and strips m_2 from likes on m_1's post
  await reloaded.mutate(() => reloaded.deleteMember("m_2"));
  reloaded = await makeStore(db);
  assert.equal(reloaded.getState().feedPosts.length, 1);
  assert.deepEqual(reloaded.getState().feedPosts[0].likeMemberIds, []);
  assert.equal(reloaded.getState().feedPosts[0].comments.length, 1);
});



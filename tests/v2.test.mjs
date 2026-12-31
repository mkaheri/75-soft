import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const ROOT = path.resolve(import.meta.dirname, "..");

async function startTempServer() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "75soft-v2-test-"));
  const dataFile = path.join(dir, "state.json");
  const port = 4200 + Math.floor(Math.random() * 500);
  const child = spawn(process.execPath, [path.join(ROOT, "server.mjs")], {
    cwd: ROOT,
    env: {
      ...process.env,
      PORT: String(port),
      STORE_BACKEND: "json",
      V2_TEST_AUTH: "1",
      DATA_FILE: dataFile,
      GROUP_PASSCODE: "1998",
      APPLE_TEAM_ID: "TEAM123456",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  const base = `http://127.0.0.1:${port}`;
  let stderr = "";
  child.stderr.on("data", (d) => {
    stderr += d.toString();
  });

  for (let i = 0; i < 40; i += 1) {
    try {
      const r = await fetch(`${base}/healthz`);
      if (r.ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }

  async function req(urlPath, { method = "GET", token = null, cookie = null, body = undefined } = {}) {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (cookie) headers.Cookie = cookie;
    if (body !== undefined) headers["Content-Type"] = "application/json";
    const res = await fetch(`${base}${urlPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {}
    return { status: res.status, headers: res.headers, text, json };
  }

  return {
    base,
    dataFile,
    req,
    async stop() {
      child.kill("SIGTERM");
      await new Promise((resolve) => child.once("exit", resolve));
      fs.rmSync(dir, { recursive: true, force: true });
      if (stderr && /Error|ReferenceError|SyntaxError/.test(stderr)) {
        throw new Error(`Server stderr:\n${stderr}`);
      }
    },
  };
}

test("V2 routes enforce 401 while V1 passcode auth, AASA, and /join/:code work", async () => {
  const srv = await startTempServer();
  try {
    assert.equal((await srv.req("/api/me")).status, 401);
    assert.equal((await srv.req("/api/feed?scope=crew")).status, 401);
    assert.equal((await srv.req("/api/crews", { method: "POST", body: { title: "X" } })).status, 401);

    // V1 passcode still works untouched
    const statusRes = await srv.req("/api/auth/status");
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.json.required, true);
    assert.equal(statusRes.json.authenticated, false);

    const verifyRes = await srv.req("/api/auth/verify", {
      method: "POST",
      body: { passcode: "1998" },
    });
    assert.equal(verifyRes.status, 200);
    assert.ok(verifyRes.json.token);

    const v1State = await srv.req("/api/state", { token: verifyRes.json.token });
    assert.equal(v1State.status, 200);
    assert.equal(v1State.json.members.length, 6);

    // Universal Links AASA & /join/:code SPA shell
    const aasa = await srv.req("/.well-known/apple-app-site-association");
    assert.equal(aasa.status, 200);
    assert.equal(aasa.json.applinks.details[0].appID, "TEAM123456.com.mkaheri.seventyfivesoft");
    const joinHtml = await srv.req("/join/ABC123");
    assert.equal(joinHtml.status, 200);
    assert.match(joinHtml.text, /<div class="app-shell">/);
  } finally {
    await srv.stop();
  }
});

test("V2 full lifecycle: bootstrap, crews, invites, owner-only entries, legacy claim, workouts, feed, kudos, follow, delete", async () => {
  const srv = await startTempServer();
  try {
    const tAlice = "test-uid:u_alice:alice@example.com:Alice:apple";
    const tBob = "test-uid:u_bob:bob@example.com:Bob:google";
    const tSolo = "test-uid:u_solo:solo@example.com:Solo:apple";

    // Seed V1 entry using V1 passcode so we can prove claim-legacy is non-destructive
    const v1Auth = await srv.req("/api/auth/verify", { method: "POST", body: { passcode: "1998" } });
    const v1Token = v1Auth.json.token;
    await srv.req("/api/entries/m_1/1", {
      method: "PUT",
      token: v1Token,
      body: { workout: true, workoutMinutes: 65, waterLiters: 3, noAlcohol: true },
    });
    const v1Before = await srv.req("/api/state", { token: v1Token });

    // 1. Bootstrap Alice, Bob, Solo
    for (const [tok, name] of [
      [tAlice, "Alice"],
      [tBob, "Bob"],
      [tSolo, "Solo"],
    ]) {
      const b = await srv.req("/api/me/bootstrap", {
        method: "POST",
        token: tok,
        body: { displayName: name },
      });
      assert.equal(b.status, 200);
      assert.equal(b.json.user.displayName, name);
    }

    // PATCH /api/me prefs
    const pMe = await srv.req("/api/me", {
      method: "PATCH",
      token: tAlice,
      body: {
        habitOrder: ["water", "workout", "read", "noAlcohol", "mindful"],
        feedVisibility: "followers",
        gymDarkMode: true,
      },
    });
    assert.equal(pMe.status, 200);
    assert.deepEqual(pMe.json.user.habitOrder, ["water", "workout", "read", "noAlcohol", "mindful"]);
    assert.equal(pMe.json.user.gymDarkMode, true);

    // 2. Solo crew creation
    const soloCrew = await srv.req("/api/crews", {
      method: "POST",
      token: tSolo,
      body: { isSolo: true, title: "Solo Run" },
    });
    assert.equal(soloCrew.status, 201);
    assert.equal(soloCrew.json.inviteCode, null);

    // 3. Group crew creation & invite preview + join
    const aliceCrew = await srv.req("/api/crews", {
      method: "POST",
      token: tAlice,
      body: { title: "Morning Club", startDate: "2026-12-28", timeZone: "America/Chicago" },
    });
    assert.equal(aliceCrew.status, 201);
    const crewId = aliceCrew.json.crew.id;
    const code = aliceCrew.json.inviteCode;
    assert.match(code, /^[A-Z2-9]{6}$/);

    const preview = await srv.req(`/api/invites/${code}`, { token: tBob });
    assert.equal(preview.status, 200);
    assert.equal(preview.json.title, "Morning Club");

    const joined = await srv.req(`/api/invites/${code}/join`, { method: "POST", token: tBob });
    assert.equal(joined.status, 200);
    assert.equal(joined.json.crew.memberCount, 2);

    // 4. Non-member cannot write to Alice's crew entry (403)
    const denied = await srv.req(`/api/crews/${crewId}/entries/1`, {
      method: "PUT",
      token: tSolo,
      body: { workoutMinutes: 45 },
    });
    assert.equal(denied.status, 403);

    // 5. Alice closes all 5 habits with flexible 70 / 45 min
    const putAll = await srv.req(`/api/crews/${crewId}/entries/1`, {
      method: "PUT",
      token: tAlice,
      body: { workoutMinutes: 70, noAlcohol: true, pagesRead: 12, waterLiters: 3.5, mindfulEating: true },
    });
    assert.equal(putAll.status, 200);
    assert.equal(putAll.json.entry.workoutMinutes, 70);
    assert.equal(putAll.json.entry.workout, true);

    // 6. Complete workout with custom iconSlug & postToFeed
    const wRes = await srv.req("/api/v2/workouts/complete", {
      method: "POST",
      token: tAlice,
      body: {
        crewId,
        day: 1,
        title: "Upper Body Push",
        tag: "Strength",
        iconSlug: "strength",
        durationMinutes: 55,
        totalVolume: 8400,
        doneSets: 12,
        postToFeed: true,
        caption: "Felt strong today",
      },
    });
    assert.equal(wRes.status, 201);
    assert.equal(wRes.json.post.iconSlug, "strength");
    const postId = wRes.json.post.id;

    // 7. Crew feed & kudos toggle
    const crewFeed = await srv.req(`/api/feed?scope=crew&crewId=${crewId}`, { token: tBob });
    assert.equal(crewFeed.status, 200);
    assert.ok(crewFeed.json.posts.length >= 2); // workout + 5/5 milestone

    const kudos = await srv.req(`/api/feed/${postId}/kudos`, { method: "POST", token: tBob });
    assert.equal(kudos.status, 200);
    assert.equal(kudos.json.cheered, true);
    assert.equal(kudos.json.kudosCount, 1);

    // 8. Follow / Following feed / User Profile
    const follow = await srv.req("/api/users/u_alice/follow", { method: "POST", token: tBob });
    assert.equal(follow.status, 200);
    const followingFeed = await srv.req("/api/feed?scope=following", { token: tBob });
    assert.equal(followingFeed.status, 200);
    assert.ok(followingFeed.json.posts.some((p) => p.id === postId));

    const prof = await srv.req("/api/users/u_alice/profile", { token: tBob });
    assert.equal(prof.status, 200);
    assert.equal(prof.json.isFollowing, true);
    assert.equal(prof.json.followersCount, 1);

    // 9. Claim V1 Legacy Profile (non-destructive + 409 double-claim)
    const claim1 = await srv.req("/api/me/claim-legacy", {
      method: "POST",
      token: tSolo,
      body: { memberId: "m_1" },
    });
    assert.equal(claim1.status, 200);
    assert.equal(claim1.json.claimedMemberId, "m_1");

    const claim2 = await srv.req("/api/me/claim-legacy", {
      method: "POST",
      token: tBob,
      body: { memberId: "m_1" },
    });
    assert.equal(claim2.status, 409);

    const v1After = await srv.req("/api/state", { token: v1Token });
    assert.deepEqual(v1After.json.entries, v1Before.json.entries);
    assert.deepEqual(v1After.json.members, v1Before.json.members);

    // 10. DELETE /api/me removes Alice & transfers crew host to Bob
    const delRes = await srv.req("/api/me", { method: "DELETE", token: tAlice });
    assert.equal(delRes.status, 200);
    const afterDelCrew = await srv.req(`/api/crews/${crewId}/state`, { token: tBob });
    assert.equal(afterDelCrew.status, 200);
    assert.equal(afterDelCrew.json.crew.hostUid, "u_bob");
    assert.equal(afterDelCrew.json.members.length, 1);
    const bobMe = await srv.req("/api/me", { token: tBob });
    assert.equal(bobMe.status, 200);
    const aliceProfileAfter = await srv.req("/api/users/u_alice/profile", { token: tBob });
    assert.equal(aliceProfileAfter.status, 404);
  } finally {
    await srv.stop();
  }
});

test("Training Plans: V1 & V2 CRUD, crew toggle, owner-only 403, cross-platform import, AASA /plan/*, and /plan/:shareId fallback", async () => {
  const srv = await startTempServer();
  try {
    // AASA includes /plan/* and /plan/:shareId serves SPA shell
    const aasa = await srv.req("/.well-known/apple-app-site-association");
    assert.equal(aasa.status, 200);
    assert.deepEqual(aasa.json.applinks.details[0].paths, ["/join/*", "/plan/*"]);
    const planHtml = await srv.req("/plan/TEST1234");
    assert.equal(planHtml.status, 200);
    assert.match(planHtml.text, /<title>Beyond<\/title>/);

    // V1 passcode auth
    const v1Auth = await srv.req("/api/auth/verify", { method: "POST", body: { passcode: "1998" } });
    const v1Token = v1Auth.json.token;

    // 1. V1 create Training Plan
    const v1Create = await srv.req("/api/plans", {
      method: "POST",
      token: v1Token,
      body: {
        authorId: "m_1",
        title: "V1 Push Pull Legs",
        subtitle: "45 min minimum",
        sharedWithCrew: true,
        sessions: [
          {
            dayOfWeek: "Mon",
            title: "Push Day",
            iconSlug: "strength",
            exercises: [{ id: "barbell_bench_press", name: "Barbell Bench Press", group: "Chest", kind: "strength", sets: 3, a: "135", b: "10" }],
          },
        ],
      },
    });
    assert.equal(v1Create.status, 201);
    const v1Plan = v1Create.json.plan;
    assert.match(v1Plan.shareId, /^[A-Z2-9]{8}$/);
    assert.ok(v1Create.json.state.trainingPlans.some((p) => p.id === v1Plan.id));

    // Public GET /api/shared-plans/:shareId works without auth
    const pubV1 = await srv.req(`/api/shared-plans/${v1Plan.shareId}`);
    assert.equal(pubV1.status, 200);
    assert.equal(pubV1.json.plan.title, "V1 Push Pull Legs");

    // V1 PATCH updates both V1 state and shared copy
    const v1Patch = await srv.req(`/api/plans/${v1Plan.id}`, {
      method: "PATCH",
      token: v1Token,
      body: { title: "V1 PPL Updated", sharedWithCrew: false },
    });
    assert.equal(v1Patch.status, 200);
    assert.equal(v1Patch.json.plan.title, "V1 PPL Updated");
    assert.equal(v1Patch.json.plan.sharedWithCrew, false);
    assert.equal((await srv.req(`/api/shared-plans/${v1Plan.shareId}`)).json.plan.title, "V1 PPL Updated");

    // 2. V2 users bootstrap + crew
    const tAlice = "test-uid:u_p_alice:alice@example.com:Alice:apple";
    const tBob = "test-uid:u_p_bob:bob@example.com:Bob:google";
    await srv.req("/api/me/bootstrap", { method: "POST", token: tAlice, body: { displayName: "Alice" } });
    await srv.req("/api/me/bootstrap", { method: "POST", token: tBob, body: { displayName: "Bob" } });
    const crewRes = await srv.req("/api/crews", { method: "POST", token: tAlice, body: { title: "Plan Crew" } });
    const crewId = crewRes.json.crew.id;
    await srv.req(`/api/invites/${crewRes.json.inviteCode}/join`, { method: "POST", token: tBob });

    // Cross-platform import V1 -> V2
    const v2Imp = await srv.req(`/api/v2/plans/import/${v1Plan.shareId}`, {
      method: "POST",
      token: tAlice,
      body: { crewId },
    });
    assert.equal(v2Imp.status, 201);
    const aliceImported = v2Imp.json.plan;
    assert.notEqual(aliceImported.shareId, v1Plan.shareId);
    assert.equal(aliceImported.sharedWithCrew, false);

    // Owner-only 403 guard for Bob on Alice's plan
    assert.equal(
      (await srv.req(`/api/v2/plans/${aliceImported.id}`, { method: "PATCH", token: tBob, body: { title: "Hacked" } })).status,
      403
    );
    assert.equal(
      (await srv.req(`/api/v2/plans/${aliceImported.id}`, { method: "DELETE", token: tBob })).status,
      403
    );

    // Toggle crew sharing ON -> Bob sees it in crewPlans
    const shareOn = await srv.req(`/api/v2/plans/${aliceImported.id}`, {
      method: "PATCH",
      token: tAlice,
      body: { sharedWithCrew: true },
    });
    assert.equal(shareOn.status, 200);
    const bobList = await srv.req(`/api/v2/plans?crewId=${crewId}`, { token: tBob });
    assert.equal(bobList.status, 200);
    assert.equal(bobList.json.myPlans.length, 0);
    assert.ok(bobList.json.crewPlans.some((p) => p.id === aliceImported.id));

    // Cross-platform import V2 -> V1
    const v1Imp = await srv.req(`/api/plans/import/${aliceImported.shareId}`, {
      method: "POST",
      token: v1Token,
      body: { authorId: "m_2" },
    });
    assert.equal(v1Imp.status, 201);
    assert.equal(v1Imp.json.plan.authorId, "m_2");
    assert.equal(v1Imp.json.plan.title, "V1 PPL Updated");

    // V1 DELETE removes shared copy (404)
    const v1Del = await srv.req(`/api/plans/${v1Plan.id}`, { method: "DELETE", token: v1Token });
    assert.equal(v1Del.status, 200);
    assert.equal((await srv.req(`/api/shared-plans/${v1Plan.shareId}`)).status, 404);
    assert.equal(v1Del.json.state.trainingPlans.some((p) => p.id === v1Plan.id), false);

    // V2 DELETE removes plan and shared copy (404)
    const v2Del = await srv.req(`/api/v2/plans/${aliceImported.id}`, { method: "DELETE", token: tAlice });
    assert.equal(v2Del.status, 200);
    assert.equal((await srv.req(`/api/shared-plans/${aliceImported.shareId}`)).status, 404);
  } finally {
    await srv.stop();
  }
});

test("Founding Crew two-way bridge: V1 <-> legacy-dec2026 live sync, unclaimed fallback, late-claim re-attribution, and non-legacy isolation", async () => {
  const srv = await startTempServer();
  try {
    const v1Auth = await srv.req("/api/auth/verify", { method: "POST", body: { passcode: "1998" } });
    const v1Token = v1Auth.json.token;
    const tAlice = "test-uid:u_br_alice:alice@example.com:Alice:apple";
    const tBob = "test-uid:u_br_bob:bob@example.com:Bob:google";
    const tOther = "test-uid:u_br_other:other@example.com:Other:apple";

    // 1. Seed V1 entry + workout post + Training Plan BEFORE anyone claims
    await srv.req("/api/entries/m_1/1", {
      method: "PUT",
      token: v1Token,
      body: { workoutMinutes: 50, waterLiters: 3, noAlcohol: true },
    });
    const seedWorkout = await srv.req("/api/workouts/complete", {
      method: "POST",
      token: v1Token,
      body: { memberId: "m_1", day: 1, title: "Seeded V1 Run", durationMinutes: 50 },
    });
    assert.equal(seedWorkout.status, 201);
    const seedPostId = seedWorkout.json.post.id;

    const seedPlan = await srv.req("/api/plans", {
      method: "POST",
      token: v1Token,
      body: {
        authorId: "m_1",
        title: "Seeded V1 Plan",
        sharedWithCrew: true,
        sessions: [{ dayOfWeek: "Mon", title: "Full Body", exercises: [] }],
      },
    });
    assert.equal(seedPlan.status, 201);
    const seedPlanId = seedPlan.json.plan.id;

    const v1SnapshotBeforeClaim = await srv.req("/api/state", { token: v1Token });

    // Bootstrap users
    for (const [tok, name] of [
      [tAlice, "Alice"],
      [tBob, "Bob"],
      [tOther, "Other"],
    ]) {
      assert.equal((await srv.req("/api/me/bootstrap", { method: "POST", token: tok, body: { displayName: name } })).status, 200);
    }

    // 2. Alice claims m_1 on iOS -> V1 data untouched, seeded post & plan appear in legacy-dec2026
    const claimAlice = await srv.req("/api/me/claim-legacy", { method: "POST", token: tAlice, body: { memberId: "m_1" } });
    assert.equal(claimAlice.status, 200);
    const v1AfterClaim = await srv.req("/api/state", { token: v1Token });
    assert.deepEqual(v1AfterClaim.json.entries, v1SnapshotBeforeClaim.json.entries);
    assert.deepEqual(v1AfterClaim.json.feedPosts, v1SnapshotBeforeClaim.json.feedPosts);

    const aliceFeedInit = await srv.req("/api/feed?scope=crew&crewId=legacy-dec2026", { token: tAlice });
    assert.ok(aliceFeedInit.json.posts.some((p) => p.id === seedPostId && p.author.uid === "u_br_alice"));
    const alicePlansInit = await srv.req("/api/v2/plans?crewId=legacy-dec2026", { token: tAlice });
    assert.ok(alicePlansInit.json.myPlans.some((p) => p.id === seedPlanId));

    // 3. iOS V2 -> Web V1: entry, workout, cheer to legacy_m_2, profile update, Training Plan
    const upDay2 = await srv.req("/api/crews/legacy-dec2026/entries/2", {
      method: "PUT",
      token: tAlice,
      body: { workoutMinutes: 65, waterLiters: 3.5, pagesRead: 12, noAlcohol: true, mindfulEating: true },
    });
    assert.equal(upDay2.status, 200);

    const iosWorkout = await srv.req("/api/v2/workouts/complete", {
      method: "POST",
      token: tAlice,
      body: { crewId: "legacy-dec2026", day: 2, title: "iOS Push Session", tag: "Strength", durationMinutes: 65, postToFeed: true },
    });
    assert.equal(iosWorkout.status, 201);
    const iosPostId = iosWorkout.json.post.id;

    const iosCheer = await srv.req("/api/crews/legacy-dec2026/cheers", {
      method: "POST",
      token: tAlice,
      body: { toUid: "legacy_m_2", day: 2, message: "Crush Day 2!" },
    });
    assert.equal(iosCheer.status, 201);

    await srv.req("/api/me", { method: "PATCH", token: tAlice, body: { displayName: "Alice M", currentBook: "Can't Hurt Me" } });

    const iosPlan = await srv.req("/api/v2/plans", {
      method: "POST",
      token: tAlice,
      body: {
        crewId: "legacy-dec2026",
        title: "iOS Hybrid Plan",
        sharedWithCrew: true,
        sessions: [{ dayOfWeek: "Wed", title: "Tempo Run", exercises: [] }],
      },
    });
    assert.equal(iosPlan.status, 201);
    const iosPlanId = iosPlan.json.plan.id;

    const v1StateAfterIos = await srv.req("/api/state", { token: v1Token });
    assert.equal(v1StateAfterIos.json.entries["m_1:2"]?.workoutMinutes, 65);
    assert.equal(v1StateAfterIos.json.entries["m_1:2"]?.pagesRead, 12);
    assert.ok(v1StateAfterIos.json.feedPosts.some((p) => p.id === iosPostId && p.authorMemberId === "m_1" && p.title === "iOS Push Session"));
    assert.ok(v1StateAfterIos.json.cheers.some((c) => c.fromMemberId === "m_1" && c.toMemberId === "m_2" && c.message === "Crush Day 2!"));
    const v1M1 = v1StateAfterIos.json.members.find((m) => m.id === "m_1");
    assert.equal(v1M1.name, "Alice M");
    assert.equal(v1M1.currentBook, "Can't Hurt Me");
    assert.ok(v1StateAfterIos.json.trainingPlans.some((p) => p.id === iosPlanId && p.authorId === "m_1"));

    // 4. Web V1 -> iOS V2: unclaimed friend m_2 logs entry, workout, likes Alice's post, cheers, updates profile, creates plan
    await srv.req("/api/entries/m_2/2", { method: "PUT", token: v1Token, body: { workoutMinutes: 48, waterLiters: 3 } });
    const v1M2Workout = await srv.req("/api/workouts/complete", {
      method: "POST",
      token: v1Token,
      body: { memberId: "m_2", day: 2, title: "Web Morning Jog", durationMinutes: 48 },
    });
    assert.equal(v1M2Workout.status, 201);
    const m2PostId = v1M2Workout.json.post.id;

    await srv.req(`/api/feed/${iosPostId}/like`, { method: "POST", token: v1Token, body: { memberId: "m_2" } });
    await srv.req("/api/cheers", { method: "POST", token: v1Token, body: { fromMemberId: "m_2", toMemberId: "m_1", day: 2, message: "Nice lift!" } });
    await srv.req("/api/members/m_2", { method: "PATCH", token: v1Token, body: { name: "Samira W", currentBook: "Deep Work" } });
    const v1M2Plan = await srv.req("/api/plans", {
      method: "POST",
      token: v1Token,
      body: {
        authorId: "m_2",
        title: "Web Legs Plan",
        sharedWithCrew: true,
        sessions: [{ dayOfWeek: "Fri", title: "Leg Day", exercises: [] }],
      },
    });
    const m2PlanId = v1M2Plan.json.plan.id;

    const crewStateV2 = await srv.req("/api/crews/legacy-dec2026/state", { token: tAlice });
    assert.equal(crewStateV2.json.entries["legacy_m_2:2"]?.workoutMinutes, 48);
    assert.ok(crewStateV2.json.cheers.some((c) => c.fromUid === "legacy_m_2" && c.toUid === "u_br_alice" && c.message === "Nice lift!"));

    const feedV2 = await srv.req("/api/feed?scope=crew&crewId=legacy-dec2026", { token: tAlice });
    const m2FeedPost = feedV2.json.posts.find((p) => p.id === m2PostId);
    assert.ok(m2FeedPost, "Expected m_2 Web workout post in iOS feed");
    assert.equal(m2FeedPost.author.displayName, "Samira W");
    assert.notEqual(m2FeedPost.author.displayName, "Athlete");
    const aliceFeedPost = feedV2.json.posts.find((p) => p.id === iosPostId);
    assert.ok(aliceFeedPost.kudosUids.includes("legacy_m_2"));

    const m2PlaceholderProf = await srv.req("/api/users/legacy_m_2/profile", { token: tAlice });
    assert.equal(m2PlaceholderProf.status, 200);
    assert.equal(m2PlaceholderProf.json.isLegacyPlaceholder, true);
    assert.equal(m2PlaceholderProf.json.user.displayName, "Samira W");

    const v2PlansAfterWeb = await srv.req("/api/v2/plans?crewId=legacy-dec2026", { token: tAlice });
    assert.ok(v2PlansAfterWeb.json.crewPlans.some((p) => p.id === m2PlanId && p.title === "Web Legs Plan"));

    // 5. Late claim re-attribution: Bob claims m_2 on iOS -> entries, post, kudos, cheers, plan transfer to u_br_bob
    const claimBob = await srv.req("/api/me/claim-legacy", { method: "POST", token: tBob, body: { memberId: "m_2" } });
    assert.equal(claimBob.status, 200);

    const bobCrewState = await srv.req("/api/crews/legacy-dec2026/state", { token: tBob });
    assert.equal(bobCrewState.json.entries["u_br_bob:2"]?.workoutMinutes, 48);
    assert.ok(bobCrewState.json.cheers.some((c) => c.fromUid === "u_br_bob" && c.toUid === "u_br_alice"));
    assert.ok(bobCrewState.json.cheers.some((c) => c.fromUid === "u_br_alice" && c.toUid === "u_br_bob"));

    const bobFeed = await srv.req("/api/feed?scope=crew&crewId=legacy-dec2026", { token: tBob });
    assert.equal(bobFeed.json.posts.find((p) => p.id === m2PostId)?.author.uid, "u_br_bob");
    assert.ok(bobFeed.json.posts.find((p) => p.id === iosPostId)?.kudosUids.includes("u_br_bob"));

    const bobPlans = await srv.req("/api/v2/plans?crewId=legacy-dec2026", { token: tBob });
    assert.ok(bobPlans.json.myPlans.some((p) => p.id === m2PlanId));

    // Bob deletes his transferred workout post on iOS -> disappears on Web V1
    const delPostRes = await srv.req(`/api/feed/${m2PostId}`, { method: "DELETE", token: tBob });
    assert.equal(delPostRes.status, 200);
    const v1AfterDel = await srv.req("/api/state", { token: v1Token });
    assert.equal(v1AfterDel.json.feedPosts.some((p) => p.id === m2PostId), false);

    // 6. Non-legacy crew isolation check: separate crew MUST NOT leak into V1
    const otherCrew = await srv.req("/api/crews", { method: "POST", token: tOther, body: { title: "External Crew" } });
    const extCrewId = otherCrew.json.crew.id;
    await srv.req(`/api/crews/${extCrewId}/entries/1`, { method: "PUT", token: tOther, body: { workoutMinutes: 99 } });
    const extPost = await srv.req("/api/v2/workouts/complete", {
      method: "POST",
      token: tOther,
      body: { crewId: extCrewId, day: 1, title: "External Only Workout", durationMinutes: 99 },
    });
    const extPlan = await srv.req("/api/v2/plans", {
      method: "POST",
      token: tOther,
      body: {
        crewId: extCrewId,
        title: "External Only Plan",
        sharedWithCrew: true,
        sessions: [{ dayOfWeek: "Mon", title: "Secret", exercises: [] }],
      },
    });
    const v1Final = await srv.req("/api/state", { token: v1Token });
    assert.equal(v1Final.json.feedPosts.some((p) => p.id === extPost.json.post.id), false);
    assert.equal(v1Final.json.trainingPlans.some((p) => p.id === extPlan.json.plan.id), false);
  } finally {
    await srv.stop();
  }
});

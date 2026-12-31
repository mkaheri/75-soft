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

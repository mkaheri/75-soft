import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  ChallengeStore,
  DEFAULT_PASSCODE,
  DEFAULT_TIME_ZONE,
  computeCalendarDay,
  getDatePartsInTimeZone,
  makeAuthToken,
  isValidAuthToken,
  verifyPasscode,
} from "./lib/store.mjs";
import { buildCsvExport, pushDayToGoogleSheet } from "./lib/sheets.mjs";
import { V2Store, LEGACY_CREW_ID } from "./lib/v2store.mjs";

function v2PostToV1Post(post, authorMemberId, likeMemberIds = []) {
  if (!post || !post.id || !authorMemberId) return null;
  return {
    id: String(post.id),
    authorMemberId,
    day: post.day || 1,
    title: post.title || "Training Session",
    tag: post.tag || "Workout",
    tagColor: post.type === "perfect_day" ? "#2E8B57" : "#E05A3A",
    iconSlug: post.iconSlug || "strength",
    durationMinutes: post.durationMinutes || 0,
    calories: post.calories ?? null,
    distanceMiles: post.distanceMiles ?? null,
    avgPace: null,
    totalVolume: post.totalVolume ?? null,
    doneSets: post.doneSets || 0,
    metrics: Array.isArray(post.metrics) ? post.metrics : [],
    exercises: Array.isArray(post.exercises) ? post.exercises : [],
    likeMemberIds: Array.isArray(likeMemberIds) ? likeMemberIds : [],
    comments: [],
    createdAt: post.createdAt || new Date().toISOString(),
  };
}

let legacyCatchupInFlight = null;
async function reconcileV1FromNewerLegacy() {
  if (legacyCatchupInFlight) return legacyCatchupInFlight;
  legacyCatchupInFlight = (async () => {
    await store.ready();
    const diff = await v2Store.collectNewerLegacyUpdatesForV1(store.getState());
    if (!diff) return;
    await store.mutate(() => {
      for (const item of diff.entries) {
        store.syncMirroredEntry(item.memberId, item.day, item.entry);
      }
      for (const p of diff.posts) {
        const mapped = v2PostToV1Post(p.post, p.authorMemberId, p.likeMemberIds);
        if (mapped) store.syncMirroredFeedPost(mapped);
      }
      for (const c of diff.cheers) {
        store.syncMirroredCheer(c);
      }
      for (const pl of diff.plans) {
        store.syncMirroredTrainingPlan(pl);
      }
    });
  })().finally(() => {
    legacyCatchupInFlight = null;
  });
  return legacyCatchupInFlight;
}

const AUTH_COOKIE = "75soft_pass";
const APPLE_TEAM_ID = String(process.env.APPLE_TEAM_ID || "YOUR_APPLE_TEAM_ID").trim();
const IOS_BUNDLE_ID = "com.mkaheri.seventyfivesoft";

function parseCookies(header) {
  const out = {};
  for (const part of String(header || "").split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

const ALLOWED_CORS_ORIGINS = new Set([
  "capacitor://localhost",
  "ionic://localhost",
  "http://localhost",
  "https://localhost",
]);
const LOCAL_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

function getAllowedCorsOrigin(req) {
  const origin = String(req.headers.origin || "").trim();
  if (!origin) return null;
  if (ALLOWED_CORS_ORIGINS.has(origin) || LOCAL_ORIGIN_RE.test(origin)) {
    return origin;
  }
  return null;
}

function applyCorsHeaders(req, res) {
  const origin = getAllowedCorsOrigin(req);
  if (!origin) return;
  res.setHeader("Access-Control-Allow-Origin", origin);
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Credentials", "true");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, x-sync-secret");
}

function isRequestAuthenticated(req) {
  const cookies = parseCookies(req.headers.cookie);
  if (isValidAuthToken(cookies[AUTH_COOKIE], DEFAULT_PASSCODE)) {
    return true;
  }
  const authHeader = String(req.headers.authorization || "").trim();
  if (/^Bearer\s+/i.test(authHeader)) {
    const bearer = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (isValidAuthToken(bearer, DEFAULT_PASSCODE)) {
      return true;
    }
  }
  return false;
}

let firebaseAuthPromise = null;
async function getFirebaseAdminAuth() {
  if (!firebaseAuthPromise) {
    firebaseAuthPromise = (async () => {
      const [{ initializeApp, getApps }, { getAuth }] = await Promise.all([
        import("firebase-admin/app"),
        import("firebase-admin/auth"),
      ]);
      const cfgPath = path.join(__dirname, "firebase-applet-config.json");
      let projectId = process.env.GOOGLE_CLOUD_PROJECT || undefined;
      if (!projectId && fs.existsSync(cfgPath)) {
        try {
          projectId = JSON.parse(fs.readFileSync(cfgPath, "utf8"))?.projectId;
        } catch {}
      }
      const app = getApps().length ? getApps()[0] : initializeApp(projectId ? { projectId } : undefined);
      return getAuth(app);
    })();
  }
  return firebaseAuthPromise;
}

async function verifyFirebaseUser(req) {
  const authHeader = String(req.headers.authorization || "").trim();
  if (!/^Bearer\s+/i.test(authHeader)) return null;
  const bearer = authHeader.replace(/^Bearer\s+/i, "").trim();
  if (!bearer) return null;

  // Test-only auth mode: strictly gated to local JSON backend tests
  if (
    process.env.STORE_BACKEND === "json" &&
    process.env.V2_TEST_AUTH === "1" &&
    bearer.startsWith("test-uid:")
  ) {
    const parts = bearer.split(":");
    const uid = String(parts[1] || "").trim().slice(0, 64);
    if (!uid) return null;
    return {
      uid,
      email: String(parts[2] || `${uid}@test.local`),
      name: String(parts[3] || uid),
      provider: String(parts[4] || "apple"),
      isTestToken: true,
    };
  }

  try {
    const auth = await getFirebaseAdminAuth();
    const decoded = await auth.verifyIdToken(bearer);
    const providerRaw = decoded.firebase?.sign_in_provider || "";
    const provider = providerRaw.includes("google") ? "google" : providerRaw.includes("apple") ? "apple" : providerRaw || "firebase";
    return {
      uid: decoded.uid,
      email: decoded.email || null,
      name: decoded.name || null,
      provider,
      isTestToken: false,
    };
  } catch {
    return null;
  }
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const APPS_SCRIPT_FILE = path.join(__dirname, "google-sheets", "apps-script.gs");
const DATA_FILE = process.env.DATA_FILE
  ? path.resolve(process.env.DATA_FILE)
  : path.join(__dirname, "data", "store.json");

const PORT = Number(process.env.PORT || 3075);
const HOST =
  process.env.HOST ||
  (process.env.K_SERVICE || process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1");
const MAX_BODY_BYTES = 512 * 1024;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

const store = new ChallengeStore(DATA_FILE);
const v2Store = new V2Store(DATA_FILE);

function sendJson(res, status, data) {
  const payload = JSON.stringify(data);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(payload),
  });
  res.end(payload);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        const err = new Error("Payload too large");
        err.status = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        const err = new Error("Invalid JSON body");
        err.status = 400;
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

function serveStatic(req, res, pathname) {
  const rel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const resolved = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!resolved.startsWith(PUBLIC_DIR + path.sep) && resolved !== path.join(PUBLIC_DIR, "index.html")) {
    sendJson(res, 403, { error: "Forbidden" });
    return;
  }
  if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
    sendJson(res, 404, { error: "Not found" });
    return;
  }
  const ext = path.extname(resolved).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";
  const body = fs.readFileSync(resolved);
  const cacheControl = pathname.startsWith("/icons/workouts/") && ext === ".png"
    ? "public, max-age=604800"
    : "no-store";
  res.writeHead(200, {
    "Content-Type": contentType,
    "Cache-Control": cacheControl,
    "Content-Length": body.length,
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  applyCorsHeaders(req, res);
  const method = req.method || "GET";
  if (method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  try {
    if (pathname === "/healthz" && method === "GET") {
      sendJson(res, 200, { ok: true });
      return;
    }

    // Universal Links (Apple App Site Association)
    if (pathname === "/.well-known/apple-app-site-association" && method === "GET") {
      sendJson(res, 200, {
        applinks: {
          apps: [],
          details: [
            {
              appID: `${APPLE_TEAM_ID}.${IOS_BUNDLE_ID}`,
              paths: ["/join/*", "/plan/*"],
            },
          ],
        },
      });
      return;
    }

    // Universal Link / Web invite & shared Training Plan route fallback
    if (
      (/^\/join\/[A-Za-z0-9]{4,10}\/?$/.test(pathname) ||
        /^\/plan\/[A-Za-z0-9]{4,16}\/?$/.test(pathname)) &&
      method === "GET"
    ) {
      serveStatic(req, res, "/");
      return;
    }

    // Public read-only shared Training Plan lookup (works across Web V1 & iOS V2)
    if (/^\/api\/shared-plans\/[A-Za-z0-9]{4,16}$/.test(pathname) && method === "GET") {
      const shareId = decodeURIComponent(pathname.split("/")[3] || "");
      const plan = await v2Store.getSharedPlan(shareId);
      if (!plan) {
        sendJson(res, 404, { error: "Shared training plan not found" });
        return;
      }
      sendJson(res, 200, { plan });
      return;
    }

    if (pathname === "/api/auth/status" && method === "GET") {
      sendJson(res, 200, {
        required: Boolean(DEFAULT_PASSCODE),
        authenticated: !DEFAULT_PASSCODE || isRequestAuthenticated(req),
      });
      return;
    }

    if (pathname === "/api/auth/verify" && method === "POST") {
      const body = await readJsonBody(req);
      if (!verifyPasscode(body?.passcode, DEFAULT_PASSCODE)) {
        sendJson(res, 401, { ok: false, error: "Incorrect passcode" });
        return;
      }
      const token = makeAuthToken(DEFAULT_PASSCODE);
      const secureFlag = process.env.K_SERVICE || process.env.NODE_ENV === "production" ? "; Secure" : "";
      const payload = JSON.stringify({ ok: true, token });
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
        "Set-Cookie": `${AUTH_COOKIE}=${encodeURIComponent(token)}; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax${secureFlag}`,
        "Content-Length": Buffer.byteLength(payload),
      });
      res.end(payload);
      return;
    }

    /* ---------------- V2 Multi-Tenant Firebase-Authenticated API ---------------- */
    const isV2DeleteFeed =
      method === "DELETE" &&
      /^\/api\/feed\/[^/]+$/.test(pathname) &&
      !isRequestAuthenticated(req);
    const isV2Route =
      pathname === "/api/me" ||
      pathname.startsWith("/api/me/") ||
      pathname === "/api/crews" ||
      pathname.startsWith("/api/crews/") ||
      pathname.startsWith("/api/invites/") ||
      pathname === "/api/feed" ||
      /^\/api\/feed\/[^/]+\/kudos$/.test(pathname) ||
      pathname === "/api/v2/workouts/complete" ||
      pathname === "/api/v2/plans" ||
      pathname.startsWith("/api/v2/plans/") ||
      pathname === "/api/v2/export" ||
      pathname === "/api/v2/export.csv" ||
      pathname.startsWith("/api/users/") ||
      isV2DeleteFeed;

    if (isV2Route) {
      const fbUser = await verifyFirebaseUser(req);
      if (!fbUser) {
        sendJson(res, 401, { error: "Firebase authentication required" });
        return;
      }
      const uid = fbUser.uid;

      if (pathname === "/api/me" && method === "GET") {
        await store.ready();
        sendJson(res, 200, await v2Store.getMe(uid, store.getState()));
        return;
      }
      if (pathname === "/api/me/bootstrap" && method === "POST") {
        const body = await readJsonBody(req);
        sendJson(res, 200, await v2Store.bootstrapUser(uid, body, fbUser));
        return;
      }
      if (pathname === "/api/me" && method === "PATCH") {
        const body = await readJsonBody(req);
        const result = await v2Store.updateUser(uid, body);
        const legacyMemberId = await v2Store.resolveLegacyMemberId(uid);
        if (legacyMemberId && result?.user) {
          const u = result.user;
          await store.mutate(() =>
            store.syncMirroredMemberProfile(legacyMemberId, {
              name: u.displayName,
              accent: u.accent,
              avatarDataUrl: u.avatarDataUrl,
              currentBook: u.currentBook,
              habitOrder: u.habitOrder,
              fourthWorkoutSlot: u.fourthWorkoutSlot,
            })
          );
        }
        sendJson(res, 200, result);
        return;
      }
      if (pathname === "/api/me" && method === "DELETE") {
        const result = await v2Store.deleteAccount(uid);
        if (!fbUser.isTestToken) {
          try {
            const auth = await getFirebaseAdminAuth();
            await auth.revokeRefreshTokens(uid).catch(() => {});
            await auth.deleteUser(uid);
          } catch (delErr) {
            console.warn("Firebase Auth deleteUser warning:", delErr?.message || delErr);
          }
        }
        sendJson(res, 200, result);
        return;
      }
      if (pathname === "/api/me/claim-legacy" && method === "POST") {
        await store.ready();
        const body = await readJsonBody(req);
        sendJson(res, 200, await v2Store.claimLegacyProfile(uid, String(body?.memberId || ""), store.getState()));
        return;
      }
      if (pathname === "/api/crews" && method === "POST") {
        const body = await readJsonBody(req);
        sendJson(res, 201, await v2Store.createCrew(uid, body));
        return;
      }
      if (pathname.startsWith("/api/invites/")) {
        const parts = pathname.split("/").filter(Boolean);
        const code = decodeURIComponent(parts[2] || "");
        if (parts.length === 3 && method === "GET") {
          sendJson(res, 200, await v2Store.getInvitePreview(code));
          return;
        }
        if (parts.length === 4 && parts[3] === "join" && method === "POST") {
          sendJson(res, 200, await v2Store.joinCrewByInvite(uid, code));
          return;
        }
      }
      if (pathname.startsWith("/api/crews/")) {
        const parts = pathname.split("/").filter(Boolean);
        const crewId = decodeURIComponent(parts[2] || "");
        if (parts.length === 3 && method === "PATCH") {
          const body = await readJsonBody(req);
          sendJson(res, 200, await v2Store.updateCrew(uid, crewId, body));
          return;
        }
        if (parts.length === 4 && parts[3] === "state" && method === "GET") {
          if (crewId === LEGACY_CREW_ID) {
            await store.ready();
            await v2Store.reconcileLegacyFromV1(store.getState());
          }
          const dayParam = url.searchParams.get("day");
          sendJson(res, 200, await v2Store.getCrewState(uid, crewId, dayParam));
          return;
        }
        if (parts.length === 5 && parts[3] === "entries" && method === "PUT") {
          const day = Number(parts[4]);
          const body = await readJsonBody(req);
          const result = await v2Store.upsertCrewEntry(uid, crewId, day, body);
          if (crewId === LEGACY_CREW_ID) {
            const legacyMemberId = await v2Store.resolveLegacyMemberId(uid);
            if (legacyMemberId) {
              await store.mutate(() => {
                store.syncMirroredEntry(legacyMemberId, result.entry.day, result.entry);
                if (result.milestonePost) {
                  const mapped = v2PostToV1Post(result.milestonePost, legacyMemberId, []);
                  if (mapped) store.syncMirroredFeedPost(mapped);
                }
              });
            }
          }
          sendJson(res, 200, result);
          return;
        }
        if (parts.length === 4 && parts[3] === "cheers" && method === "POST") {
          const body = await readJsonBody(req);
          const result = await v2Store.addCrewCheer(uid, crewId, body);
          if (crewId === LEGACY_CREW_ID && result?.cheer) {
            const [fromMemberId, toMemberId] = await Promise.all([
              v2Store.resolveLegacyMemberId(result.cheer.fromUid),
              v2Store.resolveLegacyMemberId(result.cheer.toUid),
            ]);
            if (fromMemberId && toMemberId) {
              await store.mutate(() =>
                store.syncMirroredCheer({
                  id: result.cheer.id,
                  fromMemberId,
                  toMemberId,
                  day: result.cheer.day,
                  message: result.cheer.message,
                  createdAt: result.cheer.createdAt,
                })
              );
            }
          }
          sendJson(res, 201, result);
          return;
        }
        if (parts.length === 4 && parts[3] === "leave" && method === "POST") {
          sendJson(res, 200, await v2Store.leaveCrew(uid, crewId));
          return;
        }
        if (parts.length === 5 && parts[3] === "members" && method === "DELETE") {
          const targetUid = decodeURIComponent(parts[4]);
          sendJson(res, 200, await v2Store.removeCrewMember(uid, crewId, targetUid));
          return;
        }
      }
      if (pathname === "/api/feed" && method === "GET") {
        const scope = url.searchParams.get("scope") === "following" ? "following" : "crew";
        const crewId = url.searchParams.get("crewId") || null;
        if (scope === "crew" && crewId === LEGACY_CREW_ID) {
          await store.ready();
          await v2Store.reconcileLegacyFromV1(store.getState());
        }
        sendJson(res, 200, await v2Store.getFeed(uid, { scope, crewId }));
        return;
      }
      if (/^\/api\/feed\/[^/]+\/kudos$/.test(pathname) && method === "POST") {
        const postId = decodeURIComponent(pathname.split("/")[3]);
        const result = await v2Store.toggleFeedKudos(uid, postId);
        if (result?.crewId === LEGACY_CREW_ID) {
          const legacyMemberId = await v2Store.resolveLegacyMemberId(uid);
          if (legacyMemberId) {
            await store.mutate(() => store.syncMirroredFeedLike(postId, legacyMemberId, result.cheered));
          }
        }
        sendJson(res, 200, result);
        return;
      }
      if (isV2DeleteFeed) {
        const postId = decodeURIComponent(pathname.split("/")[3]);
        const result = await v2Store.deleteFeedPost(uid, postId);
        if (result?.crewId === LEGACY_CREW_ID) {
          await store.mutate(() => store.deleteMirroredFeedPost(postId));
        }
        sendJson(res, 200, result);
        return;
      }
      if (pathname === "/api/v2/workouts/complete" && method === "POST") {
        const body = await readJsonBody(req);
        const result = await v2Store.completeWorkout(uid, body);
        if (result?.crewId === LEGACY_CREW_ID) {
          const legacyMemberId = await v2Store.resolveLegacyMemberId(uid);
          if (legacyMemberId) {
            await store.mutate(() => {
              if (result.entry) {
                store.syncMirroredEntry(legacyMemberId, result.entry.day, result.entry);
              }
              if (result.post) {
                const mapped = v2PostToV1Post(result.post, legacyMemberId, []);
                if (mapped) store.syncMirroredFeedPost(mapped);
              }
            });
          }
        }
        sendJson(res, 201, result);
        return;
      }
      if (pathname === "/api/v2/plans" && method === "GET") {
        const crewId = url.searchParams.get("crewId") || null;
        if (crewId === LEGACY_CREW_ID) {
          await store.ready();
          await v2Store.reconcileLegacyFromV1(store.getState());
        }
        sendJson(res, 200, await v2Store.listPlans(uid, crewId));
        return;
      }
      if (pathname === "/api/v2/plans" && method === "POST") {
        const body = await readJsonBody(req);
        const result = await v2Store.createPlan(uid, body);
        if (result?.plan?.crewId === LEGACY_CREW_ID) {
          const legacyAuthorId = await v2Store.resolveLegacyMemberId(uid);
          if (legacyAuthorId) {
            await store.mutate(() => store.syncMirroredTrainingPlan({ ...result.plan, authorId: legacyAuthorId }));
          }
        }
        sendJson(res, 201, result);
        return;
      }
      if (pathname.startsWith("/api/v2/plans/")) {
        const parts = pathname.split("/").filter(Boolean); // ["api","v2","plans", ...]
        if (parts.length === 5 && parts[3] === "import" && method === "POST") {
          const shareId = decodeURIComponent(parts[4] || "");
          const body = await readJsonBody(req).catch(() => ({}));
          const result = await v2Store.importSharedPlan(uid, shareId, body?.crewId || null);
          if (result?.plan?.crewId === LEGACY_CREW_ID) {
            const legacyAuthorId = await v2Store.resolveLegacyMemberId(uid);
            if (legacyAuthorId) {
              await store.mutate(() => store.syncMirroredTrainingPlan({ ...result.plan, authorId: legacyAuthorId }));
            }
          }
          sendJson(res, 201, result);
          return;
        }
        if (parts.length === 4 && method === "PATCH") {
          const planId = decodeURIComponent(parts[3] || "");
          const body = await readJsonBody(req);
          const result = await v2Store.updatePlan(uid, planId, body);
          if (result?.plan?.crewId === LEGACY_CREW_ID) {
            const legacyAuthorId = await v2Store.resolveLegacyMemberId(uid);
            if (legacyAuthorId) {
              await store.mutate(() => store.syncMirroredTrainingPlan({ ...result.plan, authorId: legacyAuthorId }));
            }
          }
          sendJson(res, 200, result);
          return;
        }
        if (parts.length === 4 && method === "DELETE") {
          const planId = decodeURIComponent(parts[3] || "");
          const result = await v2Store.deletePlan(uid, planId);
          if (result?.crewId === LEGACY_CREW_ID) {
            await store.mutate(() => store.deleteMirroredTrainingPlan(planId));
          }
          sendJson(res, 200, result);
          return;
        }
      }
      if (pathname === "/api/v2/export" && method === "GET") {
        const payload = JSON.stringify(await v2Store.exportUserData(uid), null, 2);
        res.writeHead(200, {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": 'attachment; filename="75-soft-my-data.json"',
          "Cache-Control": "no-store",
          "Content-Length": Buffer.byteLength(payload),
        });
        res.end(payload);
        return;
      }
      if (pathname === "/api/v2/export.csv" && method === "GET") {
        const csv = await v2Store.exportUserCsv(uid);
        res.writeHead(200, {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="75-soft-my-data.csv"',
          "Cache-Control": "no-store",
          "Content-Length": Buffer.byteLength(csv),
        });
        res.end(csv);
        return;
      }
      if (pathname.startsWith("/api/users/")) {
        const parts = pathname.split("/").filter(Boolean);
        const targetUid = decodeURIComponent(parts[2] || "");
        if (parts.length === 4 && parts[3] === "profile" && method === "GET") {
          sendJson(res, 200, await v2Store.getUserProfile(uid, targetUid));
          return;
        }
        if (parts.length === 4 && parts[3] === "follow" && method === "POST") {
          sendJson(res, 200, await v2Store.followUser(uid, targetUid));
          return;
        }
        if (parts.length === 4 && parts[3] === "follow" && method === "DELETE") {
          sendJson(res, 200, await v2Store.unfollowUser(uid, targetUid));
          return;
        }
      }

      sendJson(res, 404, { error: "V2 API route not found" });
      return;
    }

    /* ---------------- V1 Shared-Passcode API (Web App — UNTOUCHED) ---------------- */
    if (pathname.startsWith("/api/") && DEFAULT_PASSCODE && !isRequestAuthenticated(req)) {
      await store.ready();
      // Allow automated Cloud Scheduler calls to POST /api/sheets/sync if they pass the matching secret header
      const configuredSecret = String(store.getState().sheetsSync?.secret || "");
      const headerSecret = String(req.headers["x-sync-secret"] || "");
      const isAuthorizedSync =
        pathname === "/api/sheets/sync" &&
        method === "POST" &&
        configuredSecret &&
        headerSecret === configuredSecret;
      if (!isAuthorizedSync) {
        sendJson(res, 401, { error: "Passcode required" });
        return;
      }
    }

    if (pathname === "/api/state" && method === "GET") {
      await reconcileV1FromNewerLegacy();
      await store.ready();
      const dayParam = url.searchParams.get("day");
      sendJson(res, 200, store.getStateWithStats(dayParam ? Number(dayParam) : undefined));
      return;
    }

    if (pathname.startsWith("/api/entries/") && method === "PUT") {
      const parts = pathname.split("/").filter(Boolean);
      if (parts.length !== 4) {
        sendJson(res, 400, { error: "Expected /api/entries/:memberId/:day" });
        return;
      }
      const memberId = decodeURIComponent(parts[2]);
      const day = Number(parts[3]);
      const body = await readJsonBody(req);
      const result = await store.mutate(() => store.upsertEntry(memberId, day, body));
      if (result?.entry) {
        await v2Store.mirrorFromV1Entry(memberId, day, result.entry);
      }
      sendJson(res, 200, result);
      return;
    }

    if (pathname === "/api/members" && method === "POST") {
      const body = await readJsonBody(req);
      const result = await store.mutate(() => store.addMember(body));
      if (result?.member) {
        await v2Store.mirrorFromV1MemberAdded(result.member);
      }
      sendJson(res, 201, result);
      return;
    }

    if (pathname.startsWith("/api/members/") && (method === "PATCH" || method === "DELETE")) {
      const parts = pathname.split("/").filter(Boolean);
      if (parts.length !== 3) {
        sendJson(res, 400, { error: "Expected /api/members/:memberId" });
        return;
      }
      const memberId = decodeURIComponent(parts[2]);
      if (method === "PATCH") {
        const body = await readJsonBody(req);
        const result = await store.mutate(() => store.updateMember(memberId, body));
        if (result?.member) {
          await v2Store.mirrorFromV1MemberUpdated(result.member);
        }
        sendJson(res, 200, result);
      } else {
        sendJson(res, 200, await store.mutate(() => store.deleteMember(memberId)));
      }
      return;
    }

    if (pathname === "/api/cheers" && method === "POST") {
      const body = await readJsonBody(req);
      const result = await store.mutate(() => store.addCheer(body));
      if (result?.cheer) {
        await v2Store.mirrorFromV1Cheer(result.cheer);
      }
      sendJson(res, 201, result);
      return;
    }

    if (pathname === "/api/workouts/complete" && method === "POST") {
      const body = await readJsonBody(req);
      const result = await store.mutate(() => store.completeWorkout(body));
      if (result?.entry && body?.memberId) {
        await v2Store.mirrorFromV1Entry(String(body.memberId), result.post?.day || body.day || 1, result.entry);
      }
      if (result?.post) {
        await v2Store.mirrorFromV1FeedPost(result.post);
      }
      sendJson(res, 201, result);
      return;
    }

    if (pathname.startsWith("/api/feed/")) {
      const parts = pathname.split("/").filter(Boolean);
      if (parts.length === 4 && parts[3] === "like" && method === "POST") {
        const postId = decodeURIComponent(parts[2]);
        const body = await readJsonBody(req);
        const result = await store.mutate(() => store.toggleFeedLike(postId, body?.memberId));
        if (result?.post && body?.memberId) {
          const liked = (result.post.likeMemberIds || []).includes(body.memberId);
          await v2Store.mirrorFromV1FeedLike(postId, String(body.memberId), liked);
        }
        sendJson(res, 200, result);
        return;
      }
      if (parts.length === 4 && parts[3] === "comments" && method === "POST") {
        const postId = decodeURIComponent(parts[2]);
        const body = await readJsonBody(req);
        sendJson(res, 201, await store.mutate(() => store.addFeedComment(postId, body)));
        return;
      }
      if (parts.length === 3 && method === "DELETE") {
        const postId = decodeURIComponent(parts[2]);
        const result = await store.mutate(() => store.deleteFeedPost(postId));
        await v2Store.mirrorFromV1DeleteFeedPost(postId);
        sendJson(res, 200, result);
        return;
      }
      sendJson(res, 400, { error: "Invalid feed route" });
      return;
    }

    if (pathname === "/api/plans" && method === "POST") {
      const body = await readJsonBody(req);
      const result = await store.mutate(() => store.createTrainingPlan(body?.authorId || body?.memberId, body));
      await v2Store.publishSharedPlan(result.plan);
      await v2Store.mirrorFromV1PlanUpsert(result.plan);
      sendJson(res, 201, result);
      return;
    }

    if (pathname.startsWith("/api/plans/")) {
      const parts = pathname.split("/").filter(Boolean); // ["api","plans",...]
      if (parts.length === 4 && parts[2] === "import" && method === "POST") {
        const shareId = decodeURIComponent(parts[3] || "");
        const body = await readJsonBody(req).catch(() => ({}));
        const src = await v2Store.getSharedPlan(shareId);
        if (!src) {
          sendJson(res, 404, { error: "Shared Training Plan not found" });
          return;
        }
        const result = await store.mutate(() =>
          store.createTrainingPlan(body?.authorId || body?.memberId, {
            title: src.title,
            subtitle: src.subtitle,
            sharedWithCrew: false,
            sessions: src.sessions,
          })
        );
        await v2Store.publishSharedPlan(result.plan);
        await v2Store.mirrorFromV1PlanUpsert(result.plan);
        sendJson(res, 201, result);
        return;
      }
      if (parts.length === 3 && method === "PATCH") {
        const planId = decodeURIComponent(parts[2] || "");
        const body = await readJsonBody(req);
        const result = await store.mutate(() => store.updateTrainingPlan(planId, body));
        await v2Store.publishSharedPlan(result.plan);
        await v2Store.mirrorFromV1PlanUpsert(result.plan);
        sendJson(res, 200, result);
        return;
      }
      if (parts.length === 3 && method === "DELETE") {
        const planId = decodeURIComponent(parts[2] || "");
        const result = await store.mutate(() => store.deleteTrainingPlan(planId));
        if (result?.deletedPlan?.shareId) {
          await v2Store.unpublishSharedPlan(result.deletedPlan.shareId);
        }
        await v2Store.mirrorFromV1PlanDelete(planId);
        sendJson(res, 200, { state: result.state });
        return;
      }
      sendJson(res, 400, { error: "Invalid plans route" });
      return;
    }

    if (pathname === "/api/challenge" && method === "PATCH") {
      const body = await readJsonBody(req);
      sendJson(res, 200, await store.mutate(() => store.updateChallenge(body)));
      return;
    }

    if (pathname === "/api/sheets/config" && method === "PATCH") {
      const body = await readJsonBody(req);
      sendJson(res, 200, await store.mutate(() => store.updateSheetsConfig(body)));
      return;
    }

    if (pathname === "/api/sheets/script" && method === "GET") {
      const script = fs.existsSync(APPS_SCRIPT_FILE)
        ? fs.readFileSync(APPS_SCRIPT_FILE, "utf8")
        : "";
      sendJson(res, 200, { script });
      return;
    }

    if (pathname === "/api/sheets/sync" && method === "POST") {
      await store.ready();
      const body = await readJsonBody(req);
      const state = store.getState();
      const targetDay =
        body?.day !== undefined
          ? Number(body.day)
          : state.challenge.activeDay || computeCalendarDay(state.challenge.startDate).day;
      try {
        const result = await pushDayToGoogleSheet(state, targetDay);
        const updated = await store.mutate(() =>
          store.recordSheetsSyncResult({
            day: result.day,
            status: "ok",
            syncedAt: result.syncedAt,
          })
        );
        sendJson(res, 200, { ...result, state: updated.state });
      } catch (syncErr) {
        const updated = await store.mutate(() =>
          store.recordSheetsSyncResult({
            day: targetDay,
            status: "error",
            error: syncErr.message,
          })
        );
        sendJson(res, Number(syncErr.status) || 502, {
          error: syncErr.message,
          state: updated.state,
        });
      }
      return;
    }

    if (pathname === "/api/export.csv" && method === "GET") {
      await store.ready();
      const csv = buildCsvExport(store.getState());
      res.writeHead(200, {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="75-soft-log.csv"',
        "Cache-Control": "no-store",
        "Content-Length": Buffer.byteLength(csv),
      });
      res.end(csv);
      return;
    }

    if (pathname === "/api/reset" && method === "POST") {
      sendJson(res, 200, await store.mutate(() => store.reset()));
      return;
    }

    if (pathname === "/api/export" && method === "GET") {
      await store.ready();
      const payload = JSON.stringify(store.getState(), null, 2);
      res.writeHead(200, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="75-soft-backup.json"',
        "Cache-Control": "no-store",
        "Content-Length": Buffer.byteLength(payload),
      });
      res.end(payload);
      return;
    }

    if (pathname === "/api/import" && method === "POST") {
      const body = await readJsonBody(req);
      sendJson(res, 200, await store.mutate(() => store.importState(body)));
      return;
    }

    if (pathname.startsWith("/api/")) {
      sendJson(res, 404, { error: "API route not found" });
      return;
    }

    serveStatic(req, res, pathname);
  } catch (err) {
    const status = Number(err?.status) || 500;
    sendJson(res, status, { error: err?.message || "Internal server error" });
  }
});

// Lightweight end-of-day scheduler aligned to challenge.timeZone (default America/Chicago, 23:59 CST).
// (On serverless Cloud Run, call POST /api/sheets/sync via Cloud Scheduler with x-sync-secret.)
let eodRunning = false;
function startEodScheduler() {
  setInterval(async () => {
    if (eodRunning) return;
    eodRunning = true;
    try {
      await store.ready();
      const state = store.getState();
      const cfg = state.sheetsSync;
      if (!cfg?.autoSyncEnabled || !cfg?.webhookUrl) return;
      const tz = state.challenge.timeZone || DEFAULT_TIME_ZONE;
      const nowParts = getDatePartsInTimeZone(new Date(), tz);
      const cal = computeCalendarDay(state.challenge.startDate, new Date(), tz);
      if (cal.isBeforeStart || cal.isAfterEnd) return;
      if (cfg.lastSyncedDay === cal.day && cfg.lastSyncStatus === "ok") return;

      const [targetH, targetM] = String(cfg.endOfDayTime || "23:59").split(":").map(Number);
      const nowMinutes = nowParts.hour * 60 + nowParts.minute;
      const targetMinutes =
        (Number.isFinite(targetH) ? targetH : 23) * 60 + (Number.isFinite(targetM) ? targetM : 59);
      if (nowMinutes < targetMinutes) return;

      try {
        const result = await pushDayToGoogleSheet(state, cal.day);
        await store.mutate(() =>
          store.recordSheetsSyncResult({ day: result.day, status: "ok", syncedAt: result.syncedAt })
        );
        console.log(`EOD Google Sheets sync complete for Day ${result.day} (${result.rowsSent} rows)`);
      } catch (err) {
        await store.mutate(() =>
          store.recordSheetsSyncResult({ day: cal.day, status: "error", error: err.message })
        );
        console.error(`EOD Google Sheets sync failed for Day ${cal.day}:`, err.message);
      }
    } catch (err) {
      console.error("EOD scheduler error:", err.message);
    } finally {
      eodRunning = false;
    }
  }, 60 * 1000).unref();
}

async function start() {
  await store.init();
  server.listen(PORT, HOST, () => {
    console.log(`75 Soft server listening at http://${HOST}:${PORT}`);
    console.log(`Memory store: ${store.describeBackend()}`);
  });
  startEodScheduler();
}

start().catch((err) => {
  console.error("Failed to start 75 Soft server:", err);
  process.exit(1);
});

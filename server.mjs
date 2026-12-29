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

const AUTH_COOKIE = "75soft_pass";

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
  res.writeHead(200, {
    "Content-Type": contentType,
    "Cache-Control": "no-store",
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
      sendJson(res, 200, result);
      return;
    }

    if (pathname === "/api/members" && method === "POST") {
      const body = await readJsonBody(req);
      const result = await store.mutate(() => store.addMember(body));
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
        sendJson(res, 200, await store.mutate(() => store.updateMember(memberId, body)));
      } else {
        sendJson(res, 200, await store.mutate(() => store.deleteMember(memberId)));
      }
      return;
    }

    if (pathname === "/api/cheers" && method === "POST") {
      const body = await readJsonBody(req);
      sendJson(res, 201, await store.mutate(() => store.addCheer(body)));
      return;
    }

    if (pathname === "/api/workouts/complete" && method === "POST") {
      const body = await readJsonBody(req);
      sendJson(res, 201, await store.mutate(() => store.completeWorkout(body)));
      return;
    }

    if (pathname.startsWith("/api/feed/")) {
      const parts = pathname.split("/").filter(Boolean);
      if (parts.length === 4 && parts[3] === "like" && method === "POST") {
        const postId = decodeURIComponent(parts[2]);
        const body = await readJsonBody(req);
        sendJson(res, 200, await store.mutate(() => store.toggleFeedLike(postId, body?.memberId)));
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
        sendJson(res, 200, await store.mutate(() => store.deleteFeedPost(postId)));
        return;
      }
      sendJson(res, 400, { error: "Invalid feed route" });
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

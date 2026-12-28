import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ChallengeStore } from "./lib/store.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_FILE = process.env.DATA_FILE
  ? path.resolve(process.env.DATA_FILE)
  : path.join(__dirname, "data", "store.json");

const PORT = Number(process.env.PORT || 3075);
const HOST =
  process.env.HOST ||
  (process.env.K_SERVICE || process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1");
const MAX_BODY_BYTES = 256 * 1024;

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
  const method = req.method || "GET";
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const pathname = url.pathname;

  try {
    if (pathname === "/healthz" && method === "GET") {
      sendJson(res, 200, { ok: true });
      return;
    }

    if (pathname === "/api/state" && method === "GET") {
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
      const result = store.upsertEntry(memberId, day, body);
      sendJson(res, 200, result);
      return;
    }

    if (pathname === "/api/members" && method === "POST") {
      const body = await readJsonBody(req);
      const result = store.addMember(body);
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
        sendJson(res, 200, store.updateMember(memberId, body));
      } else {
        sendJson(res, 200, store.deleteMember(memberId));
      }
      return;
    }

    if (pathname === "/api/cheers" && method === "POST") {
      const body = await readJsonBody(req);
      sendJson(res, 201, store.addCheer(body));
      return;
    }

    if (pathname === "/api/challenge" && method === "PATCH") {
      const body = await readJsonBody(req);
      sendJson(res, 200, store.updateChallenge(body));
      return;
    }

    if (pathname === "/api/reset" && method === "POST") {
      const body = await readJsonBody(req);
      const mode = body?.mode === "demo" ? "demo" : "fresh";
      sendJson(res, 200, store.reset(mode));
      return;
    }

    if (pathname === "/api/export" && method === "GET") {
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
      sendJson(res, 200, store.importState(body));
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

server.listen(PORT, HOST, () => {
  console.log(`75 Soft server listening at http://${HOST}:${PORT}`);
  console.log(`Memory store: ${DATA_FILE}`);
});

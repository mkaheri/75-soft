# 75 Soft — Remote Agent & Cloud Run Handoff

## What Is Already Complete
- **Mobile-first iOS 26 Liquid Glass PWA** in `public/`:
  - `manifest.webmanifest`, `sw.js`, and `icon.svg` for iOS/Android Home Screen installation (`Add to Home Screen`).
  - 4pt/8pt spacing tokens, concentric radii, 3-tier optical borders, uniform 24×24 SVG icon strokes, and 44px Apple HIG touch targets.
  - Always-present floating bottom tab bar (`Today`, `75 Days`, `Crew`), top Dynamic-Island-style toast, and bottom-sheet modals.
  - First-go identity sheet allowing friends to tap their profile and rename it immediately, plus read-only peek when viewing a friend's day.
- **Zero-dependency Node.js backend & Cloud Run packaging**:
  - `server.mjs` binds to `0.0.0.0` automatically on Cloud Run (`K_SERVICE` / `NODE_ENV=production`) and exposes `GET /healthz`.
  - `Dockerfile`, `.dockerignore`, and `.gitignore` configured (local `data/` excluded from git and container image).
  - `lib/store.mjs` isolates all 75-day challenge rules, streaks, weekly 2-cheat-meal rollover, crew CRUD, cheers, export/import, and fresh Day 1 reset.
  - `tests/store.test.mjs` covers all core store rules (`npm test`).

## Copy-Paste Prompt for Your Remote Agent
Open a **Remote Agent** at <https://antigravity.google> and paste:

```text
Deploy this 75 Soft mobile-first Liquid Glass PWA to Google Cloud Run on the Starter Tier with Cloud Firestore persistence.

Requirements:
1. Keep the entire mobile-first Liquid Glass PWA UI in public/ (index.html, styles.css, app.js, manifest.webmanifest, sw.js, icon.svg) and the REST API contract in server.mjs intact, including GET /healthz.
2. Replace the local JSON file persistence backend in lib/store.mjs with Cloud Firestore (using Application Default Credentials / Google Cloud Starter Tier), preserving all ChallengeStore semantics:
   - 75-day tracking, 5 daily rules (45-min workout, zero alcohol, 10 pages, 3 L water, mindful eating).
   - Weekly 2-cheat-meal rollover (Weeks 1–11), pausing Mindful Eating completion when over the limit for that week.
   - Crew CRUD (add, rename, accent color, delete with last-member guard), cheers, export/import JSON, and fresh Day 1 reset (keeping customized crew names).
3. Keep graceful local JSON fallback only when running without Firestore credentials in local dev/tests so `npm test` continues to pass.
4. Build and deploy using the Dockerfile to Google Cloud Run and return the live HTTPS `.cloud.run` URL.
```

## 3-Step Launch Checklist
1. **Push this repo to GitHub** (private or public) so the Remote Agent can open it.
2. **Start a Remote Agent** at <https://antigravity.google>, link your personal Google account when prompted to enable the free **Google Cloud Starter Tier** (no credit card required), and paste the prompt above.
3. **Share the `.cloud.run` URL** with your 5 friends — on iPhone/Android they can tap **Share → Add to Home Screen** to run it like a native app with shared 75-day memory.

# 75 Soft

A personal mobile-first web app and installable Progressive Web App (PWA) for doing the **75 Soft** fitness challenge with friends. Built with zero external npm dependencies using Node.js, vanilla HTML/CSS/JS, and persistent server-side storage.

## The Challenge Rules

Each participant tracks **5 daily habits** across 75 days:

1. **45-Min Exercise** — move continuously for 45 minutes (optional quick tags: Walk, Run, Lift, Pilates, Cycle, Yoga, Tennis)
2. **No Alcohol** — zero alcohol every day
3. **Read 10 Pages** — any book counts, with an interactive slider, quick steppers, and a shared **"Reading"** field to show what book you're on
4. **Drink 3 L Water** — interactive slider + `+0.5 L` / `-0.5 L` / `3 L` controls with a rising liquid fill inside the card
5. **Mindful Eating** — intentional eating with up to **2 cheat meals per week**

## Features

- **One-Time Crew Passcode** — 4-digit passcode gate (`GROUP_PASSCODE` env var, defaults to `1998`) stored in a 1-year `HttpOnly` cookie once unlocked
- **Mobile-first Liquid Glass UI** — single-column layout (`max-width: 440px`) designed for phones, with both **Light Glass** and **Dark Glass** themes in Settings
- **Daily Check-In (`Today`)** — Activity Ring (`0/5` → `5/5`), horizontal crew pulse strip, real interactive sliders synced with check toggles, workout tags (incl. Tennis), and an optional daily note
- **75-Day Memory (`75 Days`)** — overall progress bar, compact 4-stat strip (`Perfect`, `Streak`, `Water`, `Pages`), and stacked per-week cards (Weeks 1–11) with weekly cheat-meal pips
- **Crew Accountability (`Crew`)** — full-width friend cards with named habit chips, currently reading book badges, quick cheers, and a recent activity feed
- **First-Go Onboarding & Photos** — claim a profile or add yourself, upload a profile photo (auto-compressed & cropped), pick a ring color, add your current book, and rename inline
- **Customizable Schedule & Timezone** — defaults to **Dec 28, 2026 → Mar 12, 2027** in **Central Time (`America/Chicago`)**, configurable in Settings with live 75-day preview and calendar auto-sync
- **Google Sheets Sync** — connects to a Google Sheet via `google-sheets/apps-script.gs` for automatic end-of-day syncing at **11:59 PM CST**, manual sync, or 17-column CSV export
- **Installable Phone App (PWA)** — includes `manifest.webmanifest`, PNG icons (`apple-touch-icon.png`, `icon-192.png`, `icon-512.png`), and a service worker (`sw.js`) so friends can add it directly to their iOS or Android Home Screen
- **Backups & Reset** — export/import JSON or CSV backups, or reset all entries back to clean Day 1 while keeping your crew names and photos

## Design & Product Assumptions

- **75 Soft, not 75 Hard**: Built around the sustainable 75 Soft ruleset rather than 75 Hard's stricter constraints.
- **Small starter crew (6 people)**: Seeded clean on Day 1 (no demo entries) for you + 5 friends, with add/rename/remove support in Settings.
- **Passcode + trust-based profiles**: A single shared 4-digit crew passcode unlocks the device once; after that, picking your name ("This is me") is stored in `localStorage` while all 75-day check-in data is shared on the backend (`data/store.json`).
- **Challenge-week cheat budget**: Cheat meals are counted per **7-day challenge week** (`Week 1 = Days 1–7`, `Week 2 = Days 8–14`, …, `Week 11 = Days 71–75`) rather than calendar Sun–Sat. Toggling a cheat meal ON within the `2/week` budget automatically confirms Mindful Eating; logging a 3rd in the same week flags the week over budget and pauses that day's Mindful Eating check.
- **Graceful streaks**: If today isn't finished yet, your streak holds your consecutive completed days through yesterday instead of dropping to `0` each morning.
- **Ergonomics & clarity** (inspired by *The Design of Everyday Things* and *Don't Make Me Think*):
  - Strict 4pt/8pt spacing tokens, concentric corner radii, and a 3-tier optical border system
  - `44px+` touch targets across primary toggles, buttons, and day tiles, with a floating bottom tab bar
  - **Read-Only Peek Mode**: tapping a friend in the crew pulse strip locks controls by default (`Edit` to unlock) so you can't accidentally check off someone else's habits
  - Unchecked workout tag chips stay neutral so selected tags never send mixed signals
  - Native `SF Pro` typography with tabular numerals (`font-variant-numeric: tabular-nums`) and uniform `24×24`, `1.85px`-stroke outline icons

## Running Locally

Requires Node.js `>= 20` (no `npm install` needed).

```bash
npm start
```

Open `http://localhost:3075`. All changes persist atomically to `data/store.json` (git-ignored).

### Tests

```bash
npm test
```

Runs the unit test suites (`node --test tests/store.test.mjs tests/firestore.test.mjs`) covering local JSON fallback, Cloud Firestore persistence/hydration, startup guards, daily completion rules, weekly cheat-meal rollover, crew management, Google Sheets sync, and clean Day 1 resets.

### Deployment Notes

Production runs on **Google Cloud Run** (`seventy-five-soft`, `us-east1`) backed by **Cloud Firestore Enterprise** (`seventy-five-soft-db`), with local synchronous JSON fallback for offline dev and `npm test` (when Firestore env vars aren't set). A `Dockerfile` is also included for standard container builds; on Google Cloud Starter Tier, deploy directly via `gcloud alpha run deploy --source . --no-build --base-image=nodejs22 --run-upload --max=1 --no-cpu-boost`.

Required Cloud Run environment variables (keep unchanged across redeploys so existing user data stays attached):

- `NODE_ENV=production`
- `FIRESTORE_DATABASE_ID=seventy-five-soft-db`
- `GOOGLE_CLOUD_PROJECT=<your-gcp-project-id>`
- `GROUP_PASSCODE=<passcode>` *(optional — defaults to `1998`; changing it logs out existing phone cookies)*

Safe-redeploy checklist:

1. **Back up first:** Download a snapshot via **Settings → Export JSON** (`GET /api/export`) before major updates.
2. **Keep Firestore wired on `main`:** Always deploy builds that include the Firestore layer in `lib/store.mjs` (`ChallengeStore` also refuses to boot on Cloud Run with ephemeral JSON storage unless `ALLOW_EPHEMERAL_JSON_ON_CLOUD_RUN=1` is set).
3. **Preserve backward-compatible defaults:** Never change `FIRESTORE_DATABASE_ID` or remove/rename persisted fields without keeping defaults in `#normalizeState()`. `challenges/default` is only seeded when all four Firestore collections (`challenges`, `members`, `entries`, `cheers`) are completely empty.
4. **Never commit secrets:** Keep `firebase-applet-config.json` and exported backups out of git (ignored via `.gitignore`).

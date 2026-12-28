# 75 Soft

A personal mobile-first web app and installable Progressive Web App (PWA) for doing the **75 Soft** fitness challenge with friends. Built with zero external npm dependencies using Node.js, vanilla HTML/CSS/JS, and persistent server-side storage.

## The Challenge Rules

Each participant tracks **5 daily habits** across 75 days:

1. **45-Min Exercise** — move continuously for 45 minutes (optional quick tags: Walk, Run, Lift, Pilates, Cycle, Yoga, Tennis)
2. **No Alcohol** — zero alcohol every day
3. **Read 10 Pages** — any book counts, with a page stepper that auto-completes at 10+
4. **Drink 3 L Water** — `+0.5 L` / `-0.5 L` / `3 L` controls with a rising liquid fill inside the card
5. **Mindful Eating** — intentional eating with up to **2 cheat meals per week**

## Features

- **Mobile-first Liquid Glass UI** — single-column layout (`max-width: 440px`) designed for phones, with both **Light Glass** and **Dark Glass** themes in Settings
- **Daily Check-In (`Today`)** — Activity Ring (`0/5` → `5/5`), horizontal crew pulse strip, optimistic instant-tap tickers, day stepper, and an optional daily note
- **75-Day Memory (`75 Days`)** — stacked per-week cards (Weeks 1–11) with summary stats (perfect days, streak, total water, pages read) and weekly cheat-meal pips
- **Crew Accountability (`Crew`)** — full-width friend cards with named habit chips, quick cheers, and a recent activity feed
- **First-Go Onboarding & Photos** — claim a profile or add yourself, upload a profile photo (auto-compressed & cropped), pick a ring color, and rename inline in one bottom sheet
- **Customizable Schedule** — defaults to **Dec 28, 2026 → Mar 12, 2027**, configurable in Settings with live 75-day preview and calendar auto-sync
- **Google Sheets Sync** — connects to a Google Sheet via the included Apps Script (`google-sheets/apps-script.gs`) for end-of-day automatic syncing, manual sync, or CSV export
- **Installable Phone App (PWA)** — includes `manifest.webmanifest`, `icon.svg`, and a service worker (`sw.js`) so friends can add it directly to their iOS or Android Home Screen
- **Backups & Reset** — export/import JSON or CSV backups, restore the sample preview week, or reset to Day 1 while keeping your crew names and photos

## Design & Product Assumptions

- **75 Soft, not 75 Hard**: Built around the sustainable 75 Soft ruleset rather than 75 Hard's stricter constraints.
- **Small starter crew (6 people)**: Seeded for you + 5 friends, with add/rename/remove support in Settings.
- **Passwordless, trust-based identity**: Designed for a close friend group — picking your name once ("This is me") is stored in `localStorage` on your device while all 75-day check-in data is shared in the backend (`data/store.json`).
- **Challenge-week cheat budget**: Cheat meals are counted per **7-day challenge week** (`Week 1 = Days 1–7`, `Week 2 = Days 8–14`, …, `Week 11 = Days 71–75`) rather than calendar Sun–Sat. Toggling a cheat meal ON within the `2/week` budget automatically confirms Mindful Eating; logging a 3rd in the same week flags the week over budget and pauses that day's Mindful Eating check.
- **Graceful streaks**: If today isn't finished yet, your streak holds your consecutive completed days through yesterday instead of dropping to `0` each morning.
- **Sample preview state**: Starts with seeded Week 1–2 progress so you can explore streaks, rings, and the calendar right away. Use **Settings → Start fresh** to clear entries back to Day 1 while keeping custom member names.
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

Runs the unit test suite (`node --test tests/store.test.mjs`) covering persistence across restarts, daily completion rules, weekly cheat-meal rollover, crew management, and fresh resets.

### Deployment Notes

A `Dockerfile` is included for container hosts (such as Cloud Run). For multi-user cloud persistence across restarts, swap the JSON file backend in `lib/store.mjs` for a persistent volume or managed database (such as SQLite/D1 or Postgres).

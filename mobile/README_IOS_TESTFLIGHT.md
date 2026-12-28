# 75 Soft — iOS & TestFlight Build Guide

This folder wraps the 75 Soft Liquid Glass web app in a **Capacitor 8** native iOS app (Swift Package Manager) with a custom **Apple HealthKit** plugin (`CapAppleHealth` / `AppleHealthPlugin`) and native haptics.

> **Important before testing against production:**
> The `ios-healthkit` branch adds `capacitor://localhost` CORS, `Authorization: Bearer` tokens, and multi-workout `workouts[]` persistence in `server.mjs` and `lib/store.mjs`. Merge `ios-healthkit` into `main` and redeploy Cloud Run **before** testing TestFlight builds against `https://seventy-five-soft.cloud.run`.

## 1. Sync & Open in Xcode (on your MacBook)

```bash
git fetch origin
git checkout ios-healthkit
cd mobile
npm install
npm run sync:ios
npm run open:ios
```

`npm run sync:ios` copies `../public/*` into `mobile/www/`, runs `npx cap sync ios`, and regenerates `ios/App/CapApp-SPM/Package.swift` with `@capacitor/haptics` and `cap-apple-health` (`CapAppleHealth`).

## 2. Signing & Capabilities in Xcode

1. In the left Navigator, select **App** → **App** target → **Signing & Capabilities**.
2. Check **Automatically manage signing** and pick your personal Apple Developer **Team** (\$99/yr account).
3. Verify **Bundle Identifier** is `com.mkaheri.seventyfivesoft` (if Apple reports it is already taken globally, change the suffix and update `appId` in `mobile/capacitor.config.json` to match).
4. Confirm **HealthKit** appears under Capabilities (pre-configured via `App/App.entitlements` and `Info.plist`).

## 3. Test on a Physical iPhone

HealthKit does **not** have Apple Watch workouts in the iOS Simulator — plug in a real iPhone paired with your Apple Watch:

1. Select your iPhone as the run destination in Xcode's toolbar.
2. Press **Run (⌘R)**. On iPhone, trust your developer certificate if prompted (**Settings → General → VPN & Device Management**).
3. Unlock 75 Soft with the group passcode, pick your profile, and tap **Connect** on the **Connect Apple Health** row inside the **45-Min Exercise** card.
4. Approve HealthKit read access (Workouts, Active Energy, Distance, Heart Rate). Your workouts sync automatically on open, foregrounding, and switching days.

> **Local dev testing (optional):** Under **Settings → Apple Health → API server URL**, you can temporarily point the app to a local server (e.g. `http://192.168.x.x:3099`). Leave blank to use `https://seventy-five-soft.cloud.run`.

## 4. Archive & Upload to TestFlight

1. Change the build destination in Xcode to **Any iOS Device (arm64)**.
2. Click **Product → Archive** and wait for the Organizer window to open.
3. Click **Distribute App → TestFlight & App Store → Upload** (accept defaults; `ITSAppUsesNonExemptEncryption` is already set to `false` in `Info.plist` so TestFlight skips export-compliance prompts).
4. Open [App Store Connect](https://appstoreconnect.apple.com) → **My Apps → 75 Soft → TestFlight**.
5. Once processing finishes (usually 5–15 min), invite yourself and your crew by email or create a public TestFlight link.

> **Note:** Each TestFlight upload requires bumping `Build` (`CURRENT_PROJECT_VERSION` in Xcode) above the previous uploaded build number.

## Troubleshooting

- **Swift Package error / plugin missing:** Re-run `cd mobile && npm run sync:ios`, then in Xcode click **File → Packages → Reset Package Caches**.
- **No workouts showing up:** Open iPhone **Settings → Health → Data Access & Devices → 75 Soft** and verify all read toggles are enabled for Workouts, Active Energy, Distance, and Heart Rate.
- **After pulling web UI updates:** Run `cd mobile && npm run sync:ios` before rebuilding in Xcode so `ios/App/App/public/` gets the latest `../public/*` files.

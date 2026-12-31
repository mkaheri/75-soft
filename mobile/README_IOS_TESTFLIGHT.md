# 75 Soft V2 — iOS & TestFlight Build Guide

This folder wraps the 75 Soft **Theme 2: Warm Terracotta & Stone** app in a **Capacitor 8** native iOS app (Swift Package Manager) with:
- **Apple Sign-In + Google Sign-In** (`@capacitor-firebase/authentication`) unified under Firebase Auth UID
- **Custom Apple HealthKit Plugin** (`CapAppleHealth` / `AppleHealthPlugin`) covering all **32 workout types** + `iconSlug` mapping
- **Universal Links** (`applinks:seventy-five-soft.cloud.run/join/{CODE}`) via `@capacitor/app`
- **Native Share Sheet** via `@capacitor/share` and **Native Haptics** via `@capacitor/haptics`

> **Platform Split Guarantee:** The Web PWA (`https://seventy-five-soft.cloud.run`) keeps V1 passcode + friend data (`/challenges/default`, `/members`, `/entries`, `/cheers`) untouched. V2 Auth/Onboarding/Multi-Crew routes run **only** on native iOS (`Capacitor.isNativePlatform() === true`).

## 1. Sync & Open in Xcode (on your MacBook)

```bash
git fetch origin
git checkout main
cd mobile
npm install
npm run sync:ios
npm run open:ios
```

`npm run sync:ios` copies `../public/*` (including all 32 custom PNG icons in `public/icons/workouts/` and `v2-native.js`) into `mobile/www/`, runs `npx cap sync ios`, and regenerates `ios/App/CapApp-SPM/Package.swift` with `CapAppleHealth`, `CapacitorApp`, `CapacitorHaptics`, `CapacitorShare`, and `CapacitorFirebaseAuthentication`.

## 2. Firebase Setup (`GoogleService-Info.plist` + Apple Sign-In)

Already configured for project `versatile-summer-j3zd3`:
- iOS app registered (`com.mkaheri.seventyfivesoft`, App ID `1:941895118096:ios:853fcbf385b5321ac7c995`)
- **Google Sign-In** enabled with authorized domains (`seventy-five-soft.cloud.run`, Cloud Run `.run.app` URLs, `localhost`)
- `REVERSED_CLIENT_ID` (`com.googleusercontent.apps.941895118096-03d7c40tru2ssksnq6es4mhm7tbsgmj5`) is already pre-filled in `mobile/ios/App/App/Info.plist`

Remaining steps in Firebase Console / Xcode:
1. Open [Firebase Console](https://console.firebase.google.com/project/versatile-summer-j3zd3/authentication/providers?utm_source=antigravity) → **Authentication → Sign-in method** → enable **Apple**.
2. Open [Project Settings](https://console.firebase.google.com/project/versatile-summer-j3zd3/settings/general?utm_source=antigravity) → select **75 Soft iOS** → download **`GoogleService-Info.plist`** and drag it into Xcode under **`App/App/`** (check **Copy items if needed** and target **App**). It is `.gitignore`d so it will not be committed to this public repo. `AppDelegate.swift` automatically calls `FirebaseApp.configure()` once bundled.

## 3. Signing, Capabilities & Universal Links

1. In Xcode Navigator, select **App** → **App** target → **Signing & Capabilities**.
2. Check **Automatically manage signing** and pick your personal Apple Developer **Team** (note your 10-character **Team ID**).
3. Confirm Bundle Identifier is `com.mkaheri.seventyfivesoft` and version/build is **2.0 (2)**.
4. Confirm all 3 Capabilities appear (pre-wired in `App/App.entitlements`):
   - **HealthKit**
   - **Sign in with Apple**
   - **Associated Domains** (`applinks:seventy-five-soft.cloud.run`)
5. On Cloud Run (`seventy-five-soft`), set the environment variable **`APPLE_TEAM_ID=<YOUR_10_CHAR_TEAM_ID>`** so `/.well-known/apple-app-site-association` serves your real App ID prefix.

## 4. Test on a Physical iPhone

HealthKit does **not** have Apple Watch workouts in the iOS Simulator — plug in a real iPhone paired with your Apple Watch:

1. Select your iPhone in Xcode's run destination toolbar and press **Run (⌘R)**.
2. Sign in with Apple or Google. Founding crew members can tap **Claim V1 Legacy Profile** to non-destructively clone their existing web data into V2 (or tap **Start Solo** for an instant solo challenge).
3. On the Home tab, tap **Connect** inside the **45-Min Exercise** card to approve HealthKit read access (Workouts, Active Energy, Distance, Heart Rate). Workouts auto-sync on launch, foreground resume, and day switch.

## 5. Archive & Upload to TestFlight

1. Switch Xcode build destination to **Any iOS Device (arm64)**.
2. Click **Product → Archive** → wait for Organizer to open.
3. Click **Distribute App → TestFlight & App Store → Upload** (`ITSAppUsesNonExemptEncryption` is already `false`).
4. In [App Store Connect](https://appstoreconnect.apple.com) → **My Apps → 75 Soft → TestFlight**, invite yourself and your crew once processing finishes.

## Troubleshooting

- **Swift Package error / plugin missing:** Re-run `cd mobile && npm run sync:ios`, then in Xcode click **File → Packages → Reset Package Caches**.
- **Google Sign-In crashes on open:** Confirm `GoogleService-Info.plist` is added to the `App` target AND `CFBundleURLTypes` in `Info.plist` uses the exact `REVERSED_CLIENT_ID` (no placeholder).
- **No Apple Watch workouts appear:** Check iPhone **Settings → Health → Data Access & Devices → 75 Soft** and ensure read toggles are enabled.
- **After pulling web UI updates:** Run `cd mobile && npm run sync:ios` before archiving so `ios/App/App/public/` stays in sync.

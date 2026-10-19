# Censoris

A monthly expense, income and tax tracker built for how Indian households
actually handle money: cash, UPI, festivals, GST and savings schemes.
By CensorisLabs. Offline-first, no account, no servers, no trackers.

> Status: **Phase 1 (Foundation) complete.** Onboarding, app lock, i18n
> skeleton (8 languages), SQLite migrations and money utilities are in.
> The dashboard and transaction entry arrive in Phase 2.

## What you need on your Windows PC

1. **Node.js LTS** (18 or newer): <https://nodejs.org> or `winget install OpenJS.NodeJS.LTS`
2. **Git**: `winget install Git.Git`
3. **Android Studio** with an emulator: `winget install Google.AndroidStudio`
   - Open Android Studio → *SDK Manager* → install an SDK (API 34 or newer) + Platform-Tools
   - *Tools → Device Manager* → create a device (e.g. Pixel 6a, API 34)
   - In PowerShell: `setx ANDROID_HOME "$env:LOCALAPPDATA\Android\Sdk"` then **reopen** PowerShell
4. **JDK 17+** (Android Studio bundles one; `npx expo doctor` will tell you if it cannot find it)

## Install

```powershell
npm install
```

## Run the app (development build — not Expo Go)

```powershell
# 1. Generate the native android/ folder once
npx expo prebuild

# 2. Build and install the debug app on the running emulator
npm run android

# 3. Start the Metro dev server (keep this terminal open)
npm start
```

Notes:
- The app uses native modules (SQLite, SecureStore, biometrics), so the old
  **Expo Go app will not work**. Use the development build from step 2.
- After the first run, steps 2–3 are just: start the emulator, `npm run
  android` (rebuilds only when native code changes), `npm start`.

## Test

```powershell
npm test                 # unit tests (domain logic + migrations)
npm run typecheck        # TypeScript strict check
npm run check-locales    # lists missing or unreviewed translation keys
```

## Build for release (later phases)

Release signing and AAB/APK instructions land in Phase 8. The application ID
is `com.censorislabs.censoris` and **cannot change after the first Play
upload** — confirm it before publishing.

## Project layout

```
/app                 Expo Router screens (onboarding, home, settings, lock gate)
/src/domain          Pure TypeScript: money and friends — no React, no platform APIs
/src/data            SQLite schema, versioned migrations, repositories
/src/features        Feature code (settings, lock; more in later phases)
/src/i18n/locales    en, hi, ta, te, bn, mr, gu, kn
/src/store           Zustand stores (settings, lock)
/src/ui              Theme tokens, fonts, shared components
/src/config          Local config tables (tax rules, festivals, city tiers...)
/scripts            Developer scripts (locale checker)
/docs                DECISIONS.md, PRIVACY.md, PLAY_LISTING.md
```

## Privacy

All data stays on your phone. There is no account, no server and no
analytics. See [docs/PRIVACY.md](docs/PRIVACY.md).

Censoris is not tax or financial advice.

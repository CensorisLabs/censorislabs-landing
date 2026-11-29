# CensorisLabs app source

The suite contains ArthaSetu and twelve independent companion apps. App source, common UI, price rules, coupon thresholds, and Android/Windows build scripts are in this repository.

## Catalog

| App | App ID | What it does | Network use |
| --- | --- | --- | --- |
| ArthaSetu | `arthasetu` | Offline-first Indian personal finance, budgeting, tax estimates, investments and planning | Optional bank feeds are not connected; local data stays on device |
| Calorie Calculator | `calorie-calculator` | Mifflin–St Jeor energy estimate, BMI and macro estimate | None |
| PC Part Picker | `pc-part-picker` | Local component selection and basic compatibility checks | None |
| Indian Banking Brief | `indian-banking-brief` | RBI/SEBI updates and source-linked news with two-hour foreground checks | RSS and publisher links |
| Home Energy Estimator | `home-energy-estimator` | Appliance energy and electricity cost estimates | None |
| Nur Companion | `muslim-companion` | Qur’an reader, prayer-time lookup, Qibla bearing, bookmarks and dhikr | AlQuran Cloud and AlAdhan; links to Quran.com, Sunnah.com and QuranEnc |
| Open Social | `social-feed` | Public timeline, search, posts, likes and boosts for Mastodon-compatible servers | Chosen server; an optional token stays in memory only |
| Archive Explorer | `archive-explorer` | Internet Archive catalog search, type filters and item links | Internet Archive Advanced Search API |
| Offline Arcade | `offline-arcade` | 2048, memory match and tic-tac-toe | None after install |
| Where to Watch | `movie-guide` | Offline curated film/show catalogue, watchlist and regional JustWatch links | JustWatch search links; no API key or commercial licence needed |
| World Conflict Brief | `war-watch` | Conflict and humanitarian news headlines with publisher links | GDELT DOC 2.0, refresh every two minutes while the app is open |
| Era Almanac | `era-almanac` | Era-by-era history facts, saved on the device | None; every fact ships with the app |
| Reading Tracker | `reading-tracker` | Reading plans, calendar, session timer, notes, highlights, goals and streaks | Google Books and Open Library on an explicit lookup, plus the OCR engine on first cover scan |

Third-party news and provider lists can be incomplete or delayed. Source links remain visible; the apps do not claim coverage of every publisher or immediate alerts while closed. Qur’an translations keep their source attribution. This repository does not mirror entire third-party libraries.

## Shared design and licenses

`shared/shell.js` and `shared/polish.css` give companion apps four themes, low-end mode and the shared glass card styling. Every app in the suite is free: there is no pricing module, offer meter, licence key or paywall code in the shipped apps.


## Installable builds and offline shell

Every companion app ships `public/manifest.webmanifest`, `public/icon.svg` and a scoped `public/sw.js`, linked from `index.html` together with Apple mobile-web-app tags and `viewport-fit=cover`. `shared/shell.js` registers the worker after load and adds a skip link and focus-visible outline shared by all companions. Each worker caches only its own app path under `<app-id>-v<version>` and clears only its own older caches, so several apps can share one origin.

After a version bump, regenerate the manifest, icon and worker with `node scripts/pwa-assets.cjs` (or pass specific app folders). To review several builds at once, `node scripts/preview-suite.cjs` serves every `dist/` folder under one local origin.

## Builds and size limit

Every app has `npm run build` and `npm run windows:build`, and every app except Era Almanac also has `npm run android:build`; Era Almanac ships no Android target, so its release is the Windows installer and the web app. App source is separate; the root Vite site is the Vercel deployment. For release builds:

1. Install Node.js 22. Android signing also needs JDK 17 and the Android SDK; Windows packaging runs on a Windows GitHub Actions runner.
2. Add `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEY_ALIAS`, `ANDROID_KEYSTORE_PASSWORD`, and `ANDROID_KEY_PASSWORD` to GitHub Actions secrets for signed APKs.
3. Push a semantic tag such as `v1.0.0` to run `.github/workflows/release-apps.yml`.
4. The workflow uploads `<app-id>-android.apk` and `<app-id>-windows.exe` release assets and fails before publishing if any is over 100 MB.

Local Android builds without a release keystore produce a debug APK. The release workflow requires the configured signing keystore. Windows EXEs are portable and unsigned until a code-signing certificate is configured. The site reads the latest GitHub release and enables only matching assets below the 100 MB limit.

## External data requirements

- **Where to Watch:** ships a curated, on-device catalogue and links each title to the current JustWatch page for the selected country. It needs no TMDB key, account or commercial licence, and it does not copy provider lists into the app.
- **World Conflict Brief:** uses GDELT's online news index, not a full list of all reporting outlets. The two-minute cadence runs only while open; there is no push service.
- **Open Social:** is a Mastodon-compatible ActivityPub client, not a client for X. Public timeline and status search availability vary by server.

# AbsoluteCal — Calorie Tracker

A private, offline-first calorie, food, macro and habit tracker for Android, Windows and the web. AbsoluteCal is part of the CensorisLabs suite: all data stays on the device, in `localStorage` under `censoris-kcal-v2`, with no accounts, no sync and no network calls. The storage key keeps its original name so existing diaries survive the rebrand.

Version **2.38.0**.

## Features

**Tools & insights**
- 42 offline calculators (BMI, BMR, TDEE, body fat, macros, MET burn, one-rep max, recipe scaling, units and more) that recalculate as you type.
- 61 insight cards computed from your own diary, weight log and wellbeing entries — energy balance, macro quality, body trend, habits and food timing.

**Daily tracking**
- Today dashboard with calorie ring, remaining budget and net balance (eaten − target + burned).
- Macro rings and chips for carbs, fat and protein: target vs eaten, per meal and per day.
- Meal-by-meal logging (breakfast, lunch, dinner, snacks) with subtotals and per-meal macros.
- Water logger with a ring, carry-over from the previous day, quick-add (100/250/500 ml or custom) and a weekly chart.
- Weight logger with trend arrow, quick-add dialog, recent history and a 7-day smoothed trend.
- Exercise logging with MET-based burn, a suggestion engine, and a calories-burned panel.
- Wellbeing check-in: sleep, caffeine, mood, energy and hunger — stored against the day you are viewing.
- Adaptive TDEE: a 28-day estimate learned from logged intake and the weight trend, with data coverage, confidence, formula comparison and a suggested target at the current goal pace.

**Steps and movement**
- Ring, streak and a daily step goal (default 8,000, presets up to 20,000).
- One shared burn engine (`src/lib/movement.js`) used by Today, Progress, Insights, the Studio calculators and the exercise dialog, so every screen reports the same number.
- Distance from stride (measured or derived from height: 41.3% of height for women, 41.5% for men), walking time from cadence, and calories from the ACSM walking equation (VO₂ = 0.1 × speed in m/min + 3.5).
- Calories are **active**, not gross: the resting metabolism your daily target already contains is subtracted, so movement credit cannot double-count your BMR.
- Double-count guards: steps inside a logged walk or run are covered by that session, and the everyday steps implied by your activity level (3,000–15,000 depending on the multiplier) are already in your TDEE, so only steps beyond them are credited.
- Steps setup dialog (Today, Progress and More) for goal, cadence, measured stride and the step-credit switch, with a live preview.
- Android `TYPE_STEP_COUNTER` sensor bridge: delta-based counting that survives app restarts within a day, day rollover, and reboots (activity-recognition permission).
- "Sync device steps" keeps a larger manual entry for the day instead of overwriting it.
- Progress page shows a 14-day steps card with average, best day, distance and step credit; Insights adds distance, credit and assumed pace readings.

**Food, planning and records**
- 359-food offline database with every item stored per 100 g/ml, plus custom foods and barcode codes.
- Gram-first logging: food, recipes and meal-plan portions use grams or millilitres instead of servings, with 50/100/150/200 presets and a live nutrition preview.
- Household cook-once logging: allocate one cooked recipe across multiple profiles and write each portion into that person’s own diary.
- Symptom pattern finder: compares 30 days of symptom notes with food days and surfaces repeated overlaps with support counts, clearly labelled as patterns rather than causes.
- Structured symptom trials: start a 14, 21 or 28-day trial for one symptom and one suspect food, then review symptom days, suspect exposures, adherence, baseline rate and trial rate.
- Health summary report: a 30-day vitals, medicine, symptom and trial summary you can copy as text or print to PDF.
- Recipe import: paste an ingredient list and every line is read for quantity and unit (grams, cups, katoris, spoons, pieces, fractions and ranges), matched to the offline food list and turned into grams for the recipe builder; unmatched lines get a food picker rather than a guess.
- Recipes in the plan: a saved recipe can be placed into any day and meal at the servings you choose, scaled into its ingredients; the group shows in the week grid, can be removed whole, and feeds plan totals, the grocery list and adherence.
- Recipe library and cook mode: search every recipe by name, style, method or ingredient and filter by cooking time; cook mode rescales the ingredient list to the servings you are cooking and walks the method step by step, with a copyable recipe sheet.
- Nutrition-label reader: paste or type a label and it is parsed locally into calories, protein, carbs, fat, fibre, sugar and sodium, converting kJ to kcal, salt to sodium and per-serving values to the per-100 g/ml base the database uses; energy is calculated from the macros when the calorie line is missing.
- Every calorie path in one place: search 359 offline foods, scan a barcode by camera or photo, type a code, read a label, log exact grams or millilitres, quick-add straight from macros, log a recipe by portion, or estimate a restaurant plate.
- Faster food entry additions: the barcode dialog offers to create a food from an unknown code, and quick add can fill calories from the macros you typed.
- Scan hub and household measures: one dialog gathers camera barcode, barcode photo, label reading, typed codes and search; the portion dialog converts katori, bowl, cup, glass, spoon, slice, handful and piece portions into grams, with the exact gram field still available.
- `src/lib/measures.js` keeps the household conversions separate from the logged grams, so weighing remains the source of truth.
- Plate builder: add several foods to one plate, set each gram amount and see the running calories and macros, then log the whole plate into a meal in a single action and a single undo step.
- Fast start and smooth updates: each section is a separate chunk loaded on first visit (the Today screen's initial JavaScript fell from 502 kB to about 274 kB), views are warmed in the background while idle so offline still works, several state changes in one turn paint once on the next frame, food search reuses a cached search string per food (about 7× faster in a 21,000-query benchmark), and profile statistics are memoised per state change.
- The view fade now runs only when changing sections, not on every refresh, so logging a food or tapping water updates instantly.
- My foods: a searchable manager for every custom food, with edit, confirmed delete, barcode editing and shared-code warnings across the whole database; the Data tab summarises coverage and the food picker links straight to it.
- Usual portions: the amount you last logged for a food pre-fills the portion dialog for that profile, a last-time chip sits with the quick amounts, and the plate builder starts each food at your remembered amount.
- Forgiving search: 183 everyday names for 114 built-in foods (roti, dahi, bhindi, lauki, chaas, sooji and more), prefix matches while typing, and one- or two-letter typo tolerance when an exact search finds nothing.
- Raw or cooked: cooked rice, dal, pasta, beans and chicken rows accept a dry weight in the portion dialog and convert it to an approximate cooked amount, with the same conversion available as a calculator.
- Micronutrient targets now follow age and sex (iron, calcium, vitamin C, vitamin A, potassium, magnesium), and the same targets drive the Today coverage card, the portion preview, progress averages, the nutrition lab and the daily score.
- My measures: save named household portions per food (1 katori = 180 g, 1 scoop = 30 g) and they appear first among that food's portion chips, editable and removable from the portion dialog.
- A configurable day boundary (midnight to 6 am) so a late-night snack counts toward the day you are still in; the diary, quick add, streaks and totals all follow the chosen start.
- Recipes can record a cooked weight, so servings, logging, cook mode and the per-100 g card use the weight of the finished dish rather than the raw ingredients.
- Edit an entry's date from its portion dialog, and use “Add & pick next” to log several foods in one pass.
- The label reader now detects servings per pack and drained weight, and shows a per-pack total.
- Scanning a barcode shared by several foods now lists them so you can choose which one to log.
- The food picker now filters by high protein, low calorie, high fibre, low sodium and high iron.
- Compare any two days side by side from More.
- Each diary day now snapshots the targets in force, so changing targets later does not rewrite past scores.
- Cook mode now reads durations from a step and runs a countdown timer.
- Meal templates can be renamed from the template list.
- A saved template can now be applied to any meal, not just the one it was saved from.
- 94 more everyday foods in the offline database (vegetables, fruits, dals, dairy, meats, world dishes, snacks and drinks).
- Week in review: the last seven days against the week before, with what went well, what to watch and one next step you can copy or print.
- Balanced plate suggestions that adapt to the meal and your remaining targets, with 1-tap portion logging.
- Meal planner week grid, copy/clear day, and planned-vs-logged adherence.
- Meal history across the last 7 days with jump-to-day.
- Calendar month view with logged-day dots, per-day kcal and score, and streaks.
- Photo-based estimation flow in Studio: pick/take a photo, estimate the components, then log the result.
- Profile stats, BMR/TDEE summary, diet-quality score and achievements.
- Automatic rotating local recovery snapshots with integrity checks and one-tap restore, plus plain JSON and password-encrypted `.acbak` backup export/import.

**Presentation**
- Seven-tab navigation, dark/light themes and a nature background mode with light-theme overrides.
- Keyboard shortcuts, offline chip and a feature guide in More.

## Scripts

```
npm install
npm run dev        # Vite dev server
npm run build      # production build into dist/
npm run preview    # serve the built app
npm run android:build   # build web assets + Gradle release APK (needs Android SDK/JDK)
npm run windows:build   # build + electron-builder portable exe
```

## Release history

See [CHANGELOG.md](./CHANGELOG.md).

## Disclaimer

AbsoluteCal uses published equations (Mifflin–St Jeor, MET tables) and approximate food composition data. It is not medical advice, a diagnosis, or a substitute for a clinician or registered dietitian.

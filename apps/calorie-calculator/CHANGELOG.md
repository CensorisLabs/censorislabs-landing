# Changelog

## 2.38.0 — Apply a template to any meal

### Added
- The template list now has an "Apply to meal" selector, so a saved template can be dropped into breakfast, lunch, dinner or snacks regardless of the meal it was saved from.
- `applyTemplate(templateId, date, meal)` already supported this; the UI now exposes it.

## 2.37.0 — Rename meal templates

### Added
- Meal templates can now be renamed from the template list, with a blank name rejected.
- `renameTemplate(templateId, name)` in the store.

## 2.36.0 — Step timers in cook mode

### Added
- Cook mode now reads durations from a step's text ("simmer 10 min", "rest 1 hour 30 minutes", "cool 90 seconds") and shows a countdown timer with Start, Pause and Reset.
- A helper `src/lib/step-timers.js` parses and formats these durations.

### Notes
- Steps without a stated duration show no timer.
- Timers are cleared when moving between steps or closing cook mode.

## 2.35.0 — Targets that travel with the day

### Added
- Each diary day now snapshots the targets in force when it is created, so changing your calorie or macro targets later does not rewrite the score of past days.
- `dayTotals` and the daily score use the stored snapshot when it exists, and fall back to the current profile targets for older days.

### Notes
- Existing days load with no snapshot and keep working; they simply use the current targets until a snapshot is stored.
- New days, including those created by logging, planning or demo data, store the snapshot automatically.

## 2.34.0 — Compare two days

### Added
- A "Compare days" action in More → opens a dialog with two date pickers and a side-by-side table of calories, macros, fibre, sugar, sodium, water, steps and burned calories, plus the change between them.

### Notes
- Missing days are treated as empty, so a logged day can be compared with a rest day.
- Totals use the same dayTotals model as the diary and progress views.

## 2.33.0 — Filtering the picker by nutrition

### Added
- The food picker now has nutrition chips: high protein, low calorie, high fibre, low sodium and high iron, applied on top of the usual category and search filters.
- A small `matchesNutritionFilter` helper keeps the thresholds testable and reusable.

### Notes
- Thresholds are per 100 g/ml and do not depend on a profile.
- Filters combine with search, so you can ask for “high protein paneer” in one step.

## 2.32.0 — Choosing a scanned food

### Added
- The scan hub now lists every food that shares a barcode and lets you pick the one to log instead of silently using the first match.
- A `foodsByCode` helper returns all foods for a code, so custom-food duplicates are handled the same way as built-in ones.

### Notes
- Built-in foods have unique codes; conflicts only arise from custom foods or imported databases.
- If only one food matches, the dialog behaves exactly as before.

## 2.31.0 — Labels by the pack

### Added
- The label reader now detects **servings per pack** and **drained weight**, and shows a per-pack total alongside the per-100 g and per-serving figures.
- `parseNutritionLabel` returns `servingsPerPack`, `drainedWeightGrams` and `perPack` so the rest of the app can use them.

### Notes
- A pack total is the per-serving value multiplied by the stated servings; nothing is invented when the label omits the count.
- Drained weight is reported as a note; the per-100 g values are left as written.

## 2.30.0 — Quick corrections

### Added
- **Edit an entry's date** from the portion dialog. Changing the date moves the entry to that day instead of leaving a duplicate behind.
- **Add & pick next** in the portion dialog: log the current food, then reopen the picker with the same date and meal so a multi-item meal is fast.
- A new `moveEntryToDate` store helper moves an entry between days while keeping its meal and recorded nutrition.

### Notes
- The default date is the day you are currently viewing; editing the date does not change an entry's time or nutrition.
- Moving across the configured day boundary behaves like any other date change.

## 2.29.0 — Recipes by cooked weight

### Added
- **Optional cooked weight in the recipe builder.** Weigh the finished dish once and every serving, portion and per-100 g figure uses that weight instead of the raw ingredient sum.
- Recipe logging now defaults to the cooked serving weight, and the log dialog says how many grams of cooked food the recipe made.
- Cook mode scales the cooked weight with the servings, so logging a scaled batch keeps the right portion size.
- Cook-once across household profiles uses cooked serving grams, and the Nutrition lab's “per 100 g” recipe card is now per 100 g cooked.

### Notes
- Cooking changes weight, never the recipe's total calories or macros; only the grams used to portion it change.
- Recipes without a cooked weight behave exactly as before, so existing recipes and backups need no migration.
- Zero, negative or junk cooked weights fall back to the raw ingredient total.

## 2.28.0 — A day that ends when you sleep

### Added
- **New day starts at** setting (Settings → Units): choose midnight or 1–6 am. With a 4 am boundary, food logged at 2:30 am stays on the previous diary day instead of opening a fresh one.
- The setting drives the app's notion of today everywhere: Today and Diary open on the logical day, quick add and date navigation start there, and streaks and daily totals follow the same boundary.
- Changing the boundary immediately moves the open diary to the new logical today.

### Notes
- Default remains midnight, so existing behaviour is unchanged until the setting is touched.
- Entry timestamps still record the real time; only which diary date counts as “today” changes.
- The setting is stored with the other preferences and old backups load with midnight as the boundary.

## 2.27.0 — My measures

### Added
- **Your own household measures per food**: set “1 katori = 180 g” or “1 scoop = 30 g” once, and it appears first in that food's household chips in the portion dialog.
- Measures are named, stored per profile and capped at four per food. Saving the same name again replaces its grams instead of adding a duplicate.
- Remove a measure from the same panel; the portion dialog reopens with the amount and meal you had selected.
- The panel works while editing a logged entry too, without turning the edit into a new entry.

### Notes
- Measures live in the existing profile and storage key; old backups load with an empty measure list and keep working.
- Values are whole grams, trimmed names, and invalid input is rejected with a toast rather than saved silently.

## 2.26.0 — Micronutrient targets for you

### Changed
- **Micronutrient targets now follow the profile's age and sex** instead of one fixed set: iron is 18 mg for women under 51 and 8 mg otherwise, calcium rises to 1,200 mg for women over 50 and everyone over 70, vitamin C is 75/90 mg, potassium 2,600/3,400 mg and magnesium 310/400 mg for women/men.
- **Vitamin A is now a tracked micronutrient** (700 µg for women, 900 µg for men). The food data already carried it, so it appears in the Today coverage card, the portion preview, progress averages and the custom-food form.
- **One source of truth for coverage**: the daily score in Progress, the nutrition lab's diet-quality score and gap finder now use the profile targets. The duplicated fixed target arrays are gone.
- The Today card says the targets are general adult reference intakes and that pregnancy or medical conditions need individual advice.

### Notes
- Targets are everyday reference intakes, not a diagnosis; the app does not model pregnancy, lactation or medical conditions.
- The micronutrient coverage average continues to be the mean percentage of each target, now including vitamin A.

## 2.25.0 — Raw or cooked weight

### Added
- **Raw-to-cooked conversion in the portion dialog** for 25 staples. Expand “Weighing it as raw rice?” on a cooked rice, dal, pasta or chicken row, type the dry weight, and the amount updates to the estimated cooked weight before you log it.
- **Raw ↔ cooked weight calculator** in Tools → Food: pick a food and direction, and see both weights plus the ratio.
- Yield data covers rice, brown rice, basmati, quinoa, pasta, barley, millet, couscous, poha, four dals, rajma, chickpeas, five other beans and chicken breast/thigh.
- The conversion is clearly labelled as approximate: water uptake and loss vary with soaking, heat and cooking time. The helper changes the weight, never the nutrition per 100 g.

### Notes
- Only cooked food rows are mapped, so a dry row is never logged with a cooked weight.
- Conversions round to whole grams; unknown foods, drinks and blank input return zero instead of a broken amount.
- Tests verify every mapped food exists, every factor is positive and conversions round-trip.

## 2.24.0 — Forgiving food search

### Added
- **Everyday-name aliases** for 114 built-in foods (183 names), so the words people actually type find the right row: roti/phulka → Whole-wheat roti, dahi/yogurt → Curd, bhindi/lady finger → Okra, lauki → Bottle gourd, chaas → Buttermilk, sooji/rava → Semolina, and more across vegetables, dals, flours, drinks and regional dishes.
- **Typo tolerance**: when an exact search finds nothing, near-miss words match with a bounded edit distance (one letter for words of 4–6 characters, two for longer ones), so "chiken", "panner" and "brocoli" still land on the right food.
- **Prefix matching** while typing, so "chick" shows chicken before the word is finished.
- Aliases are matched by search only; the food's displayed name never changes, keeping diary rows consistent.
- Near-miss results are sorted by closeness, and fuzzy matching only runs when the exact pass is empty, so normal typing stays on the fast path.

### Notes
- All alias matching runs on the cached search string per food, offline, with no new dependency.
- Data integrity tests verify every alias belongs to a real food, is unique and never duplicates that food's own name.

## 2.23.0 — Usual portions

### Added
- **Usual portions**: the amount you last logged for a food is remembered per profile and pre-fills the portion dialog next time, so repeat foods take one tap instead of retyping grams.
- The portion dialog shows a **last time** quick-amount chip when the remembered amount is not one of the standard presets, plus a line saying the amount was pre-filled.
- The plate builder starts each food at its remembered amount instead of the reference serving, so a regular plate needs fewer edits.
- Plate logging and editing an entry both refresh the remembered amount; amounts are rounded to whole grams and stored in the existing profile, with no new storage key or state version.

### Notes
- Portion memory is per profile and local only. Deleting a custom food leaves its remembered amount harmlessly unused.
- Old saved profiles load with an empty portion memory and fill in as foods are logged.

## 2.22.0 — My foods

### Added
- **My foods manager**: one list of every custom food, with a search, its calories per 100 g/ml, its reference serving, its barcode and a shared-code warning.
- Edit a custom food from the list (name, category, nutrition, tags, barcode) or delete it after a confirmation that explains past diary entries keep their nutrition.
- Create a food or read a label directly from the manager.
- **Barcode conflict detection** across the whole database: any code used by more than one food is listed with both names, because a scan can only open the first match.
- The Data tab now shows foods in the database, custom foods, foods with a barcode and shared codes, with a **Manage my foods** action.
- The food picker gets a My foods button beside barcode, label and voice.

### Notes
- Built-in foods are read-only; the manager only edits or removes foods you created.
- Deleting a custom food does not rewrite history: old diary rows keep the nutrition they were logged with.

## 2.21.0 — Fast start and smooth updates

### Changed
- **Sections load on first visit.** Each view is now its own chunk instead of one 502 kB script. The Today screen loads about 274 kB of JavaScript on a cold start (index 117 kB + Today 25 kB + the two dialog modules it uses), a 45% reduction; Progress, Health, Plan, Calendar, Studio and More arrive only when opened.
- **One paint per frame.** Refresh requests from state changes, navigation and date changes are coalesced into a single render on the next animation frame, so one action no longer draws the page two or three times.
- **Faster food search.** The picker and plate builder reuse a cached search string per food instead of rebuilding name, category, tags and barcode for all 359 foods on every keystroke. A 21,000-query benchmark dropped from 3,633 ms to 503 ms (7.2×).
- **Memoised profile statistics.** The header and views that ask for the streak, logged days and goals reuse one calculation per state change; 2,000 repeated reads took 0.11 ms instead of recomputing 3.52 ms each.
- **Navigation-only view animation.** The section fade runs when changing sections, not after every logged food, so updates feel instant.

### Fixed
- Lazy sections are warmed in the background while the device is idle, so the service worker still caches them and every section works offline after the first online load.

## 2.20.0 — Plate builder

### Added
- **Build a plate**: search foods, add them to one plate, set each food's grams and watch the plate's calories, protein, carbs and fat update before saving.
- The whole plate is logged into the chosen meal in one action and one undo step; each food keeps its own diary row and portion label.
- Opened from the food picker's **Build a plate** button and from a new **Build a plate** tool in the diary.
- `src/lib/plate.js` holds the pure totals calculation, and `addPlate` in the store writes the rows.

### Notes
- The plate is a faster way to log a thali or a mixed meal, not a new kind of entry: the diary still stores each food separately, so later edits work as before.
- Foods that are missing from the database, or rows with no grams, are skipped rather than logged as empty calories.

## 2.19.0 — Scan hub and household measures

### Added
- **Scan hub**: one dialog, opened from Today's quick actions and the diary tools, lists every way to add a food — camera barcode, barcode from a photo, nutrition label, typed code and search.
- Camera scanning can now start straight from the hub instead of an extra tap in the code dialog.
- **Household measures** in the portion dialog: katori, bowl, cup, glass, tablespoon, teaspoon, slice, handful and piece chips set the grams for the food's category, each showing the conversion (`1 katori ≈ 150 g`). The reference serving and exact gram field stay available.
- `src/lib/measures.js` holds the category conversions, so the logged grams remain the source of truth.

### Notes
- Measure weights are category-level starting points, not measurements of your own utensils. Adjust the grams if your katori is larger.
- The portion dialog still logs by grams or millilitres; the measure chips only fill that number.

## 2.18.0 — Every food, every way to calculate

### Added
- **Nutrition-label reader**: paste or type a pack's nutrition text and it is parsed locally into calories, protein, carbs, fat, fibre, sugar and sodium.
- Per-serving labels are converted to the per-100 g/ml base the database uses, energy written in kJ is converted to kcal, and salt is converted to sodium.
- When a label has no calorie line, energy is calculated from the macros at 4/4/9 per gram and labelled as calculated.
- The reader shows both the per-100 and per-serving values, lists what the label did not include, and hands the result to the custom-food form so it can be saved and logged.
- **More offline foods**: 94 new rows (359 in total) covering more vegetables, fruits, grains, dals, dairy, meats, Indian and world dishes, snacks and drinks, with no duplicate ids or names.
- **Unknown barcode recovery**: when a scanned or typed code has no match, the dialog offers to create a food for that exact code instead of dead-ending.
- Quick add now offers a one-tap calorie fill from the macros typed in, and still warns when the two disagree.

### Notes
- The label reader reads text you paste; it does not perform camera OCR, so it works fully offline and needs no language download.
- Label parsing is a calculation aid. Check the per-100 panel before saving against the pack in your hand.

## 2.17.0 — Recipe library and cook mode

### Added
- **Recipe library** on the Plan page: search every saved recipe by name, style, method or ingredient, filter by style and by cooking time, then open a recipe or start cooking.
- **Cook mode** from any recipe card or from the library: the ingredient list rescales to the servings you are cooking, with each ingredient's calories, and the method advances one step at a time with back/next and a step count.
- **Copy sheet** turns the scaled recipe into plain text with ingredients and numbered method, ready to paste into a note or send to someone.

### Notes
- Cook mode is a kitchen view, not a log: nothing is written to the diary or the plan until you choose Log a serving.
- A recipe without saved method steps says so instead of showing an empty panel.

## 2.16.0 — Recipes in the meal plan

### Added
- **Plan a recipe** from the planner toolbar or from a recipe's own card: choose the recipe, date, meal and servings, and the portion is added to the week.
- Recipe portions are scaled from the recipe's own serving count, so half a two-serving recipe plans half the ingredients.
- Planned recipes appear as a labelled group in the meal slot and can be removed in one action; their ingredients count in the day's plan totals, the grocery list and plan adherence.

### Changed
- Adding a single food to a meal no longer replaces or deletes that food's rows when they belong to a planned recipe.

### Notes
- A planned recipe is still a plan: nothing reaches the diary until you log the day.

## 2.15.0 — Recipe import

### Added
- **Import a recipe** on the Plan page: paste an ingredient list and it is read line by line, matched against the offline food database and turned into gram amounts for the recipe builder.
- Quantities are read in grams, kilograms, millilitres, litres, cups, katoris, bowls, glasses, tablespoons, teaspoons, pinches, pieces, slices and handfuls, including fractions (`1/2 cup`), word numbers (`two tbsp`) and ranges (`1-2 tbsp`, averaged).
- Ingredient names are matched with kitchen synonyms (`dahi`, `aloo`, `atta`, `daal`, `chawal`), preparation words are ignored, `Serves 4` and `20 minutes` are picked up, and repeated ingredients are merged.
- Unmatched lines are listed with a food picker instead of being dropped, so nothing is guessed into your diary.

### Changed
- The recipe builder can be opened in create mode with prefilled items, so an imported recipe is reviewed and saved like any other recipe.

### Notes
- An imported recipe is a plan, not a log: nothing is written to the diary until you log it, and the estimate is only as good as the food database match.

## 2.14.0 — Week in review

### Added
- Progress now has a **Week in review** action: the last seven days compared with the seven before across average intake, protein, score, logging, hydration, steps and exercise, plus the week's weigh-in trend.
- The review lists what went well, what to watch and exactly one next step, and can be copied as plain text or printed and saved as a PDF.

### Changed
- Week-over-week averages are only compared when the earlier week has food logs, so an unlogged week cannot read as a real drop.

## 2.13.0 — Health summary report

### Added
- Health now has a **Health summary** action: one 30-day report of the latest in-window vitals with their general ranges, seven-day blood pressure and pulse averages, medicine adherence, symptom counts and every trial's baseline-versus-trial rates.
- The report can be copied as plain text or printed and saved as a PDF from the browser, so a review can be shared without exporting the whole diary.

### Changed
- The summary uses only readings inside its own window, so older measurements cannot masquerade as current ones; trials still compare their previous 14 days with the trial window.

## 2.12.0 — Structured symptom trials

### Added
- Start a 14, 21 or 28-day trial for one symptom and one suspect food, directly from a pattern or from the Health page.
- Trials track elapsed days, symptom days, suspect-food exposures, logged-day adherence, the previous-14-day baseline rate and the trial rate.
- Completed and early-ended trials stay in local history with their final window, and can be deleted without touching symptom or meal history.

## 2.11.0 — Symptom pattern finder

### Added
- Health now compares the last 30 days of symptom notes with food days. For each repeated symptom it shows up to three foods that overlap more often than days without that food, with the support counts behind each pattern.
- Patterns require repeated symptom days and at least four food days, and are labelled as descriptive overlaps rather than causes.

## 2.10.0 — Household cook-once

### Added
- Recipe actions now include Cook once for multi-profile households. Choose the meal, adjust each person’s portion, and log all portions into their separate diaries in one action.
- The cook-once dialog shows total cooked weight, batch multiplier and the selected diary count before saving.

### Fixed
- Adaptive TDEE suggested targets now follow the profile’s goal and weekly rate instead of inheriting an unrelated manual calorie target.

## 2.9.0 — Adaptive TDEE

### Added
- Progress now estimates real maintenance calories from a 28-day window of food logs and weigh-ins, with high/medium/low confidence, food-day coverage, a formula comparison and a suggested target at the current goal pace.
- The same estimate now powers the Adaptive maintenance insight instead of the old 14-day approximation.

### Changed
- Adaptive estimates require at least 7 food days and 3 weigh-ins spanning 10 days; the card explains exactly what is missing when it cannot calculate yet.
- Implausible or low-confidence estimates are labelled instead of being presented as a target.

## 2.8.0 — Gram-first food tracking

### Added
- Expanded the offline food database from 159 to 265 items, covering more staples, dals, vegetables, fruits, fish, meat, dairy alternatives, seeds, snacks, sauces, drinks and prepared foods.
- Search misses now offer to create the exact food you typed, with per-100 g/ml nutrition fields.
- Automatic rotating recovery snapshots are kept on the device, integrity-checked, and restorable in one step. A safety snapshot is saved before any restore.
- Encrypted `.acbak` backups use an 8+ character password, PBKDF2-SHA256 and AES-256-GCM, so a backup file can be moved between devices without exposing the diary.

### Changed
- Food, recipe and meal-plan portions are logged in grams or millilitres. The serving selector is gone; common reference portions stay visible only as a guide.
- Custom foods use per-100 g/ml nutrition and no longer require a serving name or weight.
- Recipe logging now takes the exact grams eaten instead of a serving count.
- Portion presets are 50, 100, 150 and 200 g/ml, with a live calorie and micronutrient preview.
- Regression tests cover gram/ml entries, recipe grams, custom-food persistence and the integrity of the new food rows.

### Fixed
- Logging a recipe without an explicit amount now defaults to one gram-serving instead of 1 g.
- Coconut milk and vegetable stock are tagged as liquids, so their ml reference portions log in millilitres.

## 2.7.0 — AbsoluteCal

### Changed
- The app, installers, browser metadata, PWA manifest, exported files and in-app copy now use the AbsoluteCal name.
- Existing diaries keep loading from `censoris-kcal-v2`; no data migration is needed.
- The service worker now clears only this app's old caches, including the pre-rename kcal cache, without touching other CensorisLabs apps on the same origin.

## 2.5.0 — update handling and a single version

### Added
- When a newer build has finished downloading, AbsoluteCal says so in a toast and asks you to reopen the app. The diary is saved locally first, so nothing is lost by updating.
- `src/shared/version.js` is now the one place the displayed version comes from, so the About card can no longer drift from the build.

### Changed
- The About card showed 2.3.0 while the package was 2.4.0; both now read 2.5.0 from the shared constant.
- The service-worker cache is named for this release, so older cached shells are cleared on first load after the update.

## 2.4.0 — one movement model

### Fixed
- Today, Progress, Insights and the Studio calculators disagreed about step calories (0.045 kcal/step on one screen, 0.00057 × weight on another). All of them now call `src/lib/movement.js`.
- Steps credited to the budget could not be explained: the number was a gross walking estimate added on top of a target that already includes resting metabolism. Credit is now net of resting metabolism (ACSM walking equation) and the UI states the basis.
- A logged walk was paid for twice — once as the exercise entry and again as the steps it contains. Steps covered by a logged walk or run are no longer credited separately.
- The Android step counter restarted from zero every time the app reopened; it now adds sensor deltas, so steps taken while AbsoluteCal was closed still count, and a reboot no longer wipes the day.
- Syncing device steps overwrote a larger manual entry for the day. The larger value is kept.
- The step goal lived in settings while stride and cadence were unused; goal, cadence, stride and the credit switch are now profile fields with migration from the old `settings.stepGoal`, and More, Today and Progress all edit the same value.
- Step-goal achievements counted against a hard-coded 10,000 instead of your own goal.

### Added
- **Steps setup** dialog (Today, Progress, More): goal presets, cadence, measured stride override, step-credit toggle and a live preview of distance, time and calories.
- **Movement card** on Today: goal ring, distance, walking minutes, active vs including-resting calories, the credited amount and why, plus a pace line.
- **Movement insights**: 7-day distance, 7-day step credit and the assumed pace, with the activity-baseline explanation.
- Steps dialog shows live distance, active minutes, active calories and gross calories before you save.

## 2.3.0 — tools and insights

### Tools (More → Tools)
- 42 live calculators in four groups, each recalculating as you type with a colour-coded answer and a one-tap copy:
  - Body: BMI, BMR (Mifflin-St Jeor), TDEE, body fat (US Navy), lean mass, ideal weight, waist-to-height, water target, protein target, fibre target, deficit planner, time-to-goal, weekly change rate, macro split, net carbs, glycemic load, carb cycling, refeed budget, safe calorie floor.
  - Activity: MET burn, calories from steps, walk time, one-rep max, heart-rate zones, VO2 max, pace and speed, cycling burn, hiking burn.
  - Food: recipe scaler, per-100 g converter, % daily value, alcohol calories, plate balance score, calorie density, swap savings, restaurant buffer, cost per 1,000 kcal.
  - Units: kg↔lb, cm↔in, ml↔fl oz, kcal↔kJ, °C↔°F.
- Search across every tool, and each card copies its result.

### Insights (More → Insights)
- 61 computed readings from your own log, grouped into Energy, Macros, Body, Habits and Food & timing.
- Energy: average intake and burn, deficit, adaptive maintenance, variability, weekend vs weekday, week-on-week recap, days over/under target, adherence, surplus days.
- Macros: protein average and per-kg value, protein hit days, carb and fat share, fibre, sugar, sodium, protein spread and consistency, micronutrient coverage, fibre per 1,000 kcal.
- Body: 14-day trend, 30-day change, goal progress and projected date, BMI, body fat, waist change, hydration.
- Habits: streaks, logged days, water, steps, sleep, mood, training minutes, caffeine, weigh-in and measurement recency.
- Food & timing: most logged food, variety, most missed meal, dinner/breakfast/snack share, calorie density, protein source, spend, average meal size, favourite share, busiest day.
- "Copy all" turns the page into plain text for a review or a visit to a clinician.

## 2.2.0 — full release

### Fixed
- Progress page crashed with `ReferenceError: dietQuality is not defined`, which left the Nutrition and Achievements tabs blank. The missing branch in `renderProgress` is restored and both tabs render.
- Wellbeing check-ins (steps, sleep, caffeine, mood, energy, hunger) were always written to today even while viewing a past day. All seven call sites now pass the viewed date, so history is no longer overwritten.
- The diary "History" tool button had no click handler; it now scrolls to the history card and highlights it.
- The Studio photo-estimate form had no submit handler; estimating now populates the estimate and logs it.
- The steps dialog had no date, so steps could land on the wrong day. Today and Progress now share one `openStepsLog({ date })` helper.
- The CSS tail was truncated mid-rule, breaking calendar styles; the block is repaired and brace balance verified.
- Bottom navigation overflowed with the new calendar tab (now seven columns) and the Plan icon was missing.
- Light theme now overrides the bottom bar and offline chip instead of leaving dark text on a light bar.
- Duplicate macro cards removed from Today.

### Added
- **Meal-aware balanced plate suggestions** — portions adapt to the meal and remaining macros, with plate totals and a deep link straight into the portion dialog (pre-filled grams).
- **Daily step goal** (default 8,000) in More → Settings, used by the step streak, Progress chart and burn calculation.
- **14-day steps card** on Progress with average, best day, distance and calorie burn.
- **Smoothed weight card** on Progress: 7-day average, weekly rate of change and a plateau watch.
- **Calories burned estimate** from steps, scaled to body weight.
- Android step counter plugin using `Sensor.TYPE_STEP_COUNTER` (not the accelerometer): reboot baseline, day-rollover handling, `ACTIVITY_RECOGNITION` permission and an optional `stepcounter` hardware feature.
- Feature-guide entry and release metadata for the above.

### Changed
- Version now 2.2.0 (Android `versionCode` 4).
- Progress and Today share dialog helpers instead of duplicating step/wellbeing forms.

## 2.1.0
- Steps, water, weight and exercise rings on Today; meal-level macros; meal suggestions; photo estimation; calendar; planner adherence; 14-day trends; light/nature themes.

## 2.0.0
- Rebuilt UI shell, profiles, achievements, export/import and the CensorisLabs suite shell.

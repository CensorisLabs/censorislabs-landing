# ArthaSetu

Private, offline-first personal finance for India. ArthaSetu is a React + TypeScript app that runs on the web, as an Android app (Capacitor) and as a Windows desktop app (Electron). Every number is computed on the device; nothing is uploaded.

## What's inside

| Area | What you get |
| --- | --- |
| Ledger | Dated income/expense entries with merchant, category, account and note. Edit or delete any row, filter by type/category/account, search, and export the month to CSV. |
| Bank import | Paste a statement or open a CSV/TSV export: delimiter sniffing, day-first dates, separate debit/credit columns, a guessed category, narration clean-up, duplicate detection against the ledger, and a review table with editable category and type before anything is saved. |
| Month scope | A real month navigator: the whole app (dashboard, ledger, budgets, reports) follows the selected month. |
| Budgets | Per-category monthly envelopes with progress, remaining/over warnings, unbudgeted-spending detection, one-tap 50/30/20 targets, and a full category manager (add, colour, group, remove). |
| Spending plan | Quicken Simplifi-style *safe to spend*: income minus what is already spent, envelope money still planned and bills that have not been charged yet, plus a daily allowance, month-end projection, plan-vs-actual per envelope with inline edits, a three-month plan history, and a one-tap plan filled from last month. |
| Subscriptions | Rocket Money-style detection from the ledger: weekly/monthly/quarterly/yearly repeats, latest amount, annual cost, next due date, price-rise alerts, confidence, quiet/lapsed repeats, and a keep/plan-to-cancel decision that feeds the plan and shows what cancelling frees up. |
| Goals | Monarch-style savings goals with saved/target, monthly contribution, the amount a chosen date actually requires, an honest projected finish date, behind-date warnings, quick contributions and a summary of the monthly commitment against this month's surplus. |
| Credit | Utilisation per card against a target (10% or 30%), monthly interest at the APR you enter, the payment needed to reach the target, a month-by-month paydown plan with total interest, and a NerdWallet-style indicative score simulator. |
| Markets | A watchlist for the S&P 500 (^GSPC), Nifty 50 (^NSEI) and any stock. Recorded closes with a sparkline, day/week change, 30-close range, price alerts, bulk paste import (`SYMBOL,PRICE[,DATE]`), CSV export and an equity summary from your portfolio. Prices are local, so the page works offline. |
| Money check-up | Ten ordered steps towards a stable base — emergency fund, card interest, term cover, spending log, limits, goals, a 10% investing rate, renewals, nominee and the basics. Numbers come from your ledger, so nothing is entered twice; a readiness percentage and a "do this next" card keep it to one job at a time. |
| Start investing | A five-question risk check, the matching equity/debt/gold mix, a SIP plan with optional annual step-up, a year-by-year projection and a one-click goal. Includes a pre-investing checklist, diversification of what you already hold, five starter steps and a plain-language glossary. |
| Investments | Holdings with asset class, cost basis and current value; portfolio value, unrealised gain, absolute return and allocation bars. |
| Reports | Monthly report with income/spending, six-month trend, category breakdown vs budget, balance sheet and notes. Print/save as PDF and CSV export are Pro. |
| Insights | 35 local readings: daily pace, month-end forecast, recurring payments, duplicate charges, small-spend leaks, budget pace, runway, bills due and logging habits. Copy the whole page as text. |
| Tools | 27 offline calculators: SIP and step-up SIP, lumpsum, CAGR, real return, EMI, prepayment savings, credit-card cost, FD/RD/PPF, retirement corpus, SWP runway, HRA, gratuity, new-regime tax, bill split, currency, rent vs buy and term cover. |
| Financial health | Resilience score from cash buffer, savings rate and debt payments, account cards, and subscription/bill reminders with mark-paid. |
| Analytics & FIRE | XIRR/CAGR cash-flow modelling, inflation-adjusted FIRE target (Pro). |
| Debt planner | Snowball and avalanche payoff strategies with a repayment schedule (Pro). |
| Tax planner | New-regime estimate for FY 2026-27, plus old-vs-new comparison (Pro). |
| Security | PIN lock with AES-256-GCM vault, hashed PIN, encrypted backups, JSON backup/restore. |
| First run | A three-question onboarding (name, opening balance, monthly income) that creates the first account and income entry, then opens the money check-up. Skippable, and never shown again once answered. |
| Help & about | First-week checklist, what is stored where, backups, installing the app, keyboard shortcuts and the six questions people ask first. |
| Options | Four themes (Fern/Ocean/Violet/Ember), low-end device mode, editable profile name, in-app version, installable offline app with skip link and visible focus. |

Data is validated and migrated on load: older ledgers with numeric ids and `09 Oct 2026`-style dates are upgraded to ISO dates automatically, and new fields (categories, budgets, holdings, settings) are backfilled with defaults.

## Scripts

```
npm install
npm run dev       # Vite dev server on http://127.0.0.1:5173
npm run build     # tsc -b && vite build  -> dist/
npm run preview   # serve the production build
npm test          # data-layer tests (node --test, 133 assertions across 12 files)
npm run android:build   # build + Capacitor Android project
npm run windows:build   # build + electron-builder portable exe
```

Android builds need an Android SDK + JDK; Windows packaging needs the Electron toolchain. Both are optional for the web build.

## Privacy model

- Finance data lives in `localStorage` (`arthasetu-finance-vault`) encrypted with AES-256-GCM when a PIN is set (or with a device-local key otherwise).
- License status is the only other stored state; no analytics, no telemetry, no network calls.
- Backups are plain JSON exports written by the user; treat them as sensitive.

## Licensing

Every feature is free. There is no Pro tier, no subscription, no advertising and no account, and the app never contacts a payment service. The ledger, budgets, goals, reports and backups are not gated.

If paid extras are added later they must be additive and must never gate the ledger, budgets, goals, security or backups.

## Release notes

See [CHANGELOG.md](./CHANGELOG.md). Current version: **1.1.0**.

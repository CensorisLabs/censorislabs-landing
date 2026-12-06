# Changelog

## 2.0.0 — release build

### Added
- **Bank statement import** (Transactions → Import statement): paste text or open a CSV/TSV export. The parser sniffs the delimiter, finds date/description/amount columns (including separate debit and credit columns), understands ISO, day-first numeric and named-month dates, cleans payment narrations, guesses a category and leaves anything already in the ledger unticked. A review table shows every row with editable category and type before a single entry is saved, and duplicates inside one paste are only imported once.
- **First run**: three optional questions (name, opening balance, monthly income) that create the first account and income entry, then land on the money check-up. Skipping leaves nothing behind, and it never appears again once answered or skipped.
- **Help & about** page: first-week checklist, backups, installing as an app, keyboard shortcuts, six FAQ entries and version details.
- **Installable offline app**: web manifest, app icon, theme metadata and a service worker with a network-first shell and cache-first assets. A downloaded update is announced in-app with a Reload action instead of applying silently.
- **Accessibility pass**: skip-to-content link, visible focus rings, `aria-live` toast, labelled dialogs, and Escape now closes whichever dialog is open.
- Tests for the statement parser (delimiter sniffing, date and amount formats, headerless pastes, duplicate detection, category guessing, review-to-ledger conversion); 133 in total.

### Changed
- Transactions toolbar gained “Import statement” next to the SMS parser and CSV export.
- The Help page and grouped navigation sit together under Tools, and the collection now has a single release version instead of a document-style number.

### Notes
- Import reads files locally; nothing is uploaded. The service worker only caches the app itself and makes no third-party requests.

## 1.5.0 — money check-up and first investments

### Added
- **Money check-up** page: ten ordered, plain-language steps towards a stable base — emergency fund, card interest, term cover, a month of logged spending, category limits, a named goal, a 10% investing rate, forgotten renewals, a nominee and the investing basics.
  - Every number is derived from the ledger, accounts, budgets, goals and renewals; nothing has to be re-entered.
  - A weighted readiness percentage, a "do this next" card that links straight to the page that fixes it, and steps grouped into now / later / done.
  - Manual steps (term cover, nominee, having read the basics) are ticked by the user and stored in the vault.
  - An empty-state card explains where to start when there is no data yet.
- **Start investing** page: a five-question risk check, the resulting equity/debt/gold mix with an assumed return, and a monthly SIP plan with optional 10% annual step-up, year-by-year projection and a one-click "save as a goal".
  - "Before anything else" panel reads the check-up to show whether the emergency fund and card balances are ready.
  - Diversification view over existing holdings that names missing asset types.
  - Five starter steps and a six-term glossary, all in plain language.
- Grouped sidebar navigation (Start, Everyday, Grow, Understand, Tools), since 19 pages in one list had stopped being readable.
- `checklist` in the vault, validated on load, for the manual check-up steps.
- Domain modules `checkup.ts` and `investing.ts` with 22 new tests (120 in total).

### Changed
- The sidebar navigation scrolls within the viewport on shorter windows and tightens its padding so more pages stay visible.

### Notes
- The check-up is a checklist drawn from common guidance, not regulated advice, and never contacts a bank, broker or bureau. The investing page names no funds: returns (12% equity / 7% debt / 8% gold) are illustration only.

## 1.4.0 — markets tracker

### Added
- **Markets page** with a watchlist of the S&P 500 (^GSPC), Nifty 50 (^NSEI) and any stock ticker you add.
  - S&P 500 hero card: level, day change, week and month change, 30-close high/low/range and the number of closes recorded.
  - Watchlist rows with a sparkline, last price, day move, 1-week move and alert state.
  - **Record closes** panel: one date, a price box per ticker, save them all at once; entering the same date again replaces that close.
  - **Paste quotes** import: `SYMBOL,PRICE[,DATE][,NAME]` with commas, tabs or plain spaces; unknown tickers are added with a currency guessed from the suffix (.NS/.BO → INR, ^ → index points, otherwise USD).
  - **Alerts** per ticker (at or above / at or below a level) with a "Target hit" chip and a count in the summary.
  - Watchlist CSV export, sparkline history trimmed to the newest 400 closes.
- Markets domain module (`markets.ts`) with tests for symbol hygiene, currency inference, same-day replacement, period changes, ranges, alerts, import parsing, merging, summary and CSV.
- `watchlist` in the vault, validated and normalised on load (invalid prices and dates dropped, history sorted and de-duplicated); a fresh vault starts with the S&P 500 and Nifty 50.
- The sidebar now scrolls its navigation when the window is short, which the extra pages made necessary.

### Notes
- Prices are recorded by hand or pasted in, so the tracker works offline and keeps the no-network promise. Live quote endpoints (Yahoo, Stooq) do not send CORS headers, so a browser fetch of them fails; rather than ship a proxy or an API key, the page favours recorded closes.
- Watchlist prices never overwrite holdings; the portfolio card shows the values you entered on Investments.

## 1.3.0 — planning, subscriptions, goals and credit

Everything below is derived from the local ledger. No new network calls and no new stored state beyond two small additions to the vault (goals and subscription decisions).

### Added
- **Spending plan page.** Safe to spend = income − spent − bills still to come − envelope money not yet spent. Includes a daily allowance, month-end spend and net projection, per-envelope plan-vs-actual with inline edits, a three-month plan history, unbudgeted-spending detection and a "fill from last month" action with a 5% buffer.
- **Subscriptions page.** Recurring charges are detected from merchant history (7-, 30-, 90- and 365-day cadences, amounts within 60%, three or more steady charges for high confidence). Shows monthly and annual cost, next due date, price rises with the increase, lapsed repeats, and keep/plan-to-cancel decisions that immediately feed the plan and the "if you cancel" total.
- **Goals page.** Savings goals with target, saved amount, optional date and monthly contribution. The page works out what the date requires, projects the finish date honestly, flags goals that miss their date, supports quick contributions and compares the monthly commitment with the current month's surplus.
- **Credit page.** Utilisation per card against a 10% or 30% target, monthly interest at the entered APR, the payment needed to reach the target, a month-by-month paydown schedule with total interest, and an indicative score simulator for utilisation changes.
- Four domain modules with tests: `recurring.ts`, `plan.ts`, `goals.ts`, `credit.ts`.
- `goals` and `subscriptions` fields in the vault, validated and migrated on load; a card account can now store a credit `limit`.

### Changed
- The sidebar now has Spending plan, Subscriptions, Goals and Credit between Budgets and Investments.

### Notes
- Utilisation is a card measure, so loan balances stay on the Debt planner instead of being given a meaningless percentage.
- The score simulator is an indicative band based on published utilisation ranges, not a bureau prediction.

## 1.2.0 — tools, insights and release polish

### Tools page (27 calculators)
- Investing: SIP, step-up SIP, lumpsum growth, CAGR, real return after inflation.
- Loans: EMI, prepayment saving, credit-card revolving cost.
- Savings: FD (with compounding choice), RD, PPF projection.
- Planning: inflation-adjusted cost, SIP needed for a goal, retirement corpus, emergency fund, savings timeline, net-worth projection, SWP runway.
- Tax: HRA exemption (three-rule minimum), gratuity, new-regime income tax with the ₹75,000 standard deduction and 87A rebate.
- Everyday: bill split with tip, offline currency converter, percentage change, simple interest, rent vs buy, term cover needed.
- Every card recalculates as you type, colour-codes good/attention/risky answers and can copy its result.

### Insights page (35 readings)
- Spending: average daily spend, month-on-month change, month-end forecast, biggest category and increase, largest expense, top merchant, no-spend days, small-spend leaks, weekend share, average ticket, heaviest weekday.
- Cash flow: savings rate and its change, money left, income concentration and sources, positive-months streak, recurring payments detected across three months, possible duplicate charges within two days.
- Budgets: budget used, categories over limit, unbudgeted spending, budget pace against the calendar.
- Debt and assets: net worth, debt-to-assets, runway, emergency cover, portfolio return, bills due in the next 14 days.
- Habits: uncategorised entries, round-number payments, merchant variety, entries logged, busiest logging day.
- Whole page can be copied as text for a review or a chat with an adviser.

### Shell
- Two new sections in the sidebar with their own headlines; version 1.2.0.

### Tests
- 49 data-layer tests now: parsers and migration, calculators (formula spot-checks plus a blank-input safety sweep) and insights (duplicates, recurring detection, budget pace, net worth, empty vault).

## 1.1.0 — full release

First complete release. Everything below runs locally with no network access.

### Ledger
- Transactions now carry a real ISO date, account and optional note; the hardcoded `09 Oct 2026` / `08 Oct 2026` dates are gone.
- Add, edit and delete any transaction from the ledger or the dashboard (row click opens the editor).
- Filter by type, category and account, plus free-text search; per-view totals for entries, income, spend and net.
- CSV export of the visible month.
- Bank/UPI SMS reader now parses amount, direction, date (numeric and named months), account suffix and merchant, and pre-fills the editor for review instead of saving blind.

### Month scope
- New month navigator in the header. Dashboard, ledger, budgets and reports all follow the selected month, with a one-tap return to the current month and an income/spend summary for the period.

### Budgets
- Editable per-category monthly envelopes with spent/limit bars, remaining and over-budget states.
- Detects unbudgeted spending and lets you set a limit inline.
- One-tap 50/30/20 budget fill from the month's income.
- Category manager: add categories with colour and group, remove them, with presets for needs/wants/savings/income.

### Investments
- Real holdings model (asset class, invested, current value) with portfolio totals, unrealised gain, absolute return and allocation bars. Replaces the previous placeholder page.

### Reports
- Monthly report: income/spending, six-month income-vs-spend chart, net saved, net worth, portfolio return, category breakdown against budgets, balance sheet and transaction notes.
- Print/save-as-PDF and CSV export (Pro); the summary stays free.

### App shell
- Ten-section navigation including the new Reports page; month-aware page headers.
- Settings sheet with editable display name, theme, low-end mode, vault stats, backup export and lock-now.
- Version shown in the UI is read from `package.json` instead of a hardcoded `v1.0`.

### Data & reliability
- Validated persistence layer: stored payloads are checked field by field, then migrated into the current typed model. Legacy numeric ids and human dates are upgraded on load.
- Categories, budgets, holdings and settings now persist inside the encrypted vault alongside transactions, accounts and mandates.
- Backups export and restore the full data set, including the new fields.

### Fixes
- Savings rate and category totals were computed over the whole ledger regardless of the selected month; they are now month-scoped.
- Category colours no longer fall back to grey for anything outside five hardcoded names.
- Bills showed raw ISO dates; they now show readable dates and can be removed.
- Accounts can be removed from the health page.
- Dark report header, empty donut and print layout no longer leak placeholder styling.
- SMS merchant parsing no longer swallows the rest of the alert: `Rs.450 at Swiggy on 09 Oct 2026 from a/c XX1234` now saves `Swiggy` instead of the whole sentence, credits resolve the sender (`from ACME CORP`), and UPI handles keep the VPA.
- An account with an unknown tone, or a holding with an unrecognised asset class, is kept and normalised instead of being dropped on load.

### Tests
- `npm test` runs 27 data-layer tests on Node's built-in test runner (no new dependencies): money/percent formatting, date migration, month and category totals, 50/30/20 grouping, balance-sheet maths, CSV escaping, SMS parsing and the full parse → serialise round trip.

## 1.0.0
- Initial local-first release: PIN/encrypted vault, manual ledger, 50/30/20 view, tax estimate, health score, XIRR/FIRE, debt planner, licensing and paywall.

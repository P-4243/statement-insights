# Implementation plan

This plan turns the product problem into a small, privacy-preserving browser app. Build domain and evaluation foundations first so parsing errors cannot silently flow into categories or forecasts.

## Phases and exit criteria

### 1. Domain model and synthetic evaluation fixtures

- Define the normalized INR transaction model, source provenance, warning codes, category taxonomy, and recurring/forecast result shapes.
- Define a deterministic seedable sample generator with synthetic-only names and handles. Produce paired PDF/CSV fixtures, a separate ground-truth manifest, a compact one-click demo fixture, and longer histories for forecast evaluation.
- Establish grouped, category-stratified evaluation folds before tuning category rules. Keep merchants/templates and near-duplicate test cases in one fold; reserve a final holdout.
- **Exit:** fixture generation is reproducible; labels and totals validate; evaluation excludes all label and test-tag columns from categorization inputs.

### 2. Parser and import review

- Build the parser registry, CSV adapter, and text-PDF adapter behind the same interface.
- Normalize dates, debit/credit direction, paise amounts, references, raw descriptions, and page/row provenance.
- Add a review screen with totals, warnings, and a way to remove or correct ambiguous rows before analysis.
- Test the Markdown-named CSV by content, PDF wrapped rows and references, repeated page-2 headers, missing page-3 header, grouped rupee amounts, blank versus zero columns, duplicate rows, and malformed input.
- **Exit:** field-level extraction metrics are reported for every supplied fixture; ambiguous rows produce review warnings rather than silent guesses; opening/closing and debit/credit totals reconcile where available.

### 3. Explainable categorization

- Implement normalization and deterministic merchant/category rules, starting with high-confidence patterns in the samples.
- Show category, confidence/review state, and a brief reason. Allow a session-only user correction.
- Evaluate on grouped development folds, tune only against training folds, then report once on the untouched holdout.
- **Exit:** publish per-category precision, recall, F1, macro-F1, confusion matrix, support, coverage, and manual correction rate. Proposed baseline target: macro-F1 at least 0.85 with coverage reported beside it.

### 4. Recurring charges and spending trends

- Aggregate debit spending by calendar month and category; keep credits separate from expenses.
- Detect candidate recurrence from merchant/description identity, monthly spacing, amount tolerance, and duplicate exclusion. Distinguish likely subscriptions from possible recurring bills.
- Show the evidence for each candidate: observed dates, amounts, cadence, and confidence.
- **Exit:** sample known monthly charges appear; same-day duplicate/near-duplicate cases do not become extra recurrence evidence; monthly category totals reconcile with source transactions.

### 5. Short-history forecast and backtest

- Implement a transparent forecast: median amount for expected recurring charges plus a recent-weighted category baseline for other spending, using at most three complete months and avoiding double counting.
- Show the months and method used, a variation-based range, and a low-confidence or insufficient-history state.
- Run rolling-origin backtests using only earlier months at each cutoff. Compare MAE, WAPE, signed bias, and recurring-charge amount error against last-month and unweighted-mean baselines. Keep the latest eligible month untouched until final evaluation.
- **Exit:** report the number of forecast cutoffs. Do not claim accuracy from the current three-month dataset alone; generate longer synthetic histories for a meaningful offline evaluation.

### 6. One-click demo, privacy, and release check

- Add a prominent **Try sample data** button that loads the bundled normalized synthetic fixture directly into the dashboard, labels it as sample data, and has an obvious reset path.
- Keep upload processing and analysis local; default to in-memory state. Cache only static app assets and synthetic sample fixtures if offline caching is enabled.
- Verify the app can be loaded and then used with network disabled, that reset clears the active import, and that no statement content appears in requests, logs, browser storage, or telemetry.
- **Exit:** judges can reach a useful populated dashboard in one click; upload, review, sample, and reset flows work without a server-side data path.

## Trade-offs and alternatives

- **React, TypeScript, and Vite:** Selected for typed boundaries and a static client build. A full-stack framework with server rendering is rejected because it adds server surfaces without helping the private processing requirement.
- **PDF.js geometry plus a CSV parser:** Selected to handle text-based statement tables and standard CSV quoting locally. OCR for scanned PDFs is deferred because it adds complexity and may misread financial digits; unsupported scans should be identified clearly.
- **Rules before ML:** Selected because the available labels are synthetic and limited, while rule reasons can be shown to users. A classifier may be revisited only with broader representative labels and a separate privacy and quality review.
- **Short weighted baseline with uncertainty:** Selected because two or three months cannot support a reliable seasonal or long-horizon model. ARIMA, neural models, and aggressive trend lines are rejected as false precision at this history length.
- **Session-only imports:** Selected to avoid retaining sensitive statement data on shared devices. IndexedDB persistence and cloud sync are out of scope until users have an explicit retention and deletion model.
- **Bundled normalized demo:** Selected for the one-click judging path. Raw PDF/CSV samples remain useful for parser testing, but requiring every judge to find and upload a file would slow evaluation.

## Main risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Wrapped PDF rows, wrapped references, and headers that repeat inconsistently can shift transaction fields. | Reconstruct from page coordinates, retain provenance, validate totals, and surface ambiguous rows for review. |
| Date, amount grouping, and blank-versus-zero debit/credit conventions vary. | Use explicit format adapters, validate parsed values, and ask for review instead of guessing. |
| Narration patterns and UPI details vary or omit merchant identifiers. | Preserve raw text, use confidence-scored aliases, separate subscription from bill recurrence, and allow corrections. |
| A tiny synthetic test set can overstate category or forecast quality. | Group holdouts by merchant/template, publish support and coverage, add seeded longer histories, and compare simple baselines. |
| Browser-only data handling can be weakened by caching or third-party tools. | Avoid analytics, default to memory, restrict network origins, cache only static/sample assets, and audit offline behavior. |
| Two or three months produce unstable forecasts. | Show ranges and low confidence, avoid seasonal claims, and state when there is not enough history. |

## Delivery order

The first usable milestone is a one-click demo with the canonical synthetic fixture and visible category, recurring, and forecast explanations. The next milestone adds reliable PDF/CSV import with review; quality gates and a documented backtest follow before expanding format coverage.

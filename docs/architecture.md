# Architecture

## Design goals

- Keep statement contents and derived transactions on the user's device. There is no application backend, upload endpoint, telemetry, or cloud storage.
- Normalize PDF and CSV inputs to one transaction model so downstream categorization and analysis do not depend on a bank's visual format.
- Make uncertain extraction and categorization visible and correctable. Never silently turn a malformed row into a confident insight.
- Favor deterministic, explainable rules over a model trained on the small synthetic fixture.

## Browser stack

| Area | Choice | Reason |
| --- | --- | --- |
| UI and build | React + TypeScript + Vite | Typed domain boundaries, fast local development, and a static client bundle. |
| PDF extraction | `pdfjs-dist` with its bundled worker | Extract selectable text and coordinates locally; keep page geometry for wrapped table rows. Scanned-image OCR is not in the first release. |
| CSV parsing | Papa Parse | Quoted-field-aware CSV parsing, header handling, and large-file worker support. Detect CSV content even when a synthetic CSV fixture has a `.md` suffix. |
| Validation | Zod or equivalent runtime schemas | Validate normalized values at the parser boundary, not only at compile time. |
| Charts | Recharts | Build monthly category and recurring-charge views from local aggregates. |
| Tests | Vitest for domain/parser tests; Playwright for browser flows | Exercise parsers, metrics, offline behavior, and the one-click demo without a server-side data path. |
| Hosting | Static HTTPS hosting | Serve the app shell and public synthetic fixtures only. No statement content is sent to the host. |

Bundle all parser and chart dependencies with the app. A restrictive Content Security Policy should limit scripts and connections to the app's own origin; do not add analytics or error-reporting SDKs that could collect statement data. Keep uploaded transactions in memory for the first release and clear them when the user resets or closes the page. A service worker may cache the app shell and synthetic demo assets, but must never cache user-uploaded files or transaction records.

## Suggested folder structure

```text
src/
  app/                 # React entry point, routes, app shell, privacy copy
  domain/
    transaction.ts     # Transaction, category, money and provenance types
    normalize.ts       # Date, amount, narration and merchant normalization
    categories.ts      # Category taxonomy and rule definitions
  features/
    upload/            # File picker, format detection, preview and row warnings
    review/            # Transaction table, category corrections, reset action
    dashboard/         # Monthly trends, subscriptions, forecast and explanations
    sample-data/       # One-click sample loading and sample-data banner
  parsers/
    types.ts           # Parser interface and parse result types
    registry.ts        # File sniffing and parser selection
    csv/               # CSV schema and row parser
    pdf/               # PDF.js extraction and table reconstruction
  analysis/
    categorize.ts      # Deterministic category rules and confidence
    recurring.ts       # Recurring-charge grouping and confidence
    forecast.ts        # Short-history expense estimate and backtest metrics
  fixtures/           # Runtime-safe synthetic demo JSON, with no test labels
  workers/             # Worker entry points only if profiling requires them
scripts/
  generate-samples.ts  # Seeded developer-only synthetic fixture generator
  evaluate.ts          # Held-out category and rolling-origin forecast evaluation
statement-samples/    # Human-readable synthetic input samples
  tests/
    unit/              # Domain, parser, categorization and metric tests
    browser/           # Upload, demo, reset and offline user flows
docs/                  # Product, format and architecture documentation
```

Keep test-only ground-truth labels out of `src/fixtures` and the production analysis path. The demo fixture can contain final normalized transactions and visible categories, but no `Category_Ground_Truth` or `Test_Case_Tag` fields.

## Core transaction model

Use integer paise for all amounts to avoid floating-point rounding. Dates are ISO calendar dates without time-zone conversion. Preserve the original narration and provenance so a user can trace a result back to the statement.

```ts
type Transaction = {
  id: string;
  date: string;                 // ISO YYYY-MM-DD
  valueDate?: string;
  description: string;          // Original statement narration
  merchant?: string;            // Normalized display name, when identifiable
  reference?: string;
  direction: "debit" | "credit";
  amountPaise: number;          // Positive integer; direction is separate
  balancePaise?: number;
  currency: "INR";
  category: string;              // Taxonomy value or "uncategorized"
  categoryConfidence?: number;  // 0..1, rule confidence rather than probability
  categoryReason?: string;      // Short, user-readable matched rule
  recurringGroupId?: string;
  source: {
    fileName: string;
    format: "pdf" | "csv";
    page?: number;
    row?: number;
  };
};
```

`id` should be stable within the imported file, derived from source position and normalized transaction fields, not from account identity. Keep PDF/CSV-specific labels in parser-only types, not in the shared transaction. Do not add account number or address to the model.

## Parser boundary

```ts
type ParseWarning = {
  code: string;
  message: string;
  page?: number;
  row?: number;
};

type ParseResult = {
  transactions: Transaction[];
  warnings: ParseWarning[];
  statementRange?: { start: string; end: string };
};

interface StatementParser {
  canParse(file: File): Promise<boolean>;
  parse(file: File, options?: { signal?: AbortSignal }): Promise<ParseResult>;
}
```

The registry should use file extension, MIME type, and a small content/header sniff; extensions alone are not enough because the synthetic CSV data is stored in a Markdown-named file. A parser returns normalized transactions plus explicit warnings. Validation failures should identify the affected row/page and allow a user to discard or correct it. A review step displays the extracted rows and totals before insights are treated as final.

### CSV adapter

Use a CSV-aware parser, map recognized headers, and validate required fields. Accept the fixture's `Date`, `Value_Date`, `Description`, `Reference_No`, `Debit`, `Credit`, and `Balance` columns; ignore `Category_Ground_Truth` and `Test_Case_Tag` in normal imports. Parse ISO dates, ungrouped decimal amounts, and explicit zeroes. If future CSVs have Indian grouping, quoted values, alternate headers, or ambiguous date formats, warn or ask for a mapping instead of guessing. Do not infer category from test-only fields.

### PDF adapter

Use PDF.js text items with their x/y coordinates and page numbers. Identify the transaction header and column regions, then group text by visual row and column; continuation text below a date belongs to the preceding row unless it aligns with a new date. Recognize page 2's repeated column header and page 3's headerless continuation. Parse `DD-MM-YYYY`, Indian-grouped rupee values such as `1,15,000.00`, and blank debit/credit cells. Use narration codes as a direction cross-check, not as the primary debit/credit signal. If row alignment, date, or amount is ambiguous, emit a warning and leave the row for review. The first release supports text-based PDFs like the sample, not scanned statements requiring OCR.

## Categorization

Use a local, deterministic rules engine with a small editable alias dictionary:

1. Normalize case, whitespace, Unicode, UPI/reference tokens, and known bank/payment prefixes while retaining the original narration.
2. Match explicit merchant aliases and strong keywords to a category (for example, known food delivery or utility billers).
3. Apply broader description rules for POS, subscriptions, travel, rent, utilities, and income.
4. Return `uncategorized` with a low-confidence reason when evidence is weak; allow the user to choose a category and see which rule matched.

Rules must not read the labeled dataset's `Category_Ground_Truth` or `Test_Case_Tag`. Keep user corrections in session state only in the first release. A machine-learning classifier is rejected initially: the labeled sample is small and synthetic, merchant patterns are easy to memorize, and model output is harder to explain or validate.

### Measuring category quality

Create a versioned evaluation split before tuning rules. Group rows by merchant family or description template and related `Test_Case_Tag` so near-duplicates and same-merchant variants cannot appear on both sides. Use grouped, category-stratified folds for development and reserve a final grouped holdout for one-time reporting. If a category is too small to stratify, report it separately rather than leaking examples across folds. Fit or tune alias rules only on training folds. Use `Category_Ground_Truth` only as the evaluation target and `Test_Case_Tag` only for slice analysis.

Report per-category precision, recall, F1, macro-F1, confusion matrix, and coverage (share assigned above the confidence threshold); include the number of examples per category. A proposed initial target is macro-F1 >= 0.85 with coverage reported alongside it so an engine cannot appear accurate by abstaining on most rows. Also record manual correction rate in usability sessions. The current synthetic data is small and should be treated as a fixture, not evidence of production accuracy.

## Recurring-charge detection

Group debit transactions by normalized merchant plus stable description/reference hints, not by amount alone. Exclude opening balances, credits, same-day duplicates, and rows with conflicting merchants. Detect monthly candidates when there are at least two occurrences roughly 25-35 days apart and amounts are reasonably consistent; mark three or more aligned occurrences as stronger evidence. Use an amount tolerance (for example, within 20% for fixed subscriptions and a looser band for variable bills) and expose cadence, dates, observed amounts, and confidence as the explanation. Distinguish “likely subscription” from “possible recurring bill”; a variable utility payment can recur without being a subscription. With only two observations, show a candidate rather than asserting certainty.

## Short-history forecast

Do not use machine learning, long-term trend lines, or seasonal claims with only two or three months. Forecast next-month debits using an explainable two-part estimate:

- **Recurring part:** For each likely charge due next month, use the median observed amount (last amount can be shown as context). For variable recurring bills, use the median and a wider range.
- **Other spending:** For each category, total complete historical months after removing transactions assigned to recurring groups. Use a recent-weighted mean of up to three complete months (weights 0.5 newest, 0.3 previous, 0.2 oldest; renormalize weights when fewer months exist).
- **Total:** Add recurring and other-spending estimates, show the contributing months and rule, and display a low-confidence range based on observed monthly variation. Do not double-count recurring transactions.

Exclude partial months from the primary baseline. With fewer than two complete months, show actual-to-date spending and a clear “not enough history” state instead of a precise forecast. Mark every estimate as directional and non-advisory.

### Forecast backtest

Use rolling-origin evaluation: at each cutoff with at least two complete prior months, compute the forecast using only those months and compare it with the next complete month. Report total and per-category MAE, WAPE, signed bias, recurring-charge amount error, and the number of evaluated cutoffs. Compare against simple baselines (last complete month and unweighted historical mean). Keep the newest eligible month as a final untouched check. The supplied 3-month dataset yields at most one useful next-month test, so it cannot validate forecast quality; the seeded generator should also create longer synthetic histories for backtesting, while the product method remains explicitly designed for short user histories.

## Sample-data experience and generation

The landing screen has a prominent **Try sample data** button. One click loads a bundled, already-normalized synthetic fixture into the dashboard, labels the view “Sample data,” and shows spending, recurring candidates, and a forecast immediately. A reset action returns to upload. Bundle the fixture with the static app so it works offline after the app shell is loaded; do not silently mix sample and uploaded transactions. The upload route remains available for judges who want to try the parsers.

A developer-only, deterministic TypeScript script (`scripts/generate-samples.ts`) should accept a seed, month count, and output directory. It should generate synthetic merchants, fake UPI handles/references, categories, recurring schedules, duplicate/near-duplicate cases, date and amount variants, and both normal and edge-case descriptions. Emit paired CSV-like data and a text-based PDF, plus a separate ground-truth manifest containing categories, recurrence truth, and test-case tags. Keep the generator's seed and generated outputs reproducible; never seed it with real statements or personal details. Validate balance continuity, debit/credit totals, date ranges, and label/schema consistency before accepting output. Generate a sanitized, pre-normalized demo fixture from the same source, stripping test labels. Keep 3-month demo samples small and realistic, and provide 12+ month synthetic histories for rolling backtests. Generation runs during development, never on uploaded user files and never on a server.

## Architecture diagram

```mermaid
flowchart TD
  U[User in browser] --> UI[React + TypeScript app]
  UI -->|Select PDF or CSV| REG[File sniff and parser registry]
  REG --> PDF[PDF.js text and coordinate extraction]
  REG --> CSV[Papa Parse CSV adapter]
  PDF --> N[Normalize, validate, and warn]
  CSV --> N
  N --> REV[Transaction review and corrections]
  REV --> CAT[Local explainable category rules]
  CAT --> R[Recurring-charge detector]
  R --> F[Short-history forecast]
  CAT --> DASH[Local dashboard and monthly trends]
  R --> DASH
  F --> DASH
  UI -->|One click| SAMPLE[Bundled synthetic demo fixture]
  SAMPLE --> DASH
  GEN[Seeded developer sample generator] --> RAW[PDF, CSV, and ground-truth fixtures]
  RAW --> EVAL[Grouped category holdout and rolling forecast evaluation]
  EVAL -. rules and thresholds only .-> CAT
  UI -. no statement network path .-> STATIC[Static app assets only]
```

## Trade-offs and rejected alternatives

| Decision | Trade-off | Alternative rejected |
| --- | --- | --- |
| Browser-only static app | Parsing varies by browser and large files use device memory; in return statement data never needs a server. | Server-side PDF conversion or hosted analytics, which would send financial data off-device. |
| Text extraction first | Cannot parse scanned-image PDFs; avoids OCR mistakes and large models for the initial scope. | OCR for every PDF, which adds bundle size, latency, and uncertain numeric accuracy. |
| Deterministic category rules | May need alias maintenance and can abstain on unknown merchants; each result is inspectable and reproducible. | Cloud or locally trained ML, which is difficult to justify with a tiny synthetic label set and less transparent. |
| Weighted short-history baseline | Simple and explainable but not seasonal and often low confidence. | ARIMA/neural forecasting or long-horizon trend extrapolation, which overfits two or three observations. |
| In-memory session data | Reload loses a user's import; reduces persistence and cleanup risk. | IndexedDB/local storage of real statements, which adds retention, deletion, and shared-device privacy concerns. |
| Bundled pre-normalized sample | Demo opens instantly; it does not by itself exercise raw-file parsing. | Requiring a judge to locate and upload a sample file, which breaks the one-click experience. Keep raw samples as a separate parser test route. |

## Main risks and controls

- **Wrong PDF row association:** Coordinates, wrapped descriptions, and changing page headers can corrupt amounts. Use geometry-aware grouping, row-level warnings, reconciliation checks, and user review.
- **Format ambiguity:** Date and number conventions differ. Require confidence or a user mapping when parsing is uncertain; test blank versus zero debit/credit cells and Indian grouping.
- **Weak merchant identity:** Narrations may omit UPI handles or vary between bank, payment rail, and merchant names. Preserve raw narration, explain matched aliases, and expose recurring confidence.
- **Misleading quality claims:** Small synthetic labels and few forecast cutoffs can overstate performance. Keep grouped holdouts, report support and coverage, and expand synthetic backtest horizons without claiming they represent all banks.
- **Browser privacy regressions:** A future dependency or service worker could transmit or persist user data. Audit network requests, use strict CSP, cache only app/sample assets, and test with network disabled after load.
- **Uncertain forecasts:** Two monthly observations do not establish a trend or seasonality. Show uncertainty, compare to naive baselines, and allow “not enough history.”

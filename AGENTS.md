# AGENTS.md

## Project summary

Statement Insights is a browser-only tool for Indian bank and UPI statements. Users can upload PDF or CSV statements, review normalized transactions, categorize spending, inspect monthly trends and recurring charges, and see a cautious next-month expense estimate. A one-click synthetic demo supports judging without a user's bank statement. No backend processes statements.

## Tech stack and runtime

- React + TypeScript + Vite; Node.js 24 for local development and CI.
- Vitest for unit tests, Playwright for browser tests, ESLint for linting, TypeScript for type checking.
- PDF.js and Papa Parse will be added with their parser features; keep these dependencies bundled and browser-local.

## Exact commands

Run these from the repository root:

| Task | Command |
| --- | --- |
| Install locked dependencies | `npm ci` |
| Start development server | `npm run dev` |
| Run unit tests | `npm test` |
| Run browser tests | `npm run test:e2e` |
| Install the Playwright Chromium runtime (once per machine) | `npx playwright install chromium` |
| Lint | `npm run lint` |
| Type check | `npm run typecheck` |
| Production build | `npm run build` |

Use `npm install` only when intentionally changing dependencies and updating `package-lock.json`; commit the lockfile with that change.

## Architecture and folder rules

Follow `docs/architecture.md`; keep the boundaries below:

- `src/app/`: app entry points, shell, navigation, and privacy copy. UI orchestration belongs here, not parsing or financial calculations.
- `src/domain/`: shared domain types and normalization primitives. Keep these independent of React and browser UI.
- `src/features/upload/`: file selection, format detection, preview, and parse warnings. Route files through parser interfaces.
- `src/features/review/`: user review, row correction/removal, and session-only category edits.
- `src/features/dashboard/`: monthly trends, recurring charges, forecast, and user-facing explanations. Consume analysis results; do not reimplement rules in components.
- `src/features/sample-data/`: one-click bundled synthetic fixture loading and sample/reset state.
- `src/parsers/`: parser contracts and registry. `src/parsers/csv/` handles CSV content/schema; `src/parsers/pdf/` handles PDF text geometry. Return normalized transactions plus explicit warnings.
- `src/analysis/`: categorization, recurrence, and forecasting as pure functions. No DOM, React, network, filesystem, storage, or hidden mutable state.
- `src/fixtures/`: runtime-safe synthetic fixtures only; never put ground-truth labels or test tags in production fixtures.
- `src/workers/`: worker entry points only when profiling or parser needs justify them.
- `scripts/`: developer-only deterministic sample generation and evaluation tools; never run against user uploads or on a server.
- `tests/unit/`: domain, parser, and analysis unit tests. `tests/browser/`: user-flow and privacy behavior tests.
- `statement-samples/`: synthetic human-readable examples only. Keep labels and evaluation manifests in test-only locations.
- `docs/`: product, format, architecture, setup, and evidence records.

## Data and privacy conventions

- Represent INR amounts as positive integer paise in `amountPaise`; use `direction` for debit/credit. Never use floating point for money calculations.
- Represent transaction dates as validated ISO calendar dates (`YYYY-MM-DD`), without implicit timezone conversion.
- Preserve the original description and source provenance. Do not add account numbers, addresses, or other unnecessary identity fields to normalized transactions.
- Do not make network calls containing statement files, descriptions, amounts, references, balances, derived transactions, or user corrections. No telemetry, cloud analytics, server-side parsing, or upload endpoint.
- Keep imported statements and analysis in memory by default. Do not persist user data in localStorage, IndexedDB, service-worker caches, logs, or crash reports.
- Never add real bank statements or real financial/customer data to the repository, tests, screenshots, fixtures, or commits. Only clearly synthetic samples may be committed. `private-statements/` remains ignored.
- Keep labels such as `Category_Ground_Truth` and `Test_Case_Tag` strictly in evaluation inputs; categorization must not read them.

## Model and reasoning-effort policy

Use the repository's configured GPT-6 Codex model by default; do not choose a smaller model for work where correctness or privacy is at risk. Set reasoning effort to:

- **Low** for mechanical boilerplate, formatting, and straightforward scaffolding.
- **Medium** for product features and routine implementation choices.
- **High** for architecture, financial-data correctness, privacy boundaries, and PDF/CSV parser edge cases.

Record model and effort for substantial AI-assisted stages in `docs/evidence/model-log.md`. Record the actual model/effort when exposed; say `not exposed` or `not recorded` rather than guessing. Never put statement contents, credentials, or personal data in the log.

## Commit prefixes

Use one of these prefixes, followed by a concise description: `understand:`, `plan:`, `setup:`, `build:`, `test:`, `debug:`, `review:`, `ship:`.

## Working principles

- Work the lifecycle: understand the request, plan, implement, verify the relevant checks, review the result, then report what changed and what remains.
- Write tests before changing behavior. For behavior changes, add or update the failing test first, then implement the smallest fix.
- Verify Codex's own checks yourself. Run the relevant commands in this repository and inspect their output; do not report a check as passing based only on generated code or an earlier tool's claim.

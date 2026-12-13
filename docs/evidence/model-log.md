# Model and reasoning log

This log records model/effort metadata and decision summaries for substantial AI-assisted work. It must never contain statement contents, account data, credentials, or customer information.

## Policy

- Default model: configured GPT-6 Codex model.
- Reasoning effort: low for boilerplate; medium for features; high for architecture, privacy, financial-data correctness, and parser edge cases.
- Record the actual model and effort when the environment exposes them. Use `not exposed` / `not recorded` when they cannot be verified; do not reconstruct them from assumptions.

## Earlier stages (retrospective)

| Stage | Evidence / result | Model | Reasoning effort |
| --- | --- | --- | --- |
| Repository initialization | Commit `277418c`; added Node/TypeScript `.gitignore`, README stub, and initialized `main`. | Not recorded in the session evidence. | Not recorded. |
| Statement format review | Commit `c85a476`; reviewed synthetic PDF and CSV-like sample, moved both under `statement-samples/`, documented their layouts and parsing challenges. | Not recorded in the session evidence. | Not recorded. |
| Problem statement | `docs/problem-statement.md` was drafted with scope, exclusions, risks, and measurable success criteria; it remains a local uncommitted file at this stage. | Not recorded in the session evidence. | Not recorded. |
| Architecture and plan | Commit `381a204`; documented browser-only architecture, parsers, domain model, evaluation, recurring detection, forecast, sample generation, trade-offs, and risks. | Not recorded in the session evidence. | Not recorded. |

## Current stage

| Stage | Model | Reasoning effort | Decision summary |
| --- | --- | --- | --- |
| Setup scaffold | GPT-6 Codex agent; exact runtime variant not exposed. | Not exposed by the session. | Target Node 24 to meet current Vite/Vitest requirements; preserve browser-only processing; add type contracts and CI checks before feature behavior. Verified unit tests, lint, typecheck, production build, and Playwright Chromium smoke test pass. |

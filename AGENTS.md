# Agent guide

This repository is a login-free Student Branch Vitality analytics site. The CSV never leaves the browser. GitHub Pages only hosts the static app.

## Read before changing behavior

- Product behavior: `docs/PRD.md`
- Formulas: `docs/calculations.md`
- Thresholds, dollar amounts, and header patterns: `src/config/defaults.ts`
- Implementation of those rules: `src/domain/`
- Chapter formulas: `docs/chapters.md`
- Chapter thresholds: `src/chapters/thresholds.ts`
- Chapter implementation: `src/chapters/`
- Brand: `DESIGN.md`

`INTENT.md` is a pointer, not the spec. If an older note disagrees with `docs/calculations.md`, follow `docs/calculations.md`.

When a formula changes, update the calculations document, `src/domain/`, and the Vitest tests in the same change. When a chapter formula changes, update `docs/chapters.md`, `src/chapters/`, and the chapter Vitest tests in the same change.

## Privacy

- Do not commit officer exports, personal email addresses, or rows copied from a real vitality or chapter report.
- Put local downloads in `exports/`. That folder is gitignored. Leave files there if present. Do not read them into sample data, docs, or screenshots.
- The public vitality fixture is `samples/sample-sb-vitality-report.csv`. The site loads the identical file from `public/`. Keep both copies the same. Addresses in that file stay on `@example.com`.
- The public chapter fixtures are `samples/sample-chapters-membership.csv` and `samples/sample-chapters-activity.txt`, also copied to `public/`. Keep each pair identical. Society codes, sections, and schools in those files stay fictional.
- Region and section views display the related region or section officer emails from the local CSV (with comma-separated clipboard copy); student-branch detail pages display that branch's officer/counselor emails alongside its section and region support contacts from the local CSV, while bulk tables never render personal emails.
- Do not add a backend, telemetry, or a font request to a third party.

## Product rules that are easy to break

- `R0` is Region 10. Routes use `/r10`.
- Blank member cells are missing, not zero (avoiding false dissolution warnings for newer or reactivated units). Blank event cells are treated as 0 reported events (reflecting units with no event records in the reporting system).
- Unreported events are displayed and are not part of the 4-event minimum.
- The annual-plan checkbox changes only the open cycle. Dissolution risk ignores the plan.
- Branch rebate and the section's $3 student portion are different amounts. Do not add them together.
- The Vite base is `/vitality/` in dev and production. Use `import.meta.env.BASE_URL` for assets. Router paths omit that prefix.
- Deep links depend on the script in `index.html` and on `public/404.html`.
- Section search and student-branch search are independent inputs and filter only their respective tables.
- Tables with >40 rows use row virtualization (`useVirtualRows`) for DOM performance so full MGA exports (3,900+ rows) render smoothly without main-thread freezes.
- Chapter routes are `/sbc`, `/sbc/r10`, and `/sbc/r10/:sectionSlug`. They do not read the vitality file. The society name and code come from the uploaded chapter file.
- Section-chapter qualifying members include Life Member, Life Senior, and Life Fellow. Student members do not count toward the 12. The grand total is not the requirement.
- A technical meeting is the vTools Tech column. The $200 allowance is only for a section chapter, including a joint section chapter, that meets both the member minimum and the meeting minimum.

## Commands

```bash
npm ci
npm test
npm run dev
```

Local site: `http://localhost:5173/vitality/`.

`npm run build` typechecks and writes `dist/`. Pushes to `main` run `.github/workflows/pages.yml`. Publishing also requires the repo Pages source to be GitHub Actions.

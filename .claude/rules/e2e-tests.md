---
paths:
  - "e2e/**/*.ts"
---

## E2E Selector Conventions

Use `getByTestId()` for structural elements (containers, lists, rows, nav, inputs, iframe, toggles). Use `getByRole()` or `getByText()` only for asserting user-visible copy — page headings, error messages, button labels.

Copy changes, ARIA refactors, and Tailwind churn must not break E2E tests. The `data-testid` is the stable contract between UI and test suite.

### Existing testids
- `sidebar-nav-overview`, `sidebar-nav-failures`, `sidebar-nav-trends`, `sidebar-nav-attachments` — the four project sections, in the navigation named `Project sections` in the project page header
- `sidebar-nav-defects`, `sidebar-nav-known-issues` (section Failures), `sidebar-nav-analytics`, `sidebar-nav-timeline` (section Trends) — the local navigation below it. All eight are defined in `ui/src/lib/projectNav.ts`; the `sidebar-` prefix is historical
- `project-overview`, `report-list`, `report-row` (with `data-report-id`)
- `icon-folder` (group row), `icon-file-text` (project row) on `/projects`; rows and the table have no testids
- `allure-iframe`, `view-toggle-playwright`, `view-toggle-allure`
- `runs-feed`, `run-row`, `run-row-toggle`, `run-suite-chips`, `run-suite-chips-more`, `run-suite-chip`, `run-suite-chip-shards`
- `run-failures`, `run-failure-grouping`, `run-failure-grouping-suite`, `run-failure-grouping-error`, `run-failure-group`, `run-failure-row`
- `run-page`, `run-page-summary` — the run page (`/runs/:groupId/:runKey`); its suites carry `id="suite-<project_id>"`
- `project-parent-link` — "Part of" parent link in the project page header

### Rules
- Prefer `await expect(locator).toBeVisible({ timeout })` over `waitForTimeout`
- Avoid `.first()` — use a unique testid or `.filter({ has: page.locator('[data-...="..."]') })`
- If the UI lacks a testid you need, add it in the same PR (additive, no behavior change)
- Renaming or deleting a testid is a breaking change — update all specs in the same PR
- Import `test` from `../fixtures/project` for populated projects, else from `../fixtures/auth`
- For a pipeline run, use `createRun` and `deleteRun` from `../fixtures/run` in `beforeAll` and `afterAll`; do not write a local setup helper

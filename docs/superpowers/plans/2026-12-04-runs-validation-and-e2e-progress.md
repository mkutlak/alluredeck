# Runs Page, Browser Validation and E2E: Progress

Plan: `docs/superpowers/plans/2026-12-04-runs-validation-and-e2e.md`
Spec: `docs/superpowers/specs/2026-09-17-alluredeck-navigation-overhaul-design.md`
Branch: `dev-v2`, worktree `.worktrees/dev-v2`. No push, no merge into `main`.

## Done

- 2026-12-04: the plan is written. The spec holds the three decisions of 2026-12-04. No code changed. The plan, the spec edit and this file are committed in `f05be10`.
- 2026-12-04: Task 1 (the registry as the only source) is done in `73aec12`. `origin/main` had no commit that `dev-v2` lacked, so step 1 merged nothing.

- 2026-12-04: Task 2 (runs page title, description and error state) is done. Its commit is the one titled `feat(ui): name the runs page Pipeline runs and show an error state with retry`.

- 2026-12-04: Task 3 (E2E stack, fixtures, repair of the three specs) is done. Its commit is the one titled `test(e2e): repair the specs for the new shell and add viewer and run fixtures`. See `E2E audit` and the Task log.

- 2026-12-04: Task 4 (navigation journeys) is done. Its commit is the one titled `test(e2e): cover the navigation journeys for administrator and viewer`. All 7 journeys passed on the first run; no UI defect.

- 2026-12-04: Task 5 (responsive layout and touch sizes) is done. Its commit is the one titled `fix(ui): keep pages inside the viewport and give touch controls a 44 pixel target`. The new spec found real defects at 320 pixels and on touch; all are fixed with classes on the owning components, plus one focus fix. See the Task log.

## Next

Resumed on 2026-12-04, in the evening.

- Phase B review (tasks 3 and 4, range `ea25db1..30efe0e`) is done. Two fixes are applied, see `Phase B fixes` in the Task log:
  - `createRun` now deletes its group and suite when it fails, and `deleteRun` deletes the group even when the suite delete throws.
  - Journey 1 now proves the branch filter: a second run on another branch, the exact `branch` value, and the one row of this run.
- Phase A review (tasks 1 and 2) is done: approved. Nine minor findings wait for the final review; they are in the ledger `.superpowers/sdd/2026-12-04-runs-validation-and-e2e/progress.md`.
- The stack `alluredeck-e2e` is running (UI on 7474, API on 5050).
- Phase C continues with task 6 (accessibility scan, keyboard and reduced motion).

## Decisions (Martin, 2026-12-04)

- No failure preview on the runs feed and no `Show all N failures` label. Task 2 adds only the title `Pipeline runs`, the description and a page error with `Retry`.
- `@axe-core/playwright` at the exact version `4.14.1`, as a development dependency of `e2e/` only.
- `mobileLabel` leaves the registry, with the two assertions that pin it.

## Open failures

- `e2e/tests/visual-regression.spec.ts`, test `report viewer`: fails on the screenshot (201698 pixels, ratio 0.22, tolerance 0.05). The other four tests of the file pass against the old baselines. Owner: Task 7 (`e2e:update-snapshots`).
- Carried from Plan 1: nobody looked at the new shell in a browser. Task 4 proved the navigation journeys in Chromium (7 passed). Task 5 proved the layout at 1024, 640 and 320 pixels and the touch sizes (6 passed). Still open: the accessibility and visual checks of Tasks 6 and 7.
- Docker on this machine (2026-12-04): containers on Docker's bridge network have no DNS, so `docker compose ... up --build` failed at `go mod download` (`lookup storage.googleapis.com on 192.168.15.5:53: ... connection refused`). Martin approved building on the host network through an UNCOMMITTED Compose override, `.superpowers/sdd/2026-12-04-runs-validation-and-e2e/compose-build-hostnet.yml`. It lives in the scratch folder and must never be committed. Start or rebuild all: `docker compose -p alluredeck-e2e -f docker/docker-compose.yml -f .superpowers/sdd/2026-12-04-runs-validation-and-e2e/compose-build-hostnet.yml up --build -d`. Rebuild only the UI: the same command with ` alluredeck-ui` at the end. Any other DNS or network failure in Docker: stop and report.

## Not checked when the plan was written

- ~~No E2E spec ran.~~ Settled by Task 3: the audit ran the whole suite once (see `E2E audit`).
- ~~That mise appends task arguments to the end of an inline `run` script.~~ Settled by Task 3 step 2: `mise run e2e:spec -- --list tests/runs-feed.spec.ts` listed the three tests of that file only.
- ~~That Playwright touch emulation makes `(pointer: coarse)` match.~~ Settled by Task 5: with `hasTouch: true` and `isMobile: true`, `matchMedia('(pointer: coarse)').matches` is true in Chromium. Test 4 asserts it first, and it failed on the sizes, not on this line.
- How many contrast pairs axe reports. Task 6 stops and asks above ten.
- ~~That the `h1` of each global page equals its registry title.~~ Settled by Task 1: all eight headings already equalled the registry title, so no test was edited for it.

## E2E audit

First run of `mise run e2e:spec` (the whole suite, original specs, stack `alluredeck-e2e`): 23 tests, 17 passed, 6 failed (3.1 min).

| Test | Failure | Cause |
|------|---------|-------|
| `dashboard-navigation` `dashboard shows project cards` | `getByRole('main').getByRole('button', { name: 'All' })` not found | Stale spec. The `All` toggle is gone; a standalone project is in the one table. |
| `dashboard-navigation` `navigate into project overview` | the same `All` button | Stale spec. |
| `dashboard-navigation` `navigate project tabs` | `sidebar-nav-analytics` not found in the navigation `Project sections` | Stale spec. The four sections are Overview, Failures, Trends, Attachments; Defects, Known issues, Analytics and Timeline sit in the local navigation. |
| `run-page` `a #suite- deep link lands on the run with that suite shown and focused` | `#suite-<id>` is `inactive`, not focused; the page rendered a failing-suite section (`run-failure-group`, "No failing tests listed for this suite") | Stale fixture, not the UI and not the spec. `fixtures/sample-results/result.json` does not match the Allure CLI name rule `<uuid>-result.json`; Allure 3.33.0 read 0 tests (`statistic.json` `{"total":0}`), so the API reported the suite as `status: failed`, `total: 0`, and the page correctly treated it as failing. Checked by uploading the same file as `<uuid>-result.json`: `{"total":1,"passed":1}`. Fix: the fixture file got the right name. The spec is not edited. |
| `visual-regression` `dashboard page` | the same `All` button | Stale spec. |
| `visual-regression` `report viewer` | 173126 pixels (ratio 0.19) differ, tolerance 0.05 | Pixel difference: the viewer chrome changed in the new shell. Baseline is renewed in Task 7. |

Expected from reading, but not seen: the `Runs` heading failures in `runs-feed.spec.ts` (lines 5 and 42) and `dashboard-navigation.spec.ts` (line 95) did not fail in the audit. The heading `Runs` matches `Pipeline runs` as a substring (`getByRole` name without `exact`), and the `runs-feed` tests were green. The headings were renamed anyway, as the brief says, so the specs name the real heading. `project overview` and `analytics page` of the visual spec passed against the old baselines (within 0.05).

After the repair (step 6): run 1 (`dashboard-navigation`, `runs-feed`, `run-page`, `duplicate-child-slug`, `playwright-upload`): 18 passed. Run 2 (`visual-regression`): 4 passed (`login page`, `dashboard page`, `project overview`, `analytics page`), 1 failed (`report viewer`, 201698 pixels, ratio 0.22).

## Task log

One entry per task: commits, test evidence, defects found.

### Task 1: the registry as the only source

- Commit: `73aec12` refactor(ui): read section names, account links and page titles from the route registry. 18 files, +191 -162.
- Step 1: `git fetch origin`, `git log --oneline dev-v2..origin/main | wc -l` gave 0. No merge.
- RED: `mise run ui:test -- src/lib/routeRegistry.test.ts` gave 4 failed, 49 passed (`getSectionRoutes`, `projectRoutePath`, `getAccountRoutes`, `isParentProject` are not functions).
- GREEN: the same file gave 53 passed; with `projectNav.test.ts` 58 passed. Full `mise run ui:test`: 180 files, 1153 tests passed. `mise run ui:typecheck` and `mise run ui:lint`: clean.
- `projectNav.test.ts`, `ProjectLayout.test.tsx` and `TopBar.test.tsx` pass without an edit. The only edits to an existing test are the two `mobileLabel` assertions in `routeRegistry.test.ts`, as the brief says.
- Greps of step 7: the parent check exists once (`routeRegistry.ts`); `mobileLabel`, `CONTEXTUAL_ROUTES`, `virtualSection`, `useProjectDisplay` appear nowhere; the only `useDocumentTitle` call with a literal is in `RunsFeedPage.tsx`.
- Notable: the headings of the eight pages already equalled their registry titles. `DashboardPage.tsx` and `PendingProposalsPage.tsx` have more than one `h1` (loading, MCP-disabled); all of them read the registry now. Prettier was run only on the four files that my edit left misformatted; `PendingProposalsPage.tsx`, `WebhooksPage.tsx`, `ProfilePage.tsx` and `UsersPage.tsx` were already not Prettier-clean and were left alone.

### Task 2: runs page title, description and error state

- Commit: `feat(ui): name the runs page Pipeline runs and show an error state with retry` (the SHA is in `git log`; a file cannot hold the SHA of its own commit).
- Changed: `RunsFeedPage.tsx` (title and document title from `ROUTES.runs.title`, `subtitle`, error branch before the empty branch when `isError && data === undefined`), `RecoveryState.tsx` (`role="alert"` when `onRetry` is set), `test/render.tsx` (optional `queryClient`), `RunsFeedPage.test.tsx` (3 new tests).
- RED: `mise run ui:test -- src/features/runs/__tests__/RunsFeedPage.test.tsx` gave 2 failed, 8 passed. Test 1: `Unable to find role="heading" and name "Pipeline runs"`. Test 2: `Unable to find role="alert"`, and the DOM showed `No runs found`. Test 3 (rows stay on a failed refresh) passed before the change; it is a guard for the change, as the brief says.
- GREEN: the same file gave 10 passed; `src/features/runs src/components/app` gave 66 files, 487 tests passed. Full `mise run ui:test`: 180 files, 1156 tests passed. `mise run ui:typecheck` and `mise run ui:lint`: clean.
- The only existing test edited: `RunsFeedPageA11y.test.tsx:98`, the assertion `document.title` is now `Pipeline runs — AllureDeck`. The test name still says `"Runs"`; it was not touched (permission covers one line).
- Notable: `RecoveryState` also serves `ProjectGuard` and `RouteAccessGate`. With `onRetry` set they now carry `role="alert"`; their tests pass unchanged.

### Task 3: E2E stack, fixtures and repair of the existing specs

- Commit: `test(e2e): repair the specs for the new shell and add viewer and run fixtures` (the SHA is in `git log`).
- Step 1: the stack build failed on Docker DNS, see Open failures. The controller started it with the host-network override; step 1 was not rerun by me.
- Step 2: `mise run e2e:spec -- --list tests/runs-feed.spec.ts` gave 3 tests, all from `runs-feed.spec.ts`. The task works as written; no change to the task definition.
- Step 3: see `E2E audit`.
- Step 4: the three specs are repaired as the brief says: three `All` clicks and their comment deleted, headings `Runs` renamed `Pipeline runs` (and the test title at `runs-feed.spec.ts:4`), the test `navigate project tabs` replaced by `move between the four project sections and keep the project header`. No assertion was weakened. `run-page.spec.ts` is not edited.
- Step 5: `credentials.ts` (viewer user), `auth.ts` (`signIn`, `viewerPage`), `run.ts` (`createRun`, `deleteRun`), `README.md` (task row, test ids, expand button, viewer, fixtures, file-name rule).
- Deviation from the brief: the two result files are named `<uuid>-result.json`, not `result.json`. `failing-results/b2c3d4e5-f6a7-8901-bcde-f12345678901-result.json` is the new file; `sample-results/result.json` was renamed (`git mv`) to `a1b2c3d4-e5f6-7890-abcd-ef1234567890-result.json`. With the name `result.json` the Allure CLI reads no test, so `failing-results` would show no `FAILING_TEST_NAME` for Tasks 4 to 6, and `run-page.spec.ts` fails (see `E2E audit`). The file content is as the brief says.
- Step 6: run 1: 18 passed. Run 2: `login page`, `dashboard page`, `project overview`, `analytics page` passed; `report viewer` failed on pixels. The brief expected four pixel failures; only one happened because the other three stay under the 0.05 tolerance. No baseline was changed.
- UI defects found: none. No `ui/` file changed.
- Notable: `tsc` over `e2e/` reports errors in `playwright-upload.spec.ts` (lines 80, 86, 89: `number` and `string | null` arguments). They existed before and were not touched. `e2e/` has no `@types/node`, so `process` and `node:*` also report errors for every file; the new files add nothing else.
- State: the stack `alluredeck-e2e` is left running (4 containers, UI on 7474, API on 5050).

### Task 4: navigation journeys

- Commit: `test(e2e): cover the navigation journeys for administrator and viewer` (the SHA is in `git log`). One new file, `e2e/tests/navigation-journeys.spec.ts`; no `ui/` file and no fixture changed.
- Run 1 (`mise run e2e:spec -- tests/navigation-journeys.spec.ts`): 7 passed (18.3 s). Final run after a small tidy of journey 4: 7 passed (18.9 s). Neighbours (`dashboard-navigation`, `runs-feed`): 9 passed.
- The seven journeys: runs feed filter, failure and history round trip; projects expand and child entry; report under the project header; bookmarked contextual pages; administrator global pages and account menu; viewer role pages; unknown page and unknown project.
- UI defects found: none.
- Differences from the brief: none in the product. `suiteLabel` is `<groupSlug>/<suiteSlug>` as the brief assumes. Spec details the brief did not state: the link `FAILING_TEST_NAME` is matched with `exact: true`, because the row also holds a link named `Allure report for <test>`; the account menu is asserted as exactly three `menuitem` elements with the three names (order not asserted); the API Keys step also asserts the URL `/settings/api-keys`; `beforeAll` sets a 90 s timeout because report generation can exceed the 30 s default.

### Phase B fixes

- Commit: `test(e2e): clean up a failed run fixture and prove the branch filter in journey 1` (the SHA is in `git log`). Files: `e2e/fixtures/run.ts`, `e2e/tests/navigation-journeys.spec.ts`. No `ui/` file changed.
- Fix 1 (`run.ts`): RED, a throwaway spec called `createRun` with a missing results folder and found the group and the suite left on the stack (1 failed). GREEN, the same spec passed after the fix (1 passed). The throwaway spec is deleted.
- Fix 2 (journey 1): `beforeAll` makes a second run on branch `e2e/other-<time>`; `afterAll` deletes both runs even if one delete fails. The test compares the decoded `branch` parameter with `run.branch`, and expects one `run-row` that holds the link to this run's page. The row has no test id for its run, so the link `/runs/<groupId>/<pipelineId>` names it.
- Journey 1 can fail: with the other run's branch in the URL check it failed at `toHaveURL`; with the other run's link in the row check it failed at `toHaveCount(1)` (received 0). Both were restored.
- Final run: `mise run e2e:spec -- tests/navigation-journeys.spec.ts tests/runs-feed.spec.ts tests/run-page.spec.ts` gave 12 passed (7 + 3 + 2).

### Task 5: responsive layout and touch sizes

- Commit: `fix(ui): keep pages inside the viewport and give touch controls a 44 pixel target` (the SHA is in `git log`). New file `e2e/tests/responsive.spec.ts` (6 tests); 13 files under `ui/src` changed, classes only, plus one focus handler.
- The spec: `no page scrolls sideways` at 1024 by 768, at 640 by 360 (device scale 2) and at 320 by 568 with touch; the drawer closes and returns focus; the section select replaces the tab row; touch controls are at least 44 by 44. The route `/reports/<id>` of the brief is `/projects/<suiteId>/reports/<id>`.
- Not in the brief: after the `h1` the sideways check waits for `networkidle` and for no `.animate-pulse` (the skeleton class). The first version measured at the heading, before the data came, and passed on five phone pages that overflow. On `compare` the skeletons were still there at `networkidle`, so both waits are needed.
- RED: `mise run e2e:spec -- tests/responsive.spec.ts` gave 3 failed, 3 passed.
  - Test 1 at 1024 and at 640: passed. On the phone it failed at `/projects`: the `h1` was `hidden`, because the three action buttons took the whole row and squeezed the title to nothing. That check is a hard one, so the routes after it were not measured in that run.
  - Test 2: failed at `toBeFocused`: focus was on the page body, not on `Toggle Sidebar`.
  - Test 3: passed.
  - Test 4: `(pointer: coarse)` was true; 24 soft failures. Width by height in pixels: `Toggle Sidebar` 22.8 by 28, `Search` 40 by 32, `Create new` 29.4 by 36, `Toggle theme` 29.4 by 36, `User menu` 29.4 by 36 (the top bar was too wide, so the buttons were squeezed), drawer `Runs` and `Projects` height 32, `Filter by branch` and `Filter by group` height 32, `run-row-toggle` 24 by 24, `Project section` height 36, `Project actions` 36 by 36, `sidebar-nav-defects` and `sidebar-nav-known-issues` height 38, `Expand <group>` 20 by 20, `Reorganize` height 36.
- Further phone failures of test 1, seen after each fix: `/admin` (the Rows per page select of the pagination in the Jobs card, 77 px too wide), then, once the spec waited for the data: `/projects/<group>`, `/projects/<suite>/defects`, `/attachments`, `/compare` and `/reports/<id>`. At 1024 and 640 no route overflowed.
- GREEN: `mise run e2e:spec -- tests/responsive.spec.ts tests/navigation-journeys.spec.ts` gave 13 passed (6 + 7), no warnings. `mise run ui:check`: typecheck and lint clean, 180 files, 1156 tests passed. No existing test was edited.
- Touch sizes, on the shared primitives, `pointer-coarse:` only (no change for a mouse): `button.tsx` base `min-h-11 min-w-11` (so `SidebarTrigger`, `Search`, `Create new`, the theme and user buttons, `Filter by group`, `Project actions`, `Reorganize` follow); `select.tsx` `SelectTrigger` `min-h-11`; `tabs-nav.tsx` tab `flex min-h-11 items-center` (centred, so the label does not sit at the top of a taller tab); `sidebar.tsx` `SidebarMenuButton` `min-h-11`; `RunRow.tsx` toggle `-m-3.5 p-3.5` (the 16 px column holds). `SidebarTrigger` needed no class of its own: the base class already wins over its `h-7 w-7`.
- Touch size not in the brief: the group chevron in `DashboardProjectRow.tsx` (`Expand <group>`, 20 by 20) gets `-m-3 p-3.5`, the same way as the run row toggle. Test 4 lists it.
- Sideways scroll, classes on the owner, each only where it overflowed; none applies above the `sm` breakpoint (640) except `flex-wrap` on a row that already fits:
  - `PageHeader.tsx`: the row wraps below `sm` and the actions may shrink and wrap (`max-sm:flex-wrap`, `flex-wrap`, `sm:shrink-0`). This fixed the squeezed `h1` of `/projects` and the same risk on every page with actions.
  - `TopBar.tsx`: below `sm` the `AllureDeck` word is `sr-only` (the link keeps its name) and the vertical separator is hidden, as the brief says for secondary text. With 44 pixel buttons the bar needs 293 of 288 pixels otherwise.
  - `ReportPagination.tsx` (`/admin` Jobs card, project overview): wraps below `sm`.
  - `FilterBar.tsx` (the `end` group: `/defects`, `/attachments`): `flex-wrap`.
  - `segmented.tsx` (`/compare`, report toolbar, run failures): `flex-wrap`.
  - `ReportViewerPage.tsx` toolbar and `PipelineRunCard.tsx` header button (the group page): `max-sm:flex-wrap`. The branch wraps at its hyphens, in full; no `truncate` was needed.
- UI defects found: (1) The drawer did not give focus back to `Toggle Sidebar`. Radix returns focus only to a `Sheet` trigger, and this sheet has none, because its button is in the top bar. `sidebar.tsx` now sets `onCloseAutoFocus` on the mobile `SheetContent`: it prevents the default and focuses `[data-sidebar="trigger"]`. The unit test of `AppSidebar` pinned only the `keepFocus` state, so Plan 1 passed with this gap. (2) The top bar at 320 pixels was too wide and squeezed its icon buttons to 22 to 29 pixels. (3) The page header squeezed its title to zero width when the actions did not fit. (4) Six pages scrolled sideways on a phone, see above.
- Scope calls, not in the brief (Martin can widen them): the buttons of `Segmented` (28 to 32 px), `SidebarMenuSubButton`, and the collapsed icon sidebar on a touch desktop are not enlarged. `Button` `variant="link"` also gets the 44 pixel minimum on touch, because the brief puts it on the base class. The `/admin` check only has something to catch when the stack holds more than one page of jobs (it does now).

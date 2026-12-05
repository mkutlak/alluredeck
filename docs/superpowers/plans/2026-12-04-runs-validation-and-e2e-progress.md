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

- 2026-12-04: Task 6 (accessibility scan, keyboard and reduced motion) is done. Its commit is the one titled `fix(ui): honour reduced motion and meet AA contrast, with an axe scan in both themes`. The scan found 7 failing colour pairs (light theme only), 3 kinds of name defect and one lost focus; all are fixed. See the Task log.

- 2026-12-04: Task 7 (baselines, screenshots and docs) is done in two commits: `test(e2e): renew the visual baselines for the new shell` and `docs: refresh screenshots and navigation docs`. The whole suite passes (46), the 30 documentation captures pass (27 images changed, 3 new), and the docs text is in line with the product. See the Task log.

- 2026-12-04: Task 8 (gate, review and handoff) is done. The gates pass, the whole-branch review says ready to merge (no Critical, no Important finding), and every acceptance criterion has evidence (see `Acceptance criteria`). Both plans are complete. `dev-v2` waits for Martin's merge.

- 2026-12-04: Task 9 (follow-up changes that Martin chose after the review) is done in six commits, `82d1aad` to `1dbea4b`: drawer focus goes to the page heading, the slug redirect keeps focus, `--primary` 51%, no `Go to Runs` link on the runs error state, `run-page.spec.ts` on the run fixture, the e2e rules file. The suite passes (49), baselines and screenshots are renewed. See the Task log.

- 2026-12-05: Task 10 (second opinion and two fixes) is done in two commits, `fefe09f` and `a9e4ca0`. A Gemini review of the screenshots and of the `ui/src` diff was verified finding by finding. Focus now stays on the target that a page focuses itself, and the mobile section selector has a label when no section matches. The gates and the suite pass (49). See the Task log.

## Next

- Martin merges `dev-v2` into `main` (one merge; a push to `main` releases). No agent merges or pushes.
- Before or after the merge, Martin decides the points under `Decisions waiting for Martin`.
- No stack is running (`alluredeck-e2e` and `alluredeck-docs` are removed; ports 7474 and 5050 are free).
- The scratch folder `.superpowers/sdd/2026-12-04-runs-validation-and-e2e/` (git-ignored) holds the ledger, briefs, reports and the two files for the DNS fault. Nothing in it is needed any more; it can be deleted.

## Decisions (Martin, 2026-12-04)

- No failure preview on the runs feed and no `Show all N failures` label. Task 2 adds only the title `Pipeline runs`, the description and a page error with `Retry`.
- `@axe-core/playwright` at the exact version `4.14.1`, as a development dependency of `e2e/` only.
- `mobileLabel` leaves the registry, with the two assertions that pin it.

## Open failures

- Settled on 2026-12-04, late evening: Docker's bridge network has DNS again (Martin fixed his Pi-hole). `mise run docs:screenshots` ran unchanged and passed (30 of 30 captures, exit 0); the committed screenshots are from that run (`de79e9f`). During the day, containers on the bridge network had no DNS (`getaddrinfo EAI_AGAIN registry.npmjs.org`), so every image build of this plan ran on the host network through an uncommitted Compose override, and Task 7 and Task 9 took the screenshots with a hand-run copy of the task; Martin had approved both. Neither file is needed any more.
- Task 6 left three known gaps outside its page list (the brief fixes the list; none is a failure of the spec):
  - `text-primary` text on a card is 4.46:1 (card 93%), a little under 4.5. No scanned page has it. One more step of `--primary` (51%) gives 4.6.
  - A sharded failing suite chip (`RunSuiteChip`, "across N shards") still has a name that does not contain its visible text (WCAG 2.5.3). The scan data has no sharded run. The unsharded chip is fixed.
  - Status badges (`STATUS_BADGE_CLASSES`) put the status colour on its own 15% tint; by the note in `RunSuiteChip` the red one is 3.75:1 by day. No scanned page shows one.
- Settled: "nobody looked at the new shell in a browser" (carried from Plan 1). Tasks 4 to 7 ran it in Chromium: 46 of 46 E2E tests, 30 of 30 documentation captures.
- The new specs (`navigation-journeys`, `responsive`, `accessibility`) do not run in CI: `.github/workflows/ci-e2e.yml` (lines 49 to 53) lists three specs by name. The plan did not ask for a CI change.
- Seen in the screenshots, not fixed: the Projects page says `3 projects` above six rows when a group is expanded; it counts the top-level entries. (The heading focus ring after a slug address is fixed in Task 9.)
- Not provable here (Task 9): whether a screen reader announces the new page after a drawer navigation. While the drawer closes, Radix keeps `aria-hidden` on the page content, and the heading takes focus inside it. It needs a session with a real screen reader. If it stays silent, move the focus after the drawer has unmounted.

## Acceptance criteria

Walked on 2026-12-04 at `7b828b9`, and the gates run again at `1dbea4b` after Task 9. E2E evidence is from `mise run e2e:test` (49 of 49 passed, Task 9); unit evidence from `mise run ui:check` (180 files, 1162 tests, Task 9).

| Criterion | Evidence | Met |
|-----------|----------|-----|
| Runs at `/`, title Pipeline runs | `runs-feed.spec.ts` `"/" shows the Pipeline runs heading and runs-feed root`; `RunsFeedPage.test.tsx` `names the page Pipeline runs and says what the feed shows` | yes |
| Projects active on all project routes; one active destination | `routeRegistry.test.ts` `keeps Projects active throughout project routes without overlapping global destinations` and `matches the run page and keeps Runs active`; journey 5 | yes |
| Every route has a correct title | Task 1 (the registry is the source of each `h1` and document title); the `h1` assertions of journeys 5 to 7 | yes |
| Breadcrumbs for two or more items, none for one; no label links elsewhere | the `BreadcrumbBar` and registry tests of Plan 1; journeys 2 and 5 | yes |
| Personal destinations only in the account menu; Administration only for administrators | journey 5 (three account menu items, every sidebar page) and journey 6 (the viewer sees no restricted destination and gets the role page by URL) | yes |
| Project context on every project route, with a return path | journey 3 (`a report opens under the project header and returns to the overview`) and journey 4 (bookmarked contextual pages) | yes |
| Four sections; current URLs valid | `dashboard-navigation.spec.ts` `move between the four project sections and keep the project header`; journey 4 (slug bookmark) | yes |
| No disclosure on a passing run; failing suites before a click | `RunRow.test.tsx` `gives a $name run no expand toggle` (passing, all-skipped), `summarises the run as $summary with chips $chips`, `is collapsed without fetching failures until toggled open, and toggles closed`; journey 1 | yes |
| No sideways scroll on desktop and mobile | `responsive.spec.ts` `no page scrolls sideways` at 1024 by 768, 640 by 360 and 320 by 568 | yes, for the routes the spec lists (it omits `/tests`, `/trace/:source`, `/builds/:id/defects`, `/admin/proposals`) |
| Keyboard reaches every navigation control | `accessibility.spec.ts` `keyboard: skip link, heading focus and collapsed sidebar` and `the search palette opens a project and moves focus to its heading` | yes |
| UI gate and navigation E2E pass | `mise run ui:check` exit 0 (coverage 78.27 / 77.78 / 72.52 / 79.56; floors 66 / 65 / 62 / 67), `mise run ui:build` exit 0; `mise run e2e:test` 49 of 49; all at `1dbea4b` | yes |
| Screenshots match the navigation model | 30 of 30 captures with `mise run docs:screenshots` itself, after the DNS fix (`de79e9f`; earlier `cd5a1ee`, hand-run copy); in Task 7 the implementer opened every image; the controller opened `runs-feed`, `dashboard`, the three mobile images, and after the retake `project-overview`, `project-overview-mobile` and `defects-list` | yes |

Partly met, outside the table: the plan's sentence on 44 pixel touch targets holds for the controls that `responsive.spec.ts` measures. `Segmented`, `SidebarMenuSubButton`, the collapsed icon sidebar, `Input` (36 px), `Checkbox` (16 px) and inline links are not enlarged.

## Decisions waiting for Martin

None blocks the merge. A change in `ui/` needs a fresh isolated stack, `mise run e2e:test`, and most likely new baselines and screenshots.

Settled by Martin on 2026-12-04 and done in Task 9: drawer focus (the page heading); the heading focus ring (the slug redirect keeps focus); `--primary` 51%; the `Go to Runs` link of the runs error state; `run-page.spec.ts` on the run fixture; `.claude/rules/e2e-tests.md`.

Still open:

1. Light theme colours. `--muted-foreground` went from 59% to 44% and now sits 3 points from `--fact` (41%). Still under 4.5:1: muted text on `--muted` (3.60), on `--accent` (3.03) and on the sidebar (4.19), status badges (about 3.75). None is a regression: `main` had 2.8:1 for muted text. `DESIGN.md` (untracked, main checkout) holds old values, now also for `primary` (51%).
2. Touch scope: the controls listed under `Acceptance criteria` are not enlarged. `Button` `variant="link"` now gets 44 px on touch; no such button exists today.
3. CI: add the new specs to the allowlist of `ci-e2e.yml`, or not. With two workers the empty-state test of `runs-feed` can race a spec that creates a run.
4. The runs error state: the `Go to Runs` link was removed there (a link to the same page with the same filters would do nothing). If the link should stay and carry the filters, it is the prop `hideRunsLink` of `RecoveryState`.
5. A screen reader session for the drawer navigation (see `Open failures`).
6. The Projects page count `3 projects` (see `Open failures`).
7. One suggestion that was taken out again: a line in `.claude/rules/e2e-tests.md` that tells agents to use `createRun` and `deleteRun` for a pipeline run.
8. Viewer pages (second opinion, 2026-12-05): six bands sit above the embedded trace and report viewers (top bar, breadcrumbs, project header, section tabs, return link, viewer toolbar), so the viewer starts about 340 px down. `main` had three bands. The spec asks for the header, the tabs and the return action there.
9. Settled on 2026-12-05 in Chromium (320 px, touch): after a section is chosen in the mobile selector, by tap and by keyboard, focus is on the page heading, as with the desktop tabs.
10. Small, new, not fixed: leaving Reorganize mode announces nothing (`DashboardHeader.tsx:46-52`); `?group=` on the Projects page is read once (no link in the app makes it); the breadcrumb `Artifacts / Attachments` repeats itself; the mobile section selector has an accessible name but no visible label.

## Parked minor findings

From the phase reviews and the whole-branch review. None makes a check fail.

- Registry: `routeRegistry.ts:486` has the literal `'Projects'`; `RunPage.tsx:76` says `Back to Runs` while `ReturnLink` says `Back to Pipeline runs`; `RecoveryState.tsx:28,31` holds literals; the order of `ROUTE_IDS` (line 5) sets the order of tabs and account menu items and has no comment; an always-true breadcrumb guard; `getSectionRoutes(section)[0] ?? ROUTES.projectIndex` twice; `ROUTE_TEST_IDS[route.id] ?? ''` fails silently for a new route; `projectRoutePath` replaces with a string, so `$&` in an id would be read as a pattern; no direct assertion on `contextual`.
- Runs page: `role="alert"` is tied to `onRetry`, so `ProjectGuard` gets it too; a test title in `RunsFeedPageA11y.test.tsx:96` still says `Runs`; `RunRow` has no test id that names its run, so journey 1 uses a CSS locator on the row's link; the `-m-3.5` hit area of the row toggle may overlap the second line when the row stacks.
- E2E fixtures: `auth.ts` lets a test ask for both `authenticatedPage` and `viewerPage`; `run.ts` never removes its temporary archive, loses the suite error when both deletes throw, and a hook timeout skips the cleanup of `createRun`; `settled.ts` waits on `networkidle` and on the Tailwind class `.animate-pulse`; with `workers: 2` (only when `CI` is set) the empty-state test of `runs-feed` races a spec that creates a run.
- E2E specs: journey 4 opens the compare bookmark twice; the `test.step` loops of journeys 5 to 7 stop at the first failing destination; the `/admin` sideways check only sees the pagination when there is more than one page of jobs; the axe scan covers 8 pages (not Failures, Trends, Webhooks, Users, the run page, the test history).
- Accessibility details: the name `Search Ctrl K` announces a shortcut on a phone; the sharded suite chip's name lacks its visible text (WCAG 2.5.3); Safari and Firefox on macOS do not focus a clicked button, so the search palette cannot return focus there; `sidebar.tsx` finds the trigger with a global `document.querySelector`; `--popover` and the orange badge ink changed without a failing pair in the scan.
- Unit tests: `SearchCommand.test.tsx` uses a fixed 50 ms wait; the new `GroupFilter` assertion sits inside an existing `it.each`.
- Task 9: `ProjectGuard` leaves `keepFocus` in the history entry, so Back to that entry gives the heading no focus; browser Back while the drawer is open, then Escape, leaves focus on `body`; the `dashboard` baseline depends on the data of the stack (the 5% tolerance hides it, and this existed before).
- Existing unit test edited in Task 9: `AppSidebar.test.tsx`, the case that pinned `keepFocus: true` for a destination chosen in the mobile drawer; it now asserts `false` on mobile and desktop, which is the behaviour Martin chose.
- Existing unit tests edited in Task 6, because the accessible names they assert changed by design: `TopBar.test.tsx` (2 cases), `GroupFilter.test.tsx` (3 cases extended).

## Not checked when the plan was written

- ~~No E2E spec ran.~~ Settled by Task 3: the audit ran the whole suite once (see `E2E audit`).
- ~~That mise appends task arguments to the end of an inline `run` script.~~ Settled by Task 3 step 2: `mise run e2e:spec -- --list tests/runs-feed.spec.ts` listed the three tests of that file only.
- ~~That Playwright touch emulation makes `(pointer: coarse)` match.~~ Settled by Task 5: with `hasTouch: true` and `isMobile: true`, `matchMedia('(pointer: coarse)').matches` is true in Chromium. Test 4 asserts it first, and it failed on the sizes, not on this line.
- ~~How many contrast pairs axe reports. Task 6 stops and asks above ten.~~ Settled by Task 6: 7 distinct failing pairs, all in the light theme, so no stop.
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

### Task 6: accessibility scan, keyboard and reduced motion

- Written before any fix. New dependency `@axe-core/playwright` 4.14.1 (`e2e/` only); `e2e/package-lock.json` gained two packages (`@axe-core/playwright`, `axe-core` 4.14.1) and no other version changed. New spec `e2e/tests/accessibility.spec.ts` (10 tests), shared wait `e2e/fixtures/settled.ts`.
- RED: `mise run e2e:spec -- tests/accessibility.spec.ts` gave 7 failed, 3 passed. Failed: five of the six scans of test 1 (all but the dark drawer scan), the keyboard test (Search does not get focus back after Escape), and the reduced-motion test (a false RED, see below). Passed: the navigation names, the search palette, the dark drawer scan.
- Violations of the first run (rule, theme, pages, target). No violation outside this list.
  - `color-contrast`, light only, 7 distinct pairs (fg on bg, ratio, need 4.5):
    1. `#777a8e` on `#dde1e9`, 3.23, 12 px: the sidebar group labels (`[data-sidebar="group-label"]`, class `text-sidebar-foreground/70`). Every page and the drawer.
    2. `#8c8fa1` on `#eff1f5`, 2.83: `text-muted-foreground` on the canvas. Page descriptions on `/`, `/settings/profile`, `/settings/api-keys`, `/no-such-page`; table heads, tabs, facts, pagination on `/projects` and the project pages.
    3. `#8c8fa1` on `#e6e9ef`, 2.63: `text-muted-foreground` on a card (two project pages).
    4. `#1f66f4` on `#eff1f5`, 4.35: `text-primary` links: `project-parent-link`, the report link `#1` (project page).
    5. `#eff1f5` on `#1f66f4`, 4.35: text of `bg-primary` buttons (`/projects`, `/settings/profile`, `/settings/api-keys`).
    6. `#d20f39` on `#e6e9ef`, 4.46: the failed-test count in the pipeline card (group page), class `text-[#d20f39]`.
    7. `#ffffff` on `#40a02b`, 3.34: the pass-rate badge on `/projects` (`getPassRateBadgeClass`, white text on green).
  - `label-content-name-mismatch`, both themes (WCAG 2.5.3, the visible text is not in the name):
    - `button[aria-label="Search"]` on every page (visible `Search...` and `Ctrl K`, name `Search`; at 320 px the text is hidden, so the drawer scan is clean).
    - `button[aria-label="Filter by group"]` on `/` (visible `All groups`).
    - `a[data-testid="run-suite-chip"]` on `/` (name `<suite>: 1 failed`, visible `<suite>` and `1`, which axe reads joined as `<suite>1`).
  - `button-name`, both themes, `/settings/profile`: the timezone combobox (`role="combobox"`, no `aria-label`; a combobox takes no name from its content).
  - `/admin` as the viewer: the sidebar group label and the page description (light, as above), the Search button (both themes).
- Not axe: after Escape the Search button has no focus (Radix returns focus only to a `DialogTrigger`; this dialog has none). The keyboard test failed there. Skip link, heading focus, collapsed-sidebar tooltip and User menu passed.
- Not axe: `html` has no reduced-motion rule: 0.5 s was the longest duration with the drawer open.

- GREEN: `mise run e2e:spec -- tests/accessibility.spec.ts tests/responsive.spec.ts tests/navigation-journeys.spec.ts` gave 23 passed (10 + 6 + 7), no warnings. `mise run ui:check`: typecheck and lint clean, 180 files, 1160 tests passed (4 new). The spec passed 10 of 10 alone and again with the two neighbours.
- The reduced-motion test was a false RED at first: `reducedMotion` is a context option, so `test.use({ reducedMotion })` is ignored by Playwright Test 1.61 (`matchMedia` stayed false, and the longest duration of 0.5 s was measured without any emulation). The spec now uses `test.use({ contextOptions: { reducedMotion: 'reduce' } })` and first asserts that `(prefers-reduced-motion: reduce)` matches. Real RED: with the CSS rule taken out and the UI rebuilt, the test failed on the duration (received 0.5, wanted at most 0.001). GREEN: with the rule, it passes.
- The scan is a gate that can fail: it found 7 colour pairs and 5 name and focus defects on the first run, see the list above.
- Fixes, each with its owner:
  - Reduced motion: `ui/src/index.css`, the media rule at the end, as the brief says.
  - Tokens, in `:root` of `ui/src/index.css` (light only; the dark theme had no contrast violation and is unchanged). Ratios are measured on the canvas `#eff1f5` unless said:

    | Token | Old | New | Ratio reached | Pairs fixed |
    |-------|-----|-----|---------------|-------------|
    | `--primary` | `220 91% 54%` | `220 91% 52%` | 4.67 (4.35 before) | 4 and 5 |
    | `--muted-foreground` | `231 10% 59%` | `231 10% 44%` | 4.86 on the canvas, 4.64 on a card (2.83 and 2.63 before) | 2 and 3 |
    | `--card` | `220 22% 92%` | `220 22% 93%` | red `#d20f39` text on a card 4.58 (4.46 before) | 6 |
    | `--popover` | `220 22% 92%` | `220 22% 93%` | kept equal to `--card`; no pair of it was scanned | none |

    The comment above `--fact` now says that muted-foreground is 4.9:1 and 4.6:1 (it said 2.8:1).
  - Not a token (no token exists for these two):
    - `ui/src/components/ui/sidebar.tsx`, `SidebarGroupLabel`: `text-sidebar-foreground/70` to `/90`: 3.23 to 4.92 on the sidebar. `/85` gives 4.43, so `/90` is the smallest 5 percent step. The dark theme changes a little with it.
    - `ui/src/lib/status-colors.ts`, `getPassRateBadgeClass`: the light text of the green badge goes from `text-white` (3.34) to the ink `#1e1e2e` that the dark theme already uses (4.91). The orange badge, which the scan did not meet, has the same defect (white on `#fe640b` is 2.98) and gets the same ink (5.5). The redundant `dark:text-[#1e1e2e]` is gone. No new colour.
  - Names and roles, each with a unit test written first (8 failed before, all pass now):
    - `TopBar.tsx`: `aria-label` is `Search <shortcut>` (`Search Ctrl K`, `Search ⌘K`), so the name holds the visible text. Test: `TopBar.test.tsx`, the existing shortcut test (2 cases) now asks for that name. This is the only existing unit test edited: its design changed, the name of the button.
    - `GroupFilter.tsx`: `aria-label` is `Filter by group: <visible label>`. Test: the existing `labels the trigger` cases (3) also ask for the name.
    - `RunSuiteChip.tsx`: a space between the suite name and the failed count (not drawn between flex items). Test: `keeps a space between the suite name and its failed count`.
    - `ProfilePage.tsx`: the timezone combobox gets `aria-label="Timezone"`. Test: `names the timezone combobox`.
    - Focus after the search palette: `SearchCommand.tsx` remembers the focused element when it opens and `CommandDialog` (`command.tsx`, new prop `onCloseAutoFocus`) gives focus back to it; a chosen result clears it, so the new page's heading keeps focus. Tests: `gives focus back to the control that was focused when it opened` (RED before), `leaves focus to the new page when a result is chosen` (guard, passed before).
- Spec edits outside the new file: `e2e/tests/responsive.spec.ts` uses the shared wait `waitUntilSettled` (`e2e/fixtures/settled.ts`), and its touch test names the Search button `Search Ctrl K` (the name changed, Linux Chromium in Docker).
- Differences from the brief: `reducedMotion` goes through `contextOptions`, see above. Test 1 is five tests (admin pages, `/admin` as the viewer, and the drawer at 320 pixels; each in two themes), because one test cannot use both `authenticatedPage` and `viewerPage`. Test 2 also asserts a minimum number of navigations (1 on `/`, 4 on `/defects`) so an empty list cannot pass. The brief's step 5 command lacks the Compose override; the constraints file wins.
- Concerns for Martin: (1) muted-foreground moved 15 points (59 to 44%), the smallest step for 4.5:1 on a card, so it now sits close to `--fact` (41%); the two kinds of secondary text hardly differ in the light theme. (2) The three gaps under `Open failures`. (3) DESIGN.md: `Control Blue Light`, the surface and the muted text carry old values. (4) The visual baselines change more than before; Task 7 renews them.

### Task 7: baselines, screenshots and docs

- Commit 1: `54a188c` test(e2e): renew the visual baselines for the new shell (the five PNG files only).
- Commit 2: `docs: refresh screenshots and navigation docs` (the SHA is in `git log`). Files: `e2e/docs/screenshots.spec.ts`, 30 files under `docs/screenshots/`, `README.md`, `docs/features.md`, `docs/defects.md`, `docs/user-management.md`, `e2e/README.md`, and this file.
- Step 1, run 1, `mise run e2e:spec` (whole suite): 45 passed, 1 failed. The one failure is the pixel comparison of `visual-regression` `report viewer` (201737 pixels, ratio 0.22). No other test failed. The other four baselines still matched within 0.05.
- Run 2, `mise run e2e:spec -- --update-snapshots=all tests/visual-regression.spec.ts`: 5 passed; all five PNG files were rewritten. Run 3, `mise run e2e:update-snapshots`: 46 passed; all five files belong to the user `mkutlak`. Run 4, `mise run e2e:test` (report upload): 46 passed (2.4 min).
- Renewed baselines (each `-chromium-linux.png`, each opened): `login-page` (the login card), `dashboard` (the new shell, `Projects` highlighted, the one table of four rows, `Reorganize`, `New project`), `project-overview` (breadcrumb, project name, summary chips, four sections with `Overview` current, report table), `analytics` (`Trends` current, local navigation `Analytics` and `Timeline`, KPI cards, two charts), `report-viewer` (project header, `Back to Overview`, viewer toolbar, masked frame). None shows an error, a loader or a skeleton.
- Step 2: `docker compose -p alluredeck-e2e -f docker/docker-compose.yml down -v` ran once. Containers, volumes and network are removed.
- Step 3: three tests in a `phone width` group at the end of `e2e/docs/screenshots.spec.ts` (viewport 390 by 844): `runs-feed-mobile.png`, `project-overview-mobile.png`, `navigation-mobile.png`.
- Step 4: `mise run docs:screenshots` failed twice on the DNS fault (see Open failures). The hand-run copy of the task passed: 30 passed (1.2 min), exit 0, the stack `alluredeck-docs` removed by the script, ports free. No locator had to change: all 27 old captures passed against the new UI without an edit.
- Screenshots changed (27): `admin-monitor`, `analytics-details`, `analytics-trends`, `api-keys`, `attachments`, `build-comparison`, `dashboard`, `defects-detail`, `defects-list`, `known-issues`, `login`, `pipeline-runs`, `project-actions-menu`, `project-overview`, `report-history`, `report-viewer`, `run-page`, `runs-feed`, `search`, `send-results`, `test-history`, `timeline`, `trace-viewer`, `user-management`, `user-profile`, `webhook-edit`, `webhooks-list`. Added (3): `runs-feed-mobile`, `project-overview-mobile`, `navigation-mobile`. `gopher_deck.png` is not generated and not touched. All 30 were opened: the new shell (groups Work, Integrations, Administration; `AllureDeck` in the top bar (the icon only on the phone captures); the footer `v0.51.1`), no loader, toast or error. The login page has no shell. `user-profile`, `api-keys` and the two dialogs have no highlighted sidebar item or a dimmed one, as designed.
- Every image link in `README.md` and `docs/*.md` points to a file that exists (33 links).
- Docs files edited: `README.md` (lines 19 and 25), `docs/features.md` (API Keys, Runs Feed, Projects Page, Project Hierarchy & Grouping, Project Overview, Analytics, Known Issues, Defects, Timeline, Attachments, Test History, Build Comparison, Pipeline Runs, Trace Viewer, Project Actions Menu, Navigation & UI, Branch management; the three mobile images), `docs/defects.md`, `docs/user-management.md`, `e2e/README.md` (specs and fixtures list, `@axe-core/playwright` 4.14.1, `update-snapshots=all`, `Pipeline runs`, the 390 by 844 captures). `CHANGELOG.md` and `.claude/rules/e2e-tests.md` are not edited.
- Seen in the images, not fixed (not in the brief): (1) the heading focus ring shows around the project name in 10 images and in 2 baselines (`project-overview`, `analytics`), because the captures open each page by address with no click; (2) the Defects page shows `Defect trends coming soon`, while `docs/features.md` and `docs/defects.md` (line 94) still describe a build trend chart, and this was true before the branch; (3) the Projects page says `3 projects` above six rows (it counts the top-level entries).
- UI defects found: none. No `ui/` file changed.

### Task 8: gate, review and handoff

- Step 1: `git fetch origin`; `origin/main` has 0 commits that `dev-v2` lacks. Nothing merged.
- Step 2, on `54a188c`: `mise run ui:check` exit 0 (180 files, 1160 tests; coverage statements 78.27, branches 77.78, functions 72.52, lines 79.56; floors 66, 65, 62, 67). `mise run ui:build` exit 0. `git diff --stat origin/main...dev-v2 -- api charts`: no output. The commits after `54a188c` change only docs, images and `e2e/docs/screenshots.spec.ts`.
- Step 3: see `Acceptance criteria`.
- Step 4: one whole-branch review (sonnet `code-reviewer`). It read the code of Plan 2 in full (`1bf6017..54a188c`, paths `ui`, `e2e`, `mise.toml`) and the stat of the whole branch; the code up to `1bf6017` had its own whole-branch review in Plan 1. Result: ready to merge, no Critical, no Important, five new minor findings (in `Parked minor findings` and `Open failures`). No fix wave. The review ran before the screenshots; the controller read the docs commit itself and checked its claims against the code.
- A check the reviewer asked for: with `RunsFeedPage.tsx` weakened to plain `isError`, the test `keeps the rows on screen when a later refresh of the feed fails` fails (1 failed, 9 passed), so it is a real guard. The line was restored.
- After the review: `7b828b9` docs: refresh screenshots and navigation docs; `2d83aa7` docs: say that the defect trend chart is a placeholder (two lines; the page shows `Defect trends coming soon`, on `main` too).
- Step 5: this file, `TRACKER.md` in the outer workspace, and the memory note are updated.
- Not done: no push, no merge.

### Task 9: follow-up changes after the review

Martin chose them in a question dialog on 2026-12-04. BASE `c7f1c95`.

- `82d1aad` fix(ui): move focus to the page heading after a drawer navigation and keep focus on a slug redirect. `AppSidebar` no longer sets `keepFocus` on drawer links; the drawer's `onCloseAutoFocus` gives focus to the trigger only when the path did not change. `ProjectGuard` adds `keepFocus: true` to the state of its redirect and keeps the state the location had. Spec lines 326 and 356 and one sentence of `docs/features.md` follow.
- `9d6fb9b` fix(ui): reach AA for primary text on a card and drop the Runs link from the runs error state. `--primary` 52% to 51% (4.59:1 on a card). `RecoveryState` has an optional prop `hideRunsLink`; only the runs feed sets it.
- `bbae0c1` test(e2e): use the run fixture in the run page spec and refresh the e2e rules. No assertion of `run-page.spec.ts` changed.
- `5892b6d` test(e2e): renew the visual baselines after the focus and colour changes (all five; `project-overview` and `analytics` no longer show the heading ring).
- `cd5a1ee` docs: retake the screenshots after the focus and colour changes (hand-run script, 30 of 30 captures).
- Review (one, scoped to `c7f1c95..5892b6d`): all five changes done as chosen; approved with minor findings. It proved from the Radix sources that the heading keeps focus on a cached page, and named one gap it could not prove: the close handler could run with the path of an older render.
- `1dbea4b` fix(ui): read the address bar when the drawer closes, so a fast close cannot give focus to the trigger. Two new tests in `responsive.spec.ts` (a page that is already loaded; the same with reduced motion) failed 9 of 10 runs before the fix: on a cached page the trigger got the focus on every normal run. After the fix 10 of 10. The drawer now compares `window.location.pathname` at open and at close; `sidebar.tsx` no longer imports the router.
- Test evidence: RED first for each change (drawer test `1 failed, 1 passed`; `ProjectGuard` `1 failed | 5 passed`; runs error state `1 failed | 10 passed`). Final: `mise run e2e:test` 49 of 49; `mise run ui:check` exit 0 (180 files, 1162 tests; coverage 78.27 / 77.78 / 72.52 / 79.56, unchanged because `src/components/**` is outside the coverage scope); `mise run ui:build` exit 0; `git diff --stat origin/main...dev-v2 -- api charts`: no output. Stack removed; ports free.
- Not done: no push, no merge.
- Late evening: Martin fixed the DNS fault. `mise run docs:screenshots` ran unchanged: 30 passed (59.4 s), exit 0, its stack removed, ports free. 25 images changed (times and dates only; the controller opened `analytics-trends` and `runs-feed-mobile`). Commit `de79e9f` docs: retake the screenshots with the screenshot task.

### Task 10: second opinion and two fixes

- 2026-12-05. Before the merge, the gates ran again on `d095c04`: `mise run check` and `mise run ui:build` exit 0, `mise run e2e:test` 49 of 49. Two stale untracked copies in the main checkout (the spec and Plan 1) blocked the fast-forward. Both were in this branch's history; they are removed.
- Second opinion: `google/gemini-4-neon` through `jcode` and OpenRouter, with the `read` tool only. Two runs: the 30 documentation screenshots, and the non-test diff of `ui/src`. Each run gave 12 findings and named no blocker. A verifier checked every finding against the code, the tests and `main`. The briefs, the raw reports and the inputs are in `.superpowers/gemini-review/` (git-ignored).
- `fefe09f` fix(ui): keep focus on the target a page focuses itself after a navigation. `useRouteHeadingFocus` ran as a passive effect in `Layout`, after the passive effect of a page that renders at once. With the run and its failures in the cache, the run page had already focused `#suite-<id>`; the hook took that element for the old focus holder and moved focus to the `h1`. It is a layout effect now. The new test failed first: expected the section, received the `h1`.
- `a9e4ca0` fix(ui): label the mobile section selector when the path matches no section. On `/projects/3/unknown-tab`, and on a leaf path of a parent project, the trigger showed no text. `SelectValue` has the placeholder `Project section`. The new test failed first: expected `Project section`, received an empty string.
- Test evidence after both: `mise run check` exit 0 (180 files, 1164 tests; coverage 78.21 / 77.71 / 72.52 / 79.5), `mise run ui:build` exit 0, `mise run e2e:test` 49 of 49 on a rebuilt `alluredeck-e2e` stack (the bundle in the container holds the placeholder). No baseline and no screenshot changed. The stack is removed.
- Refuted: a group that cannot expand without `is_group` (the API sets `is_group` with children, `dashboard_handler.go:121`); a slug in `returnTo`; a decode mismatch between the registry and the router.
- The same on `main`, so not from this branch: no focus after a search result on the same path; leaf routes of a parent project by URL; the expand button named by slug; the breadcrumb bar above the sidebar, which moves the sidebar down; the mobile report table that scrolls sideways with no cue; the runs feed without commit and test totals; the defect trend placeholder; the hash on the test history page; three columns on the Projects table; plain badges in search results; `active` badges in the primary colour.
- Browser check of both focus paths, with a throwaway spec on the `alluredeck-e2e` stack (not kept): a suite chip on the runs feed lands focus on the suite heading on the first visit and on the cached revisit (focus log of the revisit: `h1` at 768 ms, `h2#suite-<id>-heading` at 769 ms); the mobile section selector leaves focus on the page heading.
- New and open: points 8 and 10 under `Decisions waiting for Martin`.
- Martin asked for the merge and the push on 2026-12-05, after this check.

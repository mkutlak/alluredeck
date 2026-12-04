# Runs Page, Browser Validation and E2E: Progress

Plan: `docs/superpowers/plans/2026-12-04-runs-validation-and-e2e.md`
Spec: `docs/superpowers/specs/2026-09-17-alluredeck-navigation-overhaul-design.md`
Branch: `dev-v2`, worktree `.worktrees/dev-v2`. No push, no merge into `main`.

## Done

- 2026-12-04: the plan is written. The spec holds the three decisions of 2026-12-04. No code changed. The plan, the spec edit and this file are committed in `f05be10`.
- 2026-12-04: Task 1 (the registry as the only source) is done in `73aec12`. `origin/main` had no commit that `dev-v2` lacked, so step 1 merged nothing.

- 2026-12-04: Task 2 (runs page title, description and error state) is done. Its commit is the one titled `feat(ui): name the runs page Pipeline runs and show an error state with retry`.

## Next

- Phase A review of tasks 1 and 2 (one review), then fix Critical and Important findings.
- Task 3: the E2E audit (`e2e:spec` task, the failing specs `dashboard-navigation` and `visual-regression`).

## Decisions (Martin, 2026-12-04)

- No failure preview on the runs feed and no `Show all N failures` label. Task 2 adds only the title `Pipeline runs`, the description and a page error with `Retry`.
- `@axe-core/playwright` at the exact version `4.14.1`, as a development dependency of `e2e/` only.
- `mobileLabel` leaves the registry, with the two assertions that pin it.

## Open failures

- Carried from Plan 1: `e2e/tests/dashboard-navigation.spec.ts` and `e2e/tests/visual-regression.spec.ts` fail on `dev-v2`. Found by reading; no spec was run. Owner: Task 3.
- Carried from Plan 1: nobody looked at the new shell in a browser. Owner: Tasks 4 to 7.

## Not checked when the plan was written

- No E2E spec ran. The failures that Task 3 step 3 expects come from reading the specs.
- That mise appends task arguments to the end of an inline `run` script. Task 3 step 2 checks it.
- That Playwright touch emulation makes `(pointer: coarse)` match. Test 4 of Task 5 asserts it first.
- How many contrast pairs axe reports. Task 6 stops and asks above ten.
- ~~That the `h1` of each global page equals its registry title.~~ Settled by Task 1: all eight headings already equalled the registry title, so no test was edited for it.

## E2E audit

Task 3 step 3 fills this: each failing test and its cause.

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

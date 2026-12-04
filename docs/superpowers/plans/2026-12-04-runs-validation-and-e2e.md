# Runs Page, Browser Validation and E2E Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the AllureDeck navigation overhaul on `dev-v2`: make the route registry the only source of names, complete the runs page, prove the shell in a real browser (journeys, responsive layout, accessibility), and refresh the screenshots and the docs.

**Architecture:** Tasks 1 and 2 close the gaps that unit tests can prove. From task 3 on, the work is test-first in a real browser: Playwright specs in `e2e/tests/` run in Docker against an isolated stack built from this worktree, and each failure is fixed in the component that owns it. The API does not change.

**Tech Stack:** React 19, React Router 8, TanStack Query 5, Tailwind CSS 4.3, Vitest with Testing Library, Playwright 1.61 in Docker, `@axe-core/playwright` 4.14.1, mise.

**Spec:** `docs/superpowers/specs/2026-09-17-alluredeck-navigation-overhaul-design.md`. Read its section "Restart, December 2026" first; it holds the decisions of 2026-12-04 that this plan follows.

**Scope:** Plan 1 (`2026-12-03-navigation-and-projects.md`) is complete. This plan covers the spec sections Runs Workspace, Responsive Behavior, Accessibility, the E2E list in Test Strategy, the screenshots, and the first task that the final review of Plan 1 asked for. Read "Input for Plan 2" in `2026-12-03-navigation-and-projects-progress.md` before task 3: it lists every name, role and text that changed. `dev-v2` is ready to merge into `main` after this plan. The merge releases, so it is Martin's step.

**Phases:** Review once per phase, not once per task. Phase A is tasks 1 and 2 (UI, unit tests). Phase B is tasks 3 and 4 (E2E repair and journeys). Phase C is tasks 5 and 6 (browser validation and its fixes). Phase D is tasks 7 and 8; task 8 holds the whole-branch review.

## Global Constraints

- All API paths, request payloads, response payloads, and access rules remain unchanged.
- The UI gets no new dependency and no upgrade. `e2e/` gets exactly one development dependency, `@axe-core/playwright` at the exact version `4.14.1` (Martin approved it on 2026-12-04). Nothing else is added anywhere.
- Decisions of 2026-12-04: the runs feed gets no failure preview and no `Show all N failures` label; the registry has no mobile label.
- Existing project URLs remain valid. Generated links use numeric `project_id`.
- The route registry stays in `ui/src/lib/` and imports no page component and no API client.
- Write the failing test first. Edit an existing test only where this design changes the behaviour it asserts. Do not add render-only or change-detector tests.
- Do not weaken a test to make it pass: no higher `maxDiffPixelRatio`, no `test.skip`, no `.first()` to get past a duplicate, no axe rule switched off for the whole scan.
- Follow `ui/CLAUDE.md` (named exports, no `any`, role queries) and the selector rules in `e2e/README.md`: `getByTestId` for structure, role or text only where the visible name is what the test is about. Add a missing `data-testid` in the same task; never rename one.
- Read `DESIGN.md` before a visual change. It is an untracked file in the main checkout; from the worktree its path is `../../DESIGN.md`. Do not commit it.
- The E2E stack is isolated: `docker compose -p alluredeck-e2e -f docker/docker-compose.yml up --build -d`. Do not use `mise run docker:up` or `docker:down` in this plan. They use the Compose project `docker`, which the main checkout shares, so they would replace its containers and write test projects into its database.
- After a UI change, rebuild only the UI: `docker compose -p alluredeck-e2e -f docker/docker-compose.yml up --build -d alluredeck-ui`.
- Run specs in Docker: `mise run e2e:spec -- <paths>` (task 3 adds it) or `mise run e2e:test` for the whole suite. Do not run `mise run e2e:install`; it installs system packages.
- Run all commands through mise from the worktree root: `mise run ui:test -- <file>`, `mise run ui:typecheck`, `mise run ui:lint`, `mise run ui:check`.
- Look up Playwright, axe, Tailwind, React Router and TanStack Query APIs with Context7 before use.
- Commit on `dev-v2` only. No push, no merge into `main`. Use conventional messages. Scan `git diff --cached` for secrets before each commit.
- After each task, update `docs/superpowers/plans/2026-12-04-runs-validation-and-e2e-progress.md`: done, next, open failures.
- If a step cannot run (Docker is missing, port 7474 or 5050 is taken, an image does not build), stop, record it under `Open failures`, and ask Martin. Do not work around it.

## Review Focus

Each line names an input the spec implies, the expected behaviour, and the task that owns its test.

1. The feed request fails on the first load (the API is down): an error with `Retry` under the filter row, not `No runs found`. Task 2.
2. A later refresh of the feed fails while rows are on screen: the rows stay, no error replaces them. Task 2.
3. A viewer types an administration URL, also percent-encoded (`/%61dmin`): the role page, the URL unchanged, no administration link in the sidebar. Task 4.
4. A 320-pixel screen with an 80-character branch name and a long project name: no sideways scroll of the page; the long value truncates. Task 5.
5. A user opens a test from a filtered feed and goes back: the feed returns with the same `branch` filter. Task 4.

## File Structure

| File | Responsibility | Tasks |
|------|----------------|-------|
| `ui/src/lib/routeRegistry.ts` | Gains `isParentProject`, `contextual`, section labels and routes, account routes; loses `mobileLabel` and `virtualSection` | 1 |
| `ui/src/lib/projectNav.ts` | Keeps the test ids; takes labels and paths from the registry | 1 |
| `ui/src/components/app/TopBar.tsx`, `ProjectLayout.tsx` | Read the registry instead of literals | 1 |
| Eight global pages (list in task 1) | Titles from the registry | 1 |
| `ui/src/features/runs/RunsFeedPage.tsx` | Title, description, error state | 2 |
| `ui/src/components/app/RecoveryState.tsx` | Alert role when it offers `Retry` | 2 |
| `ui/src/test/render.tsx` | Optional `queryClient` for a test that refetches | 2 |
| `mise.toml` | Task `e2e:spec` | 3 |
| `e2e/fixtures/credentials.ts`, `auth.ts` | Viewer sign-in | 3 |
| `e2e/fixtures/run.ts`, `e2e/fixtures/failing-results/result.json` (new) | A group with one suite and one CI run | 3 |
| `e2e/tests/dashboard-navigation.spec.ts`, `runs-feed.spec.ts`, `visual-regression.spec.ts` | Repaired for the new shell | 3 |
| `e2e/tests/navigation-journeys.spec.ts` (new) | The spec's user journeys | 4 |
| `e2e/tests/responsive.spec.ts` (new) | Overflow, drawer, section select, touch sizes | 5 |
| `ui/src/components/ui/button.tsx`, `tabs-nav.tsx`, `sidebar.tsx`, `select.tsx`, `ui/src/features/runs/RunRow.tsx` | Touch sizes | 5 |
| `e2e/tests/accessibility.spec.ts` (new), `e2e/package.json`, `e2e/package-lock.json` | axe scan, keyboard, reduced motion | 6 |
| `ui/src/index.css` | Reduced-motion rule, contrast tokens | 6 |
| `e2e/tests/visual-regression.spec.ts-snapshots/`, `e2e/docs/screenshots.spec.ts`, `docs/screenshots/`, `README.md`, `docs/*.md`, `e2e/README.md` | Baselines, screenshots, docs | 7 |

Deleted in task 1: `ui/src/features/projects/useProjectDisplay.ts` (no caller since `4ed85a8`).

---

### Task 1: The registry as the only source

**Files:**
- Modify: `ui/src/lib/routeRegistry.ts`, `ui/src/lib/routeRegistry.test.ts`
- Modify: `ui/src/lib/projectNav.ts` (its test `projectNav.test.ts` must pass without an edit)
- Modify: `ui/src/components/app/ProjectLayout.tsx:26-32,67,131`, `ui/src/components/app/TopBar.tsx:97-108`
- Modify: `ui/src/features/projects/OverviewTab.tsx:66`, `ui/src/features/runs/FeedBranchSelect.tsx:13`, `ui/src/features/runs/GroupFilter.tsx:18`, `ui/src/features/search/SearchCommand.tsx:84`
- Modify (titles): `ui/src/features/admin/AdminPage.tsx:7`, `ui/src/features/admin/PendingProposalsPage.tsx:408`, `ui/src/features/dashboard/DashboardPage.tsx:21`, `ui/src/features/dashboard/components/DashboardHeader.tsx:33`, `ui/src/features/settings/APIKeysPage.tsx:15`, `ui/src/features/settings/WebhooksPage.tsx:23`, `ui/src/features/settings/users/ProfilePage.tsx:184`, `ui/src/features/settings/users/UsersPage.tsx:35`
- Delete: `ui/src/features/projects/useProjectDisplay.ts`

**Interfaces:**
- Consumes: the registry of Plan 1 (`ROUTES`, `ROUTE_IDS`, `getVisibleRoutes`, `RouteVisibilityContext`).
- Produces, all in `ui/src/lib/routeRegistry.ts`:

```ts
export function isParentProject(project: Pick<ProjectEntry, 'children'> | undefined): boolean
export const PROJECT_SECTION_LABELS: Record<ProjectSection, string>
/** The pages of a section in navigation order; the section opens on the first. Contextual pages are left out. */
export function getSectionRoutes(section: ProjectSection): RouteDefinition[]
/** `projectId` is a numeric id, or an already encoded slug for a project that did not resolve. */
export function projectRoutePath(routeDefinition: RouteDefinition, projectId: number | string): string
export function getAccountRoutes(context: RouteVisibilityContext): RouteDefinition[]
// RouteDefinition gains `contextual: boolean` and loses `mobileLabel`.
```

- [ ] **Step 1: Bring `main` in**

Run: `git fetch origin && git log --oneline dev-v2..origin/main | wc -l`
If the count is above 0: `git merge origin/main`, resolve conflicts, then `mise run ui:check` must pass. If a conflict in a file that Plan 1 changed has no clear resolution, stop and ask Martin.

- [ ] **Step 2: Write the failing tests** in `ui/src/lib/routeRegistry.test.ts`

```ts
it('lists the pages of a section in navigation order, without contextual pages', () => {
  const ids = (section: ProjectSection) => getSectionRoutes(section).map((r) => r.id)
  expect(ids('overview')).toEqual(['projectIndex'])
  expect(ids('failures')).toEqual(['projectDefects', 'projectKnownIssues'])
  expect(ids('trends')).toEqual(['projectAnalytics', 'projectTimeline'])
  expect(ids('artifacts')).toEqual(['projectAttachments'])
  expect(ids('pipelineRuns')).toEqual(['projectIndex'])
})

it('builds a project path from a route', () => {
  expect(projectRoutePath(ROUTES.projectIndex, 12)).toBe('/projects/12')
  expect(projectRoutePath(ROUTES.projectKnownIssues, 12)).toBe('/projects/12/known-issues')
  expect(projectRoutePath(ROUTES.projectDefects, 'web%2Fshop')).toBe('/projects/web%2Fshop/defects')
})

it('offers Profile, then API Keys, as the account destinations of every role', () => {
  for (const role of ['viewer', 'editor', 'admin'] as const) {
    expect(getAccountRoutes({ roles: [role] }).map((r) => r.accountLabel)).toEqual(['Profile', 'API Keys'])
  }
})

it('tells a parent project from a leaf', () => {
  expect(isParentProject({ children: [12] })).toBe(true)
  expect(isParentProject({ children: [] })).toBe(false)
  expect(isParentProject({})).toBe(false)
  expect(isParentProject(undefined)).toBe(false)
})
```

In the same file, delete the two assertions on `mobileLabel` (lines 85 and 425). Leave the rest of those tests.

- [ ] **Step 3: Run the tests to verify they fail**

Run: `mise run ui:test -- src/lib/routeRegistry.test.ts`
Expected: FAIL, the four new exports do not exist.

- [ ] **Step 4: Change `ui/src/lib/routeRegistry.ts`**

- `ROUTE_IDS` is the navigation order: put `projectDefects` and `projectKnownIssues` before `projectAnalytics` and `projectTimeline`, and `profile` before `apiKeys`. No two patterns overlap, so matching does not change.
- `contextual` defaults to `false` in `route()`. It is `true` for `buildDefects`, `projectCompare`, `projectTests`, `projectReport` and `projectTrace`.
- Remove `mobileLabel` from `RouteDefinition`, from every entry, and from `RouteOverrides`, `ProjectRouteOverrides` and `projectRoute`.
- `PROJECT_SECTION_LABELS`: `Overview`, `Failures`, `Trends`, `Artifacts`, `Pipeline Runs`.
- `getSectionRoutes('pipelineRuns')` returns `[ROUTES.projectIndex]`. Every other section returns its routes in `ROUTE_IDS` order with `contextual === false`.
- `projectRoutePath` replaces `:id` in the pattern, as line 478 already does. No `generatePath`: the caller owns the encoding.
- `getAccountRoutes` returns the visible routes that have an `accountLabel`.
- Delete `virtualSection`. A project trail gets a section item for every section except `overview`: the label from `PROJECT_SECTION_LABELS`, the link from `projectRoutePath` of the section's first route. The existing breadcrumb tests fix the result.
- An index access is `T | undefined` here (`noUncheckedIndexedAccess`). Write the first route as `getSectionRoutes(section)[0] ?? ROUTES.projectIndex`, not with `!`.
- `getRouteTitle` returns `PROJECT_SECTION_LABELS.pipelineRuns` instead of the literal.
- Export `isParentProject` with the wider parameter type.

- [ ] **Step 5: Change `ui/src/lib/projectNav.ts`**

Keep the exported types and the two function signatures. Delete `isParent`, the literal labels and the literal paths. A section item takes its label from `PROJECT_SECTION_LABELS` and its `to` from `projectRoutePath(getSectionRoutes(section)[0], project.project_id)`. `projectLocalItems` returns the routes of `getSectionRoutes(section)` when there are two or more, each with `route.title` as its label. The test ids stay in this file:

| Key | `data-testid` |
|-----|---------------|
| sections `overview`, `pipelineRuns` | `sidebar-nav-overview` |
| section `failures` | `sidebar-nav-failures` |
| section `trends` | `sidebar-nav-trends` |
| section `artifacts` | `sidebar-nav-attachments` |
| route `projectDefects` | `sidebar-nav-defects` |
| route `projectKnownIssues` | `sidebar-nav-known-issues` |
| route `projectAnalytics` | `sidebar-nav-analytics` |
| route `projectTimeline` | `sidebar-nav-timeline` |

- [ ] **Step 6: Change the callers**

- `ProjectLayout.tsx`: delete `CONTEXTUAL_ROUTES`; show the `ReturnLink` when `matchRoute(pathname).route.contextual`; use `isParentProject(project)`.
- `OverviewTab.tsx`, `FeedBranchSelect.tsx`, `GroupFilter.tsx`, `SearchCommand.tsx`: use `isParentProject`. `tree.ts` and `DashboardPage.tsx` also test `is_group`; that is a different rule, leave them.
- `TopBar.tsx`: render the two account links from `getAccountRoutes({ roles })`: `to={route.pattern}`, text `route.accountLabel`, icon from a local map `{ profile: UserCircle, apiKeys: Key }`. The test `keeps only personal destinations in the account menu` fixes the order.
- The eight pages under "Modify (titles)": replace the literal with `ROUTES.<id>.title` in the `useDocumentTitle` template and in the page heading. Where a heading differs from the registry title today, the registry title wins; edit the test that asserts the old heading. `RunsFeedPage.tsx` is task 2.
- Delete `ui/src/features/projects/useProjectDisplay.ts`.

- [ ] **Step 7: Verify**

Run: `mise run ui:test && mise run ui:typecheck && mise run ui:lint`
Expected: all pass; `projectNav.test.ts`, `ProjectLayout.test.tsx` and `TopBar.test.tsx` pass without an edit.

Run: `command grep -rn "children?.length ?? 0" ui/src --include=*.ts --include=*.tsx | command grep -v "\.test\."`
Expected: one line, in `routeRegistry.ts`.

Run: `command grep -rn "mobileLabel\|CONTEXTUAL_ROUTES\|virtualSection\|useProjectDisplay" ui/src`
Expected: no output.

Run: ``command grep -rnE "useDocumentTitle\(`[A-Z]" ui/src --include=*.tsx``
Expected: one line, in `RunsFeedPage.tsx`.

- [ ] **Step 8: Commit**

```bash
git add ui/src && git commit -m "refactor(ui): read section names, account links and page titles from the route registry"
```

---

### Task 2: Runs page title, description and error state

Checked against the October feed on 2026-12-04. Already there, do not rebuild: group and branch filters in one row and in the URL, newest first, no toggle on a passing row, failing suites and origin counts before a click, loading, empty, filtered-empty and pagination states, and a `Retry` inside an opened row whose failure list did not load. Missing: the title, the description, and a page error. Today a failed feed request shows `No runs found`.

**Files:**
- Modify: `ui/src/features/runs/RunsFeedPage.tsx`, `ui/src/components/app/RecoveryState.tsx`
- Modify: `ui/src/test/render.tsx` (one optional option)
- Test: `ui/src/features/runs/__tests__/RunsFeedPage.test.tsx`
- Edit: `ui/src/features/runs/__tests__/RunsFeedPageA11y.test.tsx:98` (the document title becomes `Pipeline runs — AllureDeck`)

**Interfaces:**
- Consumes: `ROUTES.runs.title` (`Pipeline runs`); `RecoveryState` with `as`, `title`, `description`, `onRetry`.
- Produces: `RecoveryState` has `role="alert"` on its root when `onRetry` is set. Nothing else changes for its callers.
- Produces: `renderWithProviders(ui, opts?: { route?; router?; queryClient?: QueryClient })`. Without the option it creates a fresh client, as today.

- [ ] **Step 1: Write the failing tests** in `RunsFeedPage.test.tsx`, with `renderWithProviders` and the file's `makeRun`, `makeResponse`

```tsx
it('names the page Pipeline runs and says what the feed shows', async () => {
  vi.mocked(fetchRunsFeed).mockResolvedValue(makeResponse([makeRun()]))
  renderWithProviders(<RunsFeedPage />)
  expect(await screen.findByRole('heading', { level: 1, name: 'Pipeline runs' })).toBeInTheDocument()
  expect(screen.getByText('Recent pipeline activity across project groups.')).toBeInTheDocument()
})

it('shows an error with Retry under the filters when the feed request fails', async () => {
  vi.mocked(fetchRunsFeed)
    .mockRejectedValueOnce(new Error('boom'))
    .mockResolvedValue(makeResponse([makeRun()]))
  renderWithProviders(<RunsFeedPage />)
  const alert = await screen.findByRole('alert')
  expect(within(alert).getByRole('heading', { level: 2, name: 'Could not load runs' })).toBeInTheDocument()
  expect(screen.queryByText('No runs found')).not.toBeInTheDocument()
  expect(screen.getByLabelText('Filter by branch')).toBeInTheDocument()

  await userEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
  expect(await screen.findByTestId('run-row')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('keeps the rows on screen when a later refresh of the feed fails', async () => {
  vi.mocked(fetchRunsFeed)
    .mockResolvedValueOnce(makeResponse([makeRun()]))
    .mockRejectedValue(new Error('boom'))
  const queryClient = createTestQueryClient()
  renderWithProviders(<RunsFeedPage />, { queryClient })
  await screen.findByTestId('run-row')

  await queryClient.refetchQueries()
  await waitFor(() => expect(fetchRunsFeed).toHaveBeenCalledTimes(2))
  expect(screen.getByTestId('run-row')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
```

`createTestQueryClient` is exported from `@/test/render`. Add the `queryClient` option to `renderWithProviders` in this step, so that the third test compiles.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `mise run ui:test -- src/features/runs/__tests__/RunsFeedPage.test.tsx`
Expected: the first two FAIL (heading is `Runs`; no alert, `No runs found` shows). The third passes already; it guards the change in step 3.

- [ ] **Step 3: Implement**

- `RunsFeedPage.tsx`: the heading and the document title use `ROUTES.runs.title`. `PageHeader` gets `subtitle="Recent pipeline activity across project groups."`.
- The error branch comes before the empty branch and applies when `isError && data === undefined`. The feed keeps the previous page as placeholder data only while a request is pending, so a failed request after a filter change also lands here:

```tsx
<RecoveryState
  as="h2"
  title="Could not load runs"
  description="The request failed. Your filters are kept."
  onRetry={() => void refetch()}
/>
```

- `RecoveryState.tsx`: the root `div` gets `role={onRetry ? 'alert' : undefined}`.

- [ ] **Step 4: Run the tests to verify they pass**

Run: `mise run ui:test -- src/features/runs src/components/app && mise run ui:typecheck && mise run ui:lint`
Expected: PASS. The `ProjectGuard` test of the load error still passes.

- [ ] **Step 5: Commit**

```bash
git add ui/src && git commit -m "feat(ui): name the runs page Pipeline runs and show an error state with retry"
```

Phase A ends here. Request one review of tasks 1 and 2, fix Critical and Important findings, then continue.

---

### Task 3: E2E stack, fixtures and repair of the existing specs

No end-to-end spec was run in Plan 1. This task runs them for the first time on `dev-v2`.

**Files:**
- Modify: `mise.toml` (after the task `e2e:test`), `e2e/README.md`
- Modify: `e2e/fixtures/credentials.ts`, `e2e/fixtures/auth.ts`
- Create: `e2e/fixtures/run.ts`, `e2e/fixtures/failing-results/result.json`
- Modify: `e2e/tests/dashboard-navigation.spec.ts`, `e2e/tests/runs-feed.spec.ts`, `e2e/tests/visual-regression.spec.ts`

**Interfaces:**
- Produces:

```ts
// e2e/fixtures/credentials.ts
export const VIEWER_USERNAME: string // env ALLUREDECK_VIEWER_USER, default 'viewer'
export const VIEWER_PASSWORD: string // env ALLUREDECK_VIEWER_PASS, default 'viewer'

// e2e/fixtures/auth.ts: `test` gains a fixture
viewerPage: Page // the test's own `page`, signed in as the viewer; a test uses `authenticatedPage` or `viewerPage`, not both

// e2e/fixtures/run.ts
export const FAILING_TEST_NAME = 'Checkout total matches the cart'
export const FAILING_HISTORY_ID = 'e2e-demo-failing-test'
export interface RunScenario {
  groupId: number; groupSlug: string
  suiteId: number; suiteSlug: string
  pipelineId: string; branch: string; reportId: string
}
/** Slugs are `${slugPrefix}-group-${stamp}` and `${slugPrefix}-suite-${stamp}`; the API allows 100 characters. */
export function createRun(opts: {
  results: 'sample-results' | 'failing-results'
  branch: string
  slugPrefix?: string // default 'e2e-run'
}): Promise<RunScenario>
export function deleteRun(scenario: RunScenario): Promise<void>
```

- `mise run e2e:spec -- <spec paths and Playwright flags>`: runs in Docker, uploads nothing.

- [ ] **Step 1: Start the isolated stack**

```bash
docker compose -p alluredeck-e2e -f docker/docker-compose.yml up --build -d
curl -fsS -o /dev/null --retry 60 --retry-delay 2 --retry-all-errors http://localhost:7474
```

Expected: `curl` exits 0. The stack has the users `admin` / `admin` and `viewer` / `viewer`.

- [ ] **Step 2: Add the task `e2e:spec`** to `mise.toml`

```toml
[tasks."e2e:spec"]
description = "Run chosen E2E specs in Docker, without the report upload (args: spec paths and Playwright flags)"
run = '''
docker run --rm --network host \
  -v {{config_root}}/e2e:/work -w /work \
  -e ALLUREDECK_URL=http://localhost:7474 \
  -e ALLUREDECK_API_URL=http://localhost:5050/api/v1 \
  "$PW_IMAGE" \
  sh -c 'npm install --silent && npx playwright test "$@"; STATUS=$?; chown -R {{exec(command="id -u")}}:{{exec(command="id -g")}} /work/test-results /work/playwright-report 2>/dev/null; exit $STATUS' sh'''
```

mise appends the arguments after the final `sh`, so they arrive as `"$@"`. The closing quotes stay on that line.

Run: `mise run e2e:spec -- --list tests/runs-feed.spec.ts`
Expected: three tests, all from `runs-feed.spec.ts`. If it lists other specs or fails, look up task arguments in the mise docs and fix the task before the next step.

- [ ] **Step 3: Audit**

Run: `mise run e2e:spec`
Record every failing test and its cause in the progress file under `E2E audit`. Expected from reading the specs: `dashboard-navigation.spec.ts` (the `All` button at lines 11 and 23, the tabs at lines 46 to 55, the heading `Runs` at line 95), `runs-feed.spec.ts` (the heading `Runs` at lines 5 and 42), `visual-regression.spec.ts` (the `All` button at line 24, then pixel differences). Any other failure is a defect of the UI or a stale spec. Decide which from the trace in `e2e/test-results/`. Fix a UI defect with a failing unit test first.

- [ ] **Step 4: Repair the three specs**

- `dashboard-navigation.spec.ts` and `visual-regression.spec.ts`: delete the three clicks on `All` and their comment. A standalone project is in the one table without a click.
- Every heading `Runs` becomes `Pipeline runs` (`dashboard-navigation.spec.ts:95`, `runs-feed.spec.ts:5,42`, and the test title at `runs-feed.spec.ts:4`).
- Replace the test `navigate project tabs` in `dashboard-navigation.spec.ts`:

```ts
test('move between the four project sections and keep the project header', async ({
  authenticatedPage: page,
  freshProject,
}) => {
  await page.goto(`/projects/${freshProject.projectSlug}`)
  const sections = page.getByRole('navigation', { name: 'Project sections' })
  const projectHeading = page.getByRole('heading', { level: 1, name: freshProject.projectSlug })
  await expect(sections.getByTestId('sidebar-nav-overview')).toBeVisible({ timeout: 10_000 })

  await sections.getByTestId('sidebar-nav-failures').click()
  await expect(page).toHaveURL(/\/projects\/\d+\/defects$/)
  await page.getByTestId('sidebar-nav-known-issues').click()
  await expect(page).toHaveURL(/\/projects\/\d+\/known-issues$/)
  await expect(sections.getByTestId('sidebar-nav-failures')).toHaveAttribute('aria-current', 'page')

  await sections.getByTestId('sidebar-nav-trends').click()
  await expect(page).toHaveURL(/\/projects\/\d+\/analytics$/)
  await page.getByTestId('sidebar-nav-timeline').click()
  await expect(page).toHaveURL(/\/projects\/\d+\/timeline$/)

  await sections.getByTestId('sidebar-nav-attachments').click()
  await expect(page).toHaveURL(/\/projects\/\d+\/attachments$/)
  await expect(projectHeading).toBeVisible()
})
```

- [ ] **Step 5: Add the fixtures**

- `credentials.ts` and `auth.ts` as in Interfaces. Move the four sign-in lines of `authenticatedPage` into a local `signIn(page, username, password)` and use it for both fixtures. Both use the built-in `page`, so `test.use` settings (viewport, colour scheme, touch) apply to both.
- `failing-results/result.json`: a copy of `sample-results/result.json` with `uuid` `b2c3d4e5-f6a7-8901-bcde-f12345678901`, `historyId` `e2e-demo-failing-test`, `name` `Checkout total matches the cart`, `fullName` `e2e.demo.CheckoutTest#totalMatchesCart`, `status` `failed`, `steps` `[]`, and `statusDetails` `{ "message": "expected total 42.00 but was 41.00", "trace": "AssertionError: expected total 42.00 but was 41.00\n    at CheckoutTest.totalMatchesCart(CheckoutTest.java:27)" }`.
- `run.ts`: `createRun` does what `setupRun` in `run-page.spec.ts:14-34` does, with the results folder, the branch and the slug prefix from `opts`, and returns the slugs, the branch and the latest report id too. `deleteRun` is `cleanupRun` from lines 36 to 41. Do not edit `run-page.spec.ts`.
- `e2e/README.md`: add the row `mise run e2e:spec`; add `sidebar-nav-failures` and `sidebar-nav-trends` to the test id list and say which ids sit in the local navigation; replace the sentence about the **All** toggle with "expand the parent with the button `Expand <slug>`"; name the viewer user and the two new fixtures.

- [ ] **Step 6: Run the repaired specs**

Run: `mise run e2e:spec -- tests/dashboard-navigation.spec.ts tests/runs-feed.spec.ts tests/run-page.spec.ts tests/duplicate-child-slug.spec.ts tests/playwright-upload.spec.ts`
Expected: all pass.

Run: `mise run e2e:spec -- tests/visual-regression.spec.ts`
Expected: `login page` passes; the other four fail on the screenshot comparison, not on a locator. Task 7 renews the baselines.

- [ ] **Step 7: Commit**

```bash
git add mise.toml e2e && git commit -m "test(e2e): repair the specs for the new shell and add viewer and run fixtures"
```

---

### Task 4: Navigation journeys

**Files:**
- Create: `e2e/tests/navigation-journeys.spec.ts`

**Interfaces:**
- Consumes: `test`, `expect` from `../fixtures/project` (`authenticatedPage`, `viewerPage`, `freshProject`); `createRun`, `deleteRun`, `FAILING_TEST_NAME`, `FAILING_HISTORY_ID`, `RunScenario` from `../fixtures/run`.

One `describe` with `beforeAll`: `run = await createRun({ results: 'failing-results', branch: 'e2e/journeys-' + Date.now() })`, and `afterAll`: `deleteRun(run)`. `suiteLabel` is `` `${run.groupSlug}/${run.suiteSlug}` ``, the `h1` of the suite's pages.

- [ ] **Step 1: Write the journeys**

Each line is one test: its name, then what it does and asserts. Use `getByRole` for the names below, because the names are what these tests are about.

1. `runs: filter the feed, inspect a failure, open its history and come back to the filtered feed`. At `/`: `h1` `Pipeline runs`. Choose `run.branch` in the control `Filter by branch` (read `FeedBranchSelect.tsx` for its widget role): the URL has `branch=`, and there is one `run-row`. Before any click the row shows a `run-suite-chip`. Click `run-row-toggle`: `run-failures` shows a `run-failure-row` with `FAILING_TEST_NAME`. Click the link `FAILING_TEST_NAME`: the URL matches `/projects/${run.suiteId}/tests`, the `h1` is `suiteLabel`, the `h2` is `Test History`. Click `Back to Pipeline runs`: the URL has `branch=` again and there is one `run-row`.
2. `projects: expand a group and enter a child project`. At `/projects`: click the button `Expand ${run.groupSlug}`, then the link `run.suiteSlug` in `main`. The URL is `/projects/${run.suiteId}`, the `h1` is `suiteLabel`, the navigation `Breadcrumb` contains `Projects`, `run.groupSlug` and `run.suiteSlug`. Click `project-parent-link`: the URL is `/projects/${run.groupId}`, `sidebar-nav-overview` has the text `Pipeline Runs`, and `sidebar-nav-failures` has count 0.
3. `a report opens under the project header and returns to the overview` (with `freshProject`). From the overview click `View` in the `report-row`: `allure-iframe` is visible and the `h1` is the project slug. Click `Back to Overview`: `project-overview` is visible and the URL matches `/projects/\d+$`.
4. `bookmarked contextual pages keep the project header and fall back to the overview`. For `/projects/${run.suiteSlug}/compare?a=${run.reportId}&b=${run.reportId}`, `/projects/${run.suiteId}/tests?history_id=${FAILING_HISTORY_ID}` and `/projects/${run.suiteId}/trace/no-such-trace.zip?reportId=${run.reportId}`: the `h1` is `suiteLabel`, and the link `Back to Overview` has the `href` `/projects/${run.suiteId}`. The first URL also redirects to `/projects/${run.suiteId}/compare` with the same query.
5. `an administrator reaches every global page from the sidebar and the account menu`. The navigation `Main` has the links `Runs`, `Projects`, `Webhooks`, `System Monitor` and `Users`, and no link `API Keys`. For `Webhooks` (`/settings/webhooks`), `System Monitor` (`/admin`) and `Users` (`/settings/users`): a click gives that URL, an `h1` with the same name, and `aria-current="page"` on that link and on no other link of `Main`. On Users the navigation `Breadcrumb` contains `Administration` and `Users`. The button `User menu` opens exactly the menu items `Profile`, `API Keys`, `Sign out`. `Profile` gives `/settings/profile` with the `h1` `Profile`, no navigation `Breadcrumb`, and no `aria-current` in `Main`. `API Keys` gives the `h1` `API Keys`.
6. `a viewer sees no restricted destination and gets the role page by URL` (with `viewerPage`). The links of `Main` are exactly `Runs` and `Projects`. There is no button `Create new`. For `/admin`, `/admin/proposals`, `/settings/users` and `/%61dmin` the `h1` is `This page needs the admin role`; for `/settings/webhooks` it is `This page needs the editor role`. Each time the links `Go to Runs` and `Go to Projects` are visible and the URL has not changed.
7. `unknown pages and unknown projects offer the way back`. `/no-such-page` shows the `h1` `Page not found`; `/projects/99999999` shows the `h1` `Project not found`. Both keep the URL and show `Go to Runs` and `Go to Projects`.

- [ ] **Step 2: Run the journeys**

Run: `mise run e2e:spec -- tests/navigation-journeys.spec.ts`
Expected: PASS. These tests describe behaviour that Plan 1 built, so a pass on the first run is correct. For each failure, open the trace in `e2e/test-results/` and decide: a wrong step in the spec, or a UI defect. Fix a UI defect with a failing unit test first, rebuild the UI container, and run again. Record each UI defect in the progress file.

- [ ] **Step 3: Commit**

```bash
git add e2e ui && git commit -m "test(e2e): cover the navigation journeys for administrator and viewer"
```

Phase B ends here. Request one review of tasks 3 and 4.

---

### Task 5: Responsive layout and touch sizes

**Files:**
- Create: `e2e/tests/responsive.spec.ts`
- Modify (expected): `ui/src/components/ui/button.tsx`, `tabs-nav.tsx`, `sidebar.tsx`, `select.tsx`, `ui/src/features/runs/RunRow.tsx:111`, and the components that overflow

**Interfaces:**
- Consumes: the fixtures of task 3.
- Produces: on a touch device (`pointer: coarse`) the shared controls are at least 44 by 44 CSS pixels. Nothing changes on a mouse device.

Sizes used by the spec:

```ts
// The narrowest width that still shows the desktop sidebar (the drawer starts below 1024).
const DESKTOP = { viewport: { width: 1024, height: 768 } }
// A 1280 by 720 window at 200 percent zoom.
const ZOOM_200 = { viewport: { width: 640, height: 360 }, deviceScaleFactor: 2 }
const PHONE = { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true }
```

`beforeAll` creates `run` with `results: 'failing-results'`, the branch `` `e2e/responsive-${'long-branch-name-'.repeat(4)}${Date.now()}` `` and `slugPrefix: 'e2e-responsive-a-very-long-project-name-to-test-truncation'`. That gives a slug of 78 characters and a project heading of about 160. The route list: `/`, `/runs/${run.groupId}/${run.pipelineId}`, `/projects`, `/projects/${run.groupId}`, `/projects/${run.suiteId}` and its `/defects`, `/known-issues`, `/analytics`, `/timeline`, `/attachments`, `/compare?a=${run.reportId}&b=${run.reportId}`, `/reports/${run.reportId}`, then `/settings/profile`, `/settings/api-keys`, `/settings/webhooks`, `/admin`, `/settings/users`, `/no-such-page`.

- [ ] **Step 1: Write the spec**

1. `no page scrolls sideways`, once for each of the three sizes. For every route, after the `h1` is visible:

```ts
const overflowing = await page.evaluate(() =>
  [document.documentElement, document.querySelector('header'), document.getElementById('main-content')]
    .filter((el) => el !== null && el.scrollWidth > el.clientWidth + 1)
    .map((el) => el?.id || el?.tagName),
)
expect.soft(overflowing, route).toEqual([])
```

2. `the drawer closes on a destination and gives focus back to its trigger` (`PHONE`). Click the button `Toggle Sidebar`: a `dialog` with the navigation `Main` is visible. Click the link `Projects`: the dialog is hidden, the URL is `/projects`, and the button `Toggle Sidebar` has focus.
3. `the section select replaces the tab row on a phone` (`PHONE`). On the suite's page the combobox `Project section` is visible and the navigation `Project sections` is hidden. Choose `Trends`: the URL ends with `/analytics`, `sidebar-nav-timeline` is visible, and the `h1` is still the suite's label.
4. `touch controls are at least 44 by 44 CSS pixels` (`PHONE`). First line of the test: `expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true)`, so that the test cannot pass without touch emulation. Then, with `expect.soft` on the width and the height of `boundingBox()`:
   - any page: the buttons `Toggle Sidebar`, `Search`, `Create new`, `Toggle theme`, `User menu`; in the open drawer the links `Runs` and `Projects`
   - `/`: `Filter by branch`, `Filter by group`, `run-row-toggle`
   - the suite's `/defects`: the combobox `Project section`, the button `Project actions`, `sidebar-nav-defects`, `sidebar-nav-known-issues`
   - `/projects`: the button `Expand ${run.groupSlug}`, `Reorganize`

Links inside running text, breadcrumbs and table cells are not in the list. WCAG 2.2 exempts inline targets, and this is a scope call that Martin can widen.

- [ ] **Step 2: Run the spec to verify it fails**

Run: `mise run e2e:spec -- tests/responsive.spec.ts`
Expected: test 4 FAILS (no control has a touch size today; `Button` is 36 pixels, the row toggle 24). Tests 1 to 3 may pass or fail; record each failing route and element in the progress file.

- [ ] **Step 3: Fix what failed**

- Touch sizes: use the Tailwind variant `pointer-coarse:` (in Tailwind 4.3.3, which is installed) on the shared primitive, not at each call site. `button.tsx` base classes get `pointer-coarse:min-h-11 pointer-coarse:min-w-11`; the tab class in `tabs-nav.tsx`, `SidebarMenuButton` and `SidebarTrigger` in `sidebar.tsx`, and `SelectTrigger` in `select.tsx` get `pointer-coarse:min-h-11`. The toggle in `RunRow.tsx` gets `pointer-coarse:-m-3.5 pointer-coarse:p-3.5`, so the 16-pixel column holds.
- Sideways scroll: a wide table scrolls inside its own `overflow-x-auto` container; a long value gets `truncate` and a `title` with the full value; the top bar hides secondary text below `sm`, as the search button already does.
- If a fix needs more than classes on the owning component (a layout rewrite), stop, record it under `Open failures` with the screenshot from `e2e/test-results/`, and ask Martin.

- [ ] **Step 4: Verify**

Run: `mise run ui:check`
Expected: PASS.

Run: `docker compose -p alluredeck-e2e -f docker/docker-compose.yml up --build -d alluredeck-ui && mise run e2e:spec -- tests/responsive.spec.ts tests/navigation-journeys.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add e2e ui && git commit -m "fix(ui): keep pages inside the viewport and give touch controls a 44 pixel target"
```

---

### Task 6: Accessibility scan, keyboard and reduced motion

**Files:**
- Modify: `e2e/package.json`, `e2e/package-lock.json`
- Create: `e2e/tests/accessibility.spec.ts`
- Modify: `ui/src/index.css`, and the components the scan names

**Interfaces:**
- Consumes: the fixtures of task 3; `AxeBuilder` (default export of `@axe-core/playwright`). `beforeAll` creates `run` with `results: 'failing-results'`, as in task 4.

- [ ] **Step 1: Add the dependency**

```bash
docker run --rm -v "$PWD/e2e:/work" -w /work mcr.microsoft.com/playwright:v1.61.0-noble \
  sh -c "npm install --save-dev --save-exact @axe-core/playwright@4.14.1 && chown $(id -u):$(id -g) package.json package-lock.json"
```

The image is the value of `PW_IMAGE` in `mise.toml`.
Expected: `e2e/package.json` holds `"@axe-core/playwright": "4.14.1"`, and `git status --short e2e` shows only the two package files.

- [ ] **Step 2: Write the spec**

1. `no WCAG A or AA violation`, once with `test.use({ colorScheme: 'light' })` and once with `'dark'` (the app follows the system theme; in dark, assert first that `html` has the class `dark`). Pages: `/`, `/projects`, `/projects/${run.suiteId}`, `/projects/${run.groupId}`, `/settings/profile`, `/settings/api-keys`, `/no-such-page`, and `/admin` with `viewerPage`. One more scan with the drawer open at 320 pixels. For each page:

```ts
const results = await new AxeBuilder({ page })
  .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
  .analyze()
const found = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)
expect.soft(found, `${path} (${scheme})`).toEqual([])
```

   Start without `.exclude()`. An exclusion is allowed only for content a third party renders, and needs a one-line reason in the spec.
2. `every navigation region has its own name`. On `/` and on the suite's `/defects` page, the `aria-label` values of all `navigation` roles are non-empty and distinct.
3. `keyboard: skip link, heading focus and collapsed sidebar`. At `/`, `Tab` focuses the link `Skip to content` and `Enter` moves focus to `#main-content`. Focus the sidebar link `Projects` and press `Enter`: the `h1` `Projects` has focus. Press `Control+b`, focus the link `Projects`: a `tooltip` named `Projects` is visible. Open the button `User menu` and press `Escape`: that button has focus. Open the button `Search` and press `Escape`: that button has focus.
4. `the search palette opens a project and moves focus to its heading`. `Control+k` opens a `dialog`; type `run.suiteSlug` and choose the project result with the keyboard: the URL is `/projects/${run.suiteId}`, the dialog is hidden, and the `h1` has focus.
5. `reduced motion stops transitions and animations`, with `test.use({ reducedMotion: 'reduce', viewport: { width: 320, height: 568 } })`. Open the drawer, then:

```ts
const longest = await page.evaluate(() =>
  Math.max(
    0,
    ...[...document.querySelectorAll('*')].flatMap((el) => {
      const style = getComputedStyle(el)
      return [...style.transitionDuration.split(','), ...style.animationDuration.split(',')].map(
        (d) => parseFloat(d) * (d.trim().endsWith('ms') ? 0.001 : 1),
      )
    }),
  ),
)
expect(longest).toBeLessThanOrEqual(0.001)
```

- [ ] **Step 3: Run the spec to verify it fails**

Run: `mise run e2e:spec -- tests/accessibility.spec.ts`
Expected: test 5 FAILS (the UI has no reduced-motion rule). Record every axe violation, with page and theme, in the progress file.

- [ ] **Step 4: Fix what failed**

- `ui/src/index.css`, at the end:

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

- Contrast: when the failing colour is a token (`text-fact`, `text-muted-foreground`, a border), change the token in `ui/src/index.css` for that theme, not the classes of one component. Read `../../DESIGN.md` first. Keep the hue; change the lightness by the smallest step that reaches 4.5:1 for text and 3:1 for controls. Record each token with its old value, new value and ratio in the progress file.
- Names and roles (a control without a name, two navigations with one name): fix in the owning component, with a unit test where the component has a test file.
- If the scan reports more than ten distinct failing colour pairs, or a fix needs a new palette colour, stop and send Martin the list.

- [ ] **Step 5: Verify**

Run: `mise run ui:check`
Expected: PASS.

Run: `docker compose -p alluredeck-e2e -f docker/docker-compose.yml up --build -d alluredeck-ui && mise run e2e:spec -- tests/accessibility.spec.ts tests/responsive.spec.ts`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add e2e ui && git commit -m "fix(ui): honour reduced motion and meet AA contrast, with an axe scan in both themes"
```

Phase C ends here. Request one review of tasks 5 and 6.

---

### Task 7: Baselines, screenshots and docs

**Files:**
- Modify: `e2e/tests/visual-regression.spec.ts-snapshots/*.png`
- Modify: `e2e/docs/screenshots.spec.ts`, `docs/screenshots/*.png` (three new)
- Modify: `README.md:19`, `docs/features.md`, `docs/defects.md:83`, `docs/user-management.md`, `e2e/README.md`

- [ ] **Step 1: Renew the visual baselines**

Run: `mise run e2e:spec`
Expected: only the four pixel comparisons of `visual-regression.spec.ts` fail.

Run: `mise run e2e:update-snapshots`
Open each of the five PNG files in `e2e/tests/visual-regression.spec.ts-snapshots/` and check what it shows: the login page; the one-table projects list; a project with four sections and the summary chips in its header; Analytics under `Trends` with the local navigation; the report viewer under the project header with `Back to Overview`. A baseline that shows an error state or a loader is a defect, not a baseline.

Run: `mise run e2e:test`
Expected: all specs pass. The task uploads its report as the project `e2e-self-test` into the isolated stack only.

- [ ] **Step 2: Remove the isolated stack**

Run: `docker compose -p alluredeck-e2e -f docker/docker-compose.yml down -v`
This removes only the containers and volumes of the project `alluredeck-e2e`. The next step needs ports 7474 and 5050 free.

- [ ] **Step 3: Add the mobile captures** to `e2e/docs/screenshots.spec.ts`

Three tests at 390 by 844 (`page.setViewportSize`, as `report-history.png` does): `runs-feed-mobile.png` at `/`; `project-overview-mobile.png` at `/projects/${WEB}`; `navigation-mobile.png` at `/` with the drawer open.

- [ ] **Step 4: Regenerate the documentation screenshots**

Run: `mise run docs:screenshots`
Expected: the run ends without a failed test. Where a capture fails on a locator that the overhaul changed, fix the locator in `screenshots.spec.ts` and run again. Then open every changed PNG in `docs/screenshots/`: it shows the new shell (the groups `Work`, `Integrations`, `Administration`; one highlighted item; `AllureDeck` in the top bar) and no loader, toast or error.

- [ ] **Step 5: Update the docs text**

Run: `command grep -rnE "Grouped|All\*\* |six|tab\b|tabs\b|user menu|account menu|Home\*\*|redirect" README.md docs/features.md docs/defects.md docs/user-management.md e2e/README.md`

Bring each hit in line with the product. The facts are in "Input for Plan 2" of the Plan 1 progress file. At least:

- `README.md:19`: one Projects table with expandable groups and one search; no Grouped and All views.
- `docs/features.md`, `Projects Page` and `Project Hierarchy & Grouping`: one table, parents first, a parent's name is a link, search matches parents and children, drag and drop only after `Reorganize`.
- `docs/features.md`, `Navigation & UI`: the three sidebar groups; API Keys only in the account menu; the account menu without Users; four sections with the local navigation of Failures and Trends; the `Project section` select on narrow screens; breadcrumbs hidden for a one-item trail, `Administration / Users`, `Integrations / Webhooks`; the role page instead of a redirect; the `Back to ...` link. Add `navigation-mobile.png` here.
- `docs/features.md`, `Runs Feed` and `Project Overview`: the title `Pipeline runs`, the error state, and the two mobile images.
- `docs/defects.md:83`: Defects is the first page of the section `Failures`.
- Do not edit `CHANGELOG.md`; the release writes it.

- [ ] **Step 6: Commit**

```bash
git add e2e/tests/visual-regression.spec.ts-snapshots && git commit -m "test(e2e): renew the visual baselines for the new shell"
git add e2e/docs docs README.md e2e/README.md && git commit -m "docs: refresh screenshots and navigation docs"
```

---

### Task 8: Gate, review and handoff

**Files:**
- Modify: the progress file; `/home/mkutlak/WORK/kutlak/ALLURE/TRACKER.md` (outer workspace, not in this repository)

- [ ] **Step 1: Bring `main` in again**

Run: `git fetch origin && git log --oneline dev-v2..origin/main | wc -l`
If the count is above 0, `git merge origin/main`. If the merge touched `ui/` or `e2e/`, start the isolated stack again and run `mise run e2e:test` before step 2, then remove the stack.

- [ ] **Step 2: Run the gates**

Run: `mise run ui:check && mise run ui:build`
Expected: both pass; coverage stays at or above the floors in `ui/vitest.config.ts` (lines 67, functions 62, branches 65, statements 66). Do not lower a floor.

Run: `git diff --stat origin/main...dev-v2 -- api charts`
Expected: no output. The branch changed neither the API nor the chart. The three dots compare against the merge base, so commits merged in from `main` do not show.

- [ ] **Step 3: Walk the acceptance criteria of the spec**

Write one line per criterion in the progress file, with the evidence. A criterion without evidence is an open failure.

| Criterion | Evidence |
|-----------|----------|
| Runs at `/`, title Pipeline runs | `runs-feed.spec.ts`; task 2 unit test |
| Projects active on all project routes; one active destination | `routeRegistry.test.ts`; journey 5 |
| Every route has a correct title | task 1; the `h1` assertions of journeys 5 to 7 |
| Breadcrumbs for two or more items, none for one; no label links elsewhere | `BreadcrumbBar` and registry tests of Plan 1; journeys 2 and 5 |
| Personal destinations only in the account menu; Administration only for administrators | journeys 5 and 6 |
| Project context on every project route, with a return path | journeys 3 and 4 |
| Four sections; current URLs valid | `dashboard-navigation.spec.ts`; journey 4 (slug bookmark) |
| No disclosure on a passing run; failing suites before a click | the `RunRow` unit tests (name them); journey 1 |
| No sideways scroll on desktop and mobile | `responsive.spec.ts` test 1 |
| Keyboard reaches every navigation control | `accessibility.spec.ts` tests 3 and 4 |
| UI gate and navigation E2E pass | step 2; task 7 step 1 |
| Screenshots match the navigation model | task 7 step 4 |

- [ ] **Step 4: Request the whole-branch review**

Use superpowers:requesting-code-review on the range `origin/main..dev-v2`. Fix Critical and Important findings, then repeat step 2. A fix in `ui/` also needs `mise run e2e:test` on a fresh isolated stack.

- [ ] **Step 5: Record the state**

Update the progress file: tasks done, open failures, parked findings. Add an entry to `/home/mkutlak/WORK/kutlak/ALLURE/TRACKER.md`; the file is at 290 lines, so summarise older entries to stay under 300. Update the memory file `alluredeck-dev-v2-navigation-overhaul.md`: both plans done, `dev-v2` waits for Martin's merge.

```bash
git add docs/superpowers/plans && git commit -m "docs: record runs, validation and e2e progress"
```

- [ ] **Step 6: Hand over**

Tell Martin that `dev-v2` is ready and list the open failures. Do not merge and do not push: a push to `main` releases. Use superpowers:finishing-a-development-branch only when Martin asks for the merge.

---

## Not in this plan

- The "Open minor findings" of the Plan 1 progress file stay parked, except the dead file `useProjectDisplay.ts` (task 1). None of them makes a check of this plan fail. Three are worth a follow-up first: `TraceViewerPage` throws on a trace name with a literal `%`; a `Back to ...` link to a parent's page reads `Overview`; a project cannot be moved with the keyboard.
- The page loader's announcement to a screen reader. No automated check can prove it; it needs a session with a real screen reader.
- The editor role in a browser. The stack has no editor user. The registry unit tests cover the editor.
- The content of the trace viewer in E2E. No fixture holds a trace. The seeded capture `trace-viewer.png` shows it.
- Chart animations under reduced motion. Recharts animates with JavaScript, which the CSS rule does not reach.
- A test that no status depends on colour alone. This plan changes no status element. The look at the baselines and the screenshots in task 7 is the only check.

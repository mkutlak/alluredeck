# Navigation and Projects Overhaul Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Finish the navigation and projects parts of the AllureDeck navigation design on a `dev-v2` branch: one route registry behind breadcrumbs, sidebar, project sections and access, a project header on every project route, and a single-table projects list.

**Architecture:** `ui/src/lib/routeRegistry.ts` is the only route map. The shell in `ui/src/components/app/` and the project layout read it through `useRouteMetadata`. React Router keeps the route tree and takes its path strings from the registry. The API does not change.

**Tech Stack:** React 19, React Router 8, TanStack Query 5, Zustand 5, Radix UI, Tailwind CSS 4, Vitest with Testing Library, TypeScript 7.

**Spec:** `docs/superpowers/specs/2026-09-17-alluredeck-navigation-overhaul-design.md`. Read its section "Restart, December 2026" first.

**Scope:** September tasks 1 to 7, 11 and 12. September tasks 8 to 10 (runs feed) and 13 to 14 (browser validation, E2E journeys, screenshots) get a second plan after this one, because they depend on code that this plan changes. `dev-v2` does not merge into `main` before that second plan is done. The second plan also owns the checks that need a real browser: drawer focus return, 320-pixel width, 200 percent zoom, touch targets and contrast.

**Phases:** Review once per phase, not once per task. Phase A is tasks 1 and 2 (port). Phase B is tasks 3 to 5 (project workspace). Phase C is tasks 6 and 7 (shell). Phase D is tasks 8 and 9 (projects list). Task 10 holds the whole-branch review.

## Global Constraints

- All API paths, request payloads, response payloads, and access rules remain unchanged.
- The implementation does not add a new runtime dependency and does not upgrade one.
- Existing project URLs remain valid. Generated links use numeric `project_id`. Slug bookmarks remain accepted.
- The route registry belongs in `ui/src/lib/`. It does not import page components or API clients.
- The shell owns the 24-pixel content inset (`p-6`). Pages do not add a second outer inset.
- Keep the Cool Console palette, Control Blue actions, Inter, and JetBrains Mono for technical values. Read `DESIGN.md` before a visual change. It is an untracked file in the main checkout; from the worktree its path is `../../DESIGN.md`. Do not commit it.
- Everything `main` fixed since September must still work. The list is in the spec under "What changed on `main` since September".
- Write the failing test first. Edit an existing test only where this design changes the behaviour it asserts. Do not add render-only or change-detector tests.
- Follow `ui/CLAUDE.md`: named exports, no `any`, no enums, Testing Library role queries.
- Test snippets fix the test names and the assertions. Each test file has its own render helper (`renderAt`, `renderGuard`, `renderLayout`, `renderLayoutAt`, `renderPage`): use it, and extend it where a snippet passes an option it lacks. `currentUrl()` stands for a location probe such as the `data-testid="location"` element in `ProjectGuard.test.tsx`. A test that needs the whole shell renders the real route tree, as `ui/src/routes/__tests__/runRoute.test.tsx` does; `Layout.test.tsx` mocks the shell parts and cannot host it.
- Look up React Router, Radix and TanStack Query APIs with Context7 before use.
- Run commands through mise from the worktree root: `mise run ui:test -- <file>`, `mise run ui:typecheck`, `mise run ui:lint`, `mise run ui:check`.
- Commit on `dev-v2` only. No push, no merge into `main`. Use conventional messages (`feat(ui): ...`). Scan `git diff --cached` for secrets before each commit.
- After each task, update `docs/superpowers/plans/2026-12-03-navigation-and-projects-progress.md`: done, next, open failures.

## Review Focus

Each line names an input the spec implies, the expected behaviour, and the task that owns its test.

1. A forged or stale return location (`//evil.example`, `/login`, a page the role cannot open): the return action goes to the project instead. Task 4.
2. A viewer opens `/admin` by URL: a page that names the required role, not a blank page or a silent redirect. Task 7.
3. The project request fails while a project page loads: an error with Retry, not "Project not found". Task 3.
4. Two child projects share a slug under different parents: breadcrumbs and section links use numeric ids and name the right parent. Task 2.
5. A slug bookmark of a contextual route (`/projects/webshop-web/compare?a=1&b=2`): it redirects to the numeric URL, keeps the query, and shows the project header. Task 3.

## File Structure

| File | Responsibility | Tasks |
|------|----------------|-------|
| `ui/src/lib/routeRegistry.ts` | Route metadata and pure selectors | 1, 2, 5, 6, 7 |
| `ui/src/components/app/useRouteMetadata.ts` | Registry selectors bound to the current location and project | 2 |
| `ui/src/components/app/BreadcrumbBar.tsx` | Renders the trail | 2 |
| `ui/src/components/app/RecoveryState.tsx` (new) | Not-found, load-error and permission-denied state | 3, 7 |
| `ui/src/components/app/ProjectGuard.tsx` | Resolves the project or shows a recovery state | 3 |
| `ui/src/components/app/ProjectLayout.tsx` | Project header, sections, return link, viewer frame | 3, 4, 5 |
| `ui/src/features/projects/ProjectSummaryChips.tsx` (new) | Status summary in the project header | 3 |
| `ui/src/lib/returnTo.ts` (new) | Return-location contract and validation | 4 |
| `ui/src/components/app/ReturnLink.tsx` (new) | The return action | 4 |
| `ui/src/lib/projectNav.ts` | Section and local navigation model | 5 |
| `ui/src/components/app/AppSidebar.tsx`, `TopBar.tsx` | Global navigation and account menu | 6, 7 |
| `ui/src/components/app/RouteAccessGate.tsx` (new) | Role gate around the page outlet | 7 |
| `ui/src/components/app/useRouteHeadingFocus.ts` (new) | Focus the page heading after navigation | 7 |
| `ui/src/features/dashboard/components/tree.ts` (new) | Projects tree: order and search | 8 |
| `ui/src/features/dashboard/*` | Projects list page | 8, 9 |

Deleted in task 2: `ui/src/components/app/breadcrumbs.ts`, `__tests__/breadcrumbs.test.ts`, `__tests__/runBreadcrumbs.test.tsx`.

---

### Task 1: Branch `dev-v2` and port the route registry

**Files:**
- Create by cherry-pick: `ui/src/lib/routeRegistry.ts`, `ui/src/lib/routeRegistry.test.ts`
- Modify: `ui/src/routes/index.tsx`
- Create: the progress file; copy the spec and this plan into the worktree

**Interfaces:**
- Produces, all from `@/lib/routeRegistry`:
  - `ROUTE_IDS`, `ROUTES: Record<RouteId, RouteDefinition>`, types `RouteId`, `RouteDefinition`, `RouteMatch`, `RouteVisibilityContext { roles: readonly Role[]; capabilities?: { mcpEnabled?: boolean } }`, `ProjectRouteContext { project?: ProjectEntry; parentProject?: ProjectEntry }`, `BreadcrumbDescriptor { label: string; href?: string; routeId?: RouteId; current: boolean }`, `ProjectSection`, `SidebarGroup`, `SidebarDestination`, `ContentFrame`
  - `matchRoute(pathname: string): RouteMatch`
  - `isRouteVisible(route: RouteDefinition, context: RouteVisibilityContext): boolean`
  - `getVisibleRoutes(context: RouteVisibilityContext): RouteDefinition[]`
  - `getActiveDestination(pathname: string): SidebarDestination | null`
  - `getRouteTitle(pathname: string, context?: ProjectRouteContext): string`
  - `getProjectSection(pathname: string, context?: ProjectRouteContext): ProjectSection | null`
  - `getBreadcrumbs(pathname: string, context?: ProjectRouteContext): BreadcrumbDescriptor[]`
  - `getRouterPath(routeId: RouteId, parentId?: RouteId): string`
  - New in this task: route id `'run'`, and `runLabel(runKey: string): string`

- [ ] **Step 1: Create the worktree and install**

Use superpowers:using-git-worktrees: branch `dev-v2` from `main`, path `.worktrees/dev-v2`. Then, in the worktree:

```bash
mise trust && mise install && mise run ui:install
mise run ui:test -- src/lib/utils.test.ts
```

Expected: `Tests  44 passed`.

- [ ] **Step 2: Commit the documents**

Copy the spec and this plan from the main checkout (they are untracked there), create the progress file with the three headings `Done`, `Next`, `Open failures`, and commit.

```bash
mkdir -p docs/superpowers/specs docs/superpowers/plans
command cp -f ../../docs/superpowers/specs/2026-09-17-alluredeck-navigation-overhaul-design.md docs/superpowers/specs/
command cp -f ../../docs/superpowers/plans/2026-12-03-navigation-and-projects.md docs/superpowers/plans/
git add docs/superpowers && git commit -m "docs: add navigation overhaul design and plan"
```

- [ ] **Step 3: Cherry-pick the registry commit**

```bash
git cherry-pick 2f0fb70
```

Expected: one conflict, in `ui/src/routes/index.tsx`. Resolve it this way: keep the `dev-v2` side of the file, then replace every literal `path` with the registry call. The mapping is the September one:

| Route | `path` |
|-------|--------|
| projects list | `getRouterPath('projects')` |
| project guard | `getRouterPath('projectIndex')` |
| children of the project | `getRouterPath(id, 'projectIndex')` for `projectAnalytics`, `projectKnownIssues`, `projectDefects`, `projectTimeline`, `projectAttachments`, `buildDefects`, `projectCompare`, `projectTests`, `projectReport`, `projectTrace` |
| global pages | `getRouterPath(id)` for `systemMonitor`, `pendingProposals`, `apiKeys`, `webhooks`, `users`, `profile`, `dashboardRedirect`, `notFound` |

Leave the `runs/:groupId/:runKey` route literal until step 6. Then `git add ui/src/routes/index.tsx && git -c core.editor=true cherry-pick --continue`.

- [ ] **Step 4: Write the failing tests for the run page**

Add to `ui/src/lib/routeRegistry.test.ts`:

```ts
it('matches the run page and keeps Runs active', () => {
  const match = matchRoute('/runs/7/abc1234def5678')
  expect(match.route.id).toBe('run')
  expect(match.params).toEqual({ groupId: '7', runKey: 'abc1234def5678' })
  expect(getActiveDestination('/runs/7/abc1234def5678')).toBe('runs')
  expect(getRouterPath('run')).toBe('runs/:groupId/:runKey')
})

it('builds the run trail from the group project', () => {
  const group = { project_id: 7, slug: 'webshop', children: [{ project_id: 8 }] } as ProjectEntry
  expect(getBreadcrumbs('/runs/7/abc1234def5678', { project: group })).toMatchObject([
    { label: 'Runs', href: '/', current: false },
    { label: 'webshop', href: '/projects/7', current: false },
    { label: 'abc1234', current: true },
  ])
})

it('falls back to the group id when the group does not resolve', () => {
  expect(getBreadcrumbs('/runs/7/4711')).toMatchObject([
    { label: 'Runs' },
    { label: '7', href: '/projects/7' },
    { label: '4711', current: true },
  ])
})
```

- [ ] **Step 5: Run the tests and see them fail**

Run: `mise run ui:test -- src/lib/routeRegistry.test.ts`
Expected: FAIL, the route id is `notFound` instead of `run`.

- [ ] **Step 6: Add the `run` route**

In `routeRegistry.ts`: add `'run'` to `ROUTE_IDS` after `'runs'`; add `ROUTES.run` with `pattern: '/runs/:groupId/:runKey'`, `title: 'Run'`, `breadcrumbLabel: 'Run'`, `activeDestination: 'runs'`, `mobileLabel: 'Runs'`. Move `runLabel` from `ui/src/components/app/breadcrumbs.ts` into the registry, exported, with its comment. Give `getBreadcrumbs` a branch for `run` that returns the three items the tests pin. In `routes/index.tsx` use `getRouterPath('run')`.

Where a label in `main`'s `TAB_SEGMENTS` (`breadcrumbs.ts`) differs from the September registry, `main` wins: `projectCompare` has title and breadcrumb label `Build Comparison`, `projectTests` has `Tests`.

- [ ] **Step 7: Run the tests and see them pass**

Run: `mise run ui:test -- src/lib/routeRegistry.test.ts src/routes/__tests__/runRoute.test.tsx && mise run ui:typecheck`
Expected: PASS. Fix September assertions that the two label changes break.

- [ ] **Step 8: Commit**

```bash
git add ui/src/lib/routeRegistry.ts ui/src/lib/routeRegistry.test.ts ui/src/routes/index.tsx
git commit -m "feat(ui): register the run page in the route registry"
```

---

### Task 2: Breadcrumbs from the registry

**Files:**
- Create by cherry-pick: `ui/src/components/app/useRouteMetadata.ts`
- Modify: `ui/src/components/app/BreadcrumbBar.tsx`, `ui/src/components/app/__tests__/BreadcrumbBar.test.tsx`, `ui/src/lib/routeRegistry.ts`, `ui/src/lib/routeRegistry.test.ts`
- Delete: `ui/src/components/app/breadcrumbs.ts`, `ui/src/components/app/__tests__/breadcrumbs.test.ts`, `ui/src/components/app/__tests__/runBreadcrumbs.test.tsx`

**Interfaces:**
- Consumes: Task 1 selectors.
- Produces:
  - `BreadcrumbDescriptor` gains `icon?: 'folder' | 'file'`.
  - `useRouteMetadata(): { breadcrumbs: BreadcrumbDescriptor[]; isLoading: boolean; match: RouteMatch; projectContext: ProjectRouteContext; projectSection: ProjectSection | null; title: string }`. It resolves the project from `match.params.id ?? match.params.groupId`.

- [ ] **Step 1: Cherry-pick the breadcrumb commit**

```bash
git cherry-pick 01cc766
git checkout --ours -- ui/src/components/app/BreadcrumbBar.tsx ui/src/components/app/__tests__/BreadcrumbBar.test.tsx
git add ui/src/components/app && git -c core.editor=true cherry-pick --continue
```

Expected: the pick conflicts in those two files. `--ours` keeps the `dev-v2` versions, so the commit adds only `useRouteMetadata.ts`.

- [ ] **Step 2: Write the failing tests**

Move every case of `breadcrumbs.test.ts` and `runBreadcrumbs.test.tsx` into `routeRegistry.test.ts` as `getBreadcrumbs` assertions with the same labels and links. One group of cases changes: `main` returns no trail on `/admin` and `/settings/*`, and the registry returns `Administration / <page>`, `Integrations / Webhooks`, or a one-item trail for Profile and API Keys. Add:

```ts
it('marks parents as folders, leaf projects as files, and links the virtual section', () => {
  const parent = { project_id: 3, slug: 'webshop', children: [{ project_id: 12 }] } as ProjectEntry
  const child = { project_id: 12, slug: 'webshop-web', parent_id: 3 } as ProjectEntry
  const trail = getBreadcrumbs('/projects/12/known-issues', { project: child, parentProject: parent })
  expect(trail.map((c) => [c.label, c.href, c.icon])).toEqual([
    ['Projects', '/projects', undefined],
    ['webshop', '/projects/3', 'folder'],
    ['webshop-web', '/projects/12', 'file'],
    ['Failures', '/projects/12/defects', undefined],
    ['Known Issues', undefined, undefined],
  ])
})

it('names the right parent when two children share a slug', () => {
  const a = { project_id: 12, slug: 'web', parent_id: 3 } as ProjectEntry
  const b = { project_id: 22, slug: 'web', parent_id: 4 } as ProjectEntry
  const shop = { project_id: 3, slug: 'webshop', children: [a] } as ProjectEntry
  const bank = { project_id: 4, slug: 'bank', children: [b] } as ProjectEntry
  expect(getBreadcrumbs('/projects/22', { project: b, parentProject: bank })[1]).toMatchObject({
    label: 'bank',
    href: '/projects/4',
  })
  expect(getBreadcrumbs('/projects/12', { project: a, parentProject: shop })[2]?.href).toBe('/projects/12')
})

it('links Trends to analytics and Artifacts to attachments', () => {
  const leaf = { project_id: 12, slug: 'web' } as ProjectEntry
  expect(getBreadcrumbs('/projects/12/timeline', { project: leaf })[2]).toMatchObject({
    label: 'Trends',
    href: '/projects/12/analytics',
  })
  expect(getBreadcrumbs('/projects/12/trace/x', { project: leaf })[2]).toMatchObject({
    label: 'Artifacts',
    href: '/projects/12/attachments',
  })
})
```

In `BreadcrumbBar.test.tsx` keep the three existing tests and add, with the render helper that file already uses:

```ts
it.each(['/', '/projects', '/settings/profile', '/settings/api-keys'])(
  'renders no bar on %s, where the trail has one item',
  (path) => {
    renderAt(path)
    expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).toBeNull()
  },
)

it('shows the group as plain text and the page as current on a global page', () => {
  renderAt('/settings/users')
  expect(screen.queryByRole('link', { name: 'Administration' })).toBeNull()
  expect(screen.getByText('Administration')).toBeVisible()
  expect(screen.getByText('Users')).toHaveAttribute('aria-current', 'page')
})
```

- [ ] **Step 3: Run the tests and see them fail**

Run: `mise run ui:test -- src/lib/routeRegistry.test.ts src/components/app/__tests__/BreadcrumbBar.test.tsx`
Expected: FAIL on the icon, the section links and the hidden bar.

- [ ] **Step 4: Implement**

- Registry: `projectDescriptor` sets `icon` to `'folder'` for a project with children and `'file'` otherwise. The virtual section item gets `href`: Failures `/projects/{id}/defects`, Trends `/projects/{id}/analytics`, Artifacts `/projects/{id}/attachments`.
- `useRouteMetadata`: resolve from `id ?? groupId`; `isLoading` is also true on the `run` route while the group loads.
- `BreadcrumbBar`: keep the `dev-v2` markup (truncation classes, `CRUMB_ICONS`, `title` attributes, skeleton). Take the data from `useRouteMetadata()`. Put `aria-current="page"` on the current item. Return `null` when not loading and the trail has fewer than two items.
- Do not set the document title here. The September version did; it would fight the page-level `useDocumentTitle` calls that `main` added.
- Delete `breadcrumbs.ts` and its two test files.

- [ ] **Step 5: Run the tests and see them pass**

Run: `mise run ui:test -- src/lib/routeRegistry.test.ts src/components/app && mise run ui:typecheck && mise run ui:lint`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add -A ui/src/components/app ui/src/lib/routeRegistry.ts ui/src/lib/routeRegistry.test.ts
git commit -m "feat(ui): build breadcrumbs from the route registry"
```

---

### Task 3: Shared project context

**Files:**
- Create: `ui/src/components/app/RecoveryState.tsx`, `ui/src/features/projects/ProjectSummaryChips.tsx`, `ui/src/routes/__tests__/projectRoutes.test.tsx`
- Modify: `ui/src/routes/index.tsx`, `ui/src/components/app/ProjectGuard.tsx`, `ui/src/components/app/ProjectLayout.tsx`, `ui/src/lib/resolveProject.ts`, `ui/src/features/projects/OverviewTab.tsx`
- Test: `ui/src/components/app/__tests__/ProjectGuard.test.tsx`, `ProjectLayoutTitle.test.tsx`

**Interfaces:**
- Consumes: `getRouteTitle`, `useRouteMetadata`.
- Produces:
  - `RecoveryState(props: { title: string; description?: string; onRetry?: () => void; as?: 'h1' | 'h2' })`. It renders the title as a heading (`h1` unless `as` is `'h2'`), the description, a link `Go to Runs` to `/`, a link `Go to Projects` to `/projects`, and a button `Retry` when `onRetry` is set.
  - `useProjectFromParam` also returns `refetch: () => void`.
  - `ProjectSummaryChips(props: { projectId: number })`.

- [ ] **Step 1: Write the failing tests**

`ProjectGuard.test.tsx`: keep the two existing tests, add:

```ts
it('shows a recovery state for an unknown project and stays on the URL', async () => {
  // the project list resolves without id 999; render at /projects/999/analytics
  expect(await screen.findByRole('heading', { name: 'Project not found' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Go to Runs' })).toHaveAttribute('href', '/')
  expect(screen.getByRole('link', { name: 'Go to Projects' })).toHaveAttribute('href', '/projects')
  expect(screen.getByTestId('location')).toHaveTextContent('/projects/999/analytics')
})

it('shows Retry when the project request fails, and recovers', async () => {
  // the project list rejects once, then resolves with project 12; render at /projects/12
  expect(await screen.findByRole('heading', { name: 'Could not load the project' })).toBeVisible()
  expect(screen.queryByRole('heading', { name: 'Project not found' })).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByTestId('outlet')).toBeVisible()
})
```

`projectRoutes.test.tsx` renders `AppRoutes` with a mocked project list (parent `webshop` id 3, child `webshop-web` id 12):

```ts
it.each(['compare?a=1&b=2', 'tests', 'builds/5/defects', 'reports/5', 'trace/x'])(
  'keeps the project header on %s',
  async (path) => {
    renderAt(`/projects/12/${path}`)
    expect(await screen.findByRole('heading', { level: 1, name: 'webshop/webshop-web' })).toBeVisible()
    expect(screen.getByRole('navigation', { name: 'Project sections' })).toBeVisible()
  },
)

it('redirects a slug bookmark of a contextual route to the numeric URL', async () => {
  renderAt('/projects/webshop-web/compare?a=1&b=2')
  await waitFor(() => expect(currentUrl()).toBe('/projects/12/compare?a=1&b=2'))
  expect(screen.getByRole('heading', { level: 1, name: 'webshop/webshop-web' })).toBeVisible()
})

it('keeps the project header on an unknown path inside a project', async () => {
  renderAt('/projects/12/nope')
  expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeVisible()
  expect(screen.getByRole('navigation', { name: 'Project sections' })).toBeVisible()
})
```

`ProjectLayoutTitle.test.tsx`: replace `leaves the title alone on a page below a tab` with:

```ts
it('titles a contextual page from the registry', async () => {
  // render at /projects/12/compare
  await waitFor(() =>
    expect(document.title).toBe(`Build Comparison · webshop/webshop-web — ${env.appTitle}`),
  )
})
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `mise run ui:test -- src/components/app/__tests__/ProjectGuard.test.tsx src/components/app/__tests__/ProjectLayoutTitle.test.tsx src/routes/__tests__/projectRoutes.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement**

- `resolveProject.ts`: return `refetch`, which refetches the project list query.
- `routes/index.tsx`: move the routes `buildDefects`, `projectCompare`, `projectTests`, `projectReport` and `projectTrace` inside `<Route element={<ProjectLayout />}>`. Add a `*` route inside it as well, with `<RecoveryState as="h2" title="Page not found" description="The page you're looking for doesn't exist." />`: the project header already holds the `h1`. The top-level `NotFound` renders the same state without `as`.
- `ProjectGuard.tsx`: remove the toast and the `navigate('/')`. Keep the spinner and the slug redirect. With an error and no project, render `<RecoveryState title="Could not load the project" onRetry={refetch} />`. With no error and no project, render `<RecoveryState title="Project not found" description={`No project with id "${id}".`} />`.
- `ProjectLayout.tsx`: take the title from `getRouteTitle(pathname, { project, parentProject })` instead of the tab lookup and keep the format `${title} · ${formatProjectLabel(project, projects)} — ${env.appTitle}`. Pass `meta={<ProjectSummaryChips projectId={project.project_id} />}` to `PageHeader` for a project without children.
- `ProjectSummaryChips.tsx`: move the chip block of `OverviewTab.tsx` and the two queries it needs (branches, one-entry report history) with their query keys unchanged. It renders nothing without data. Remove the block from `OverviewTab.tsx`.

- [ ] **Step 4: Run the tests and see them pass**

Run: `mise run ui:test -- src/components/app src/routes src/features/projects && mise run ui:typecheck && mise run ui:lint`
Expected: PASS. Existing `OverviewTab` tests that assert the chips move to a `ProjectSummaryChips` test with the same assertions.

- [ ] **Step 5: Commit**

```bash
git add -A ui/src
git commit -m "feat(ui): keep the project header on every project route"
```

---

### Task 4: Safe returns and viewer frames

**Files:**
- Create: `ui/src/lib/returnTo.ts`, `ui/src/lib/returnTo.test.ts`, `ui/src/components/app/ReturnLink.tsx`
- Modify: `ui/src/components/app/Layout.tsx`, `ui/src/components/app/ProjectLayout.tsx`, `ui/src/features/reports/ReportViewerPage.tsx`, `ui/src/features/trace/TraceViewerPage.tsx`, and every link into the five contextual routes
- Test: `ui/src/routes/__tests__/projectRoutes.test.tsx`

**Interfaces:**
- Consumes: `matchRoute`, `isRouteVisible`, `getRouteTitle`, `RouteVisibilityContext`.
- Produces:
  - `interface ReturnToState { returnTo: string }` (pathname + search + hash)
  - `returnState(location: { pathname: string; search: string; hash: string }): ReturnToState`
  - `safeReturnTo(state: unknown, currentPathname: string, visibility: RouteVisibilityContext): string | null`
  - `ReturnLink(props: { fallback: string })`. Link text: `Back to ${getRouteTitle(targetPathname, projectContext)}`.

- [ ] **Step 1: Write the failing tests**

`returnTo.test.ts`:

```ts
const viewer = { roles: ['viewer'] } as const
const here = '/projects/12/reports/5'

it('returns the opening location with its query and hash', () => {
  expect(safeReturnTo({ returnTo: '/projects/12/defects?status=open#top' }, here, viewer)).toBe(
    '/projects/12/defects?status=open#top',
  )
})

it.each(['/', '/projects', '/runs/7/abc1234'])('accepts %s as an origin', (origin) => {
  expect(safeReturnTo({ returnTo: origin }, here, viewer)).toBe(origin)
})

it.each([
  'https://evil.example/x',
  '//evil.example/x',
  '/\\evil.example',
  'javascript:alert(1)',
  '/login',
  '/no/such/page',
  '/projects/12/reports/5',
])('rejects %s', (value) => {
  expect(safeReturnTo({ returnTo: value }, here, viewer)).toBeNull()
})

it.each([null, undefined, 42, 'text', {}, { returnTo: 7 }])('rejects malformed state %p', (state) => {
  expect(safeReturnTo(state, here, viewer)).toBeNull()
})

it('rejects a page the role may not open', () => {
  expect(safeReturnTo({ returnTo: '/admin' }, here, viewer)).toBeNull()
  expect(safeReturnTo({ returnTo: '/admin' }, here, { roles: ['admin'] })).toBe('/admin')
})
```

`projectRoutes.test.tsx`:

```ts
it('offers a return to the opening page with its query', async () => {
  renderAt({ pathname: '/projects/12/reports/5', state: { returnTo: '/projects/12/defects?status=open' } })
  expect(await screen.findByRole('link', { name: 'Back to Defects' })).toHaveAttribute(
    'href',
    '/projects/12/defects?status=open',
  )
})

it('falls back to the project when the return state is forged', async () => {
  renderAt({ pathname: '/projects/12/reports/5', state: { returnTo: '//evil.example' } })
  expect(await screen.findByRole('link', { name: 'Back to Overview' })).toHaveAttribute('href', '/projects/12')
})
```

Also in `projectRoutes.test.tsx`, which renders `Layout` as part of the route tree:

```ts
it.each([
  ['/projects/12/reports/5', false],
  ['/projects/12/trace/x', false],
  ['/projects/12', true],
])('at %s the content inset is %s', async (path, inset) => {
  renderAt(path)
  await screen.findByRole('navigation', { name: 'Project sections' })
  expect(document.getElementById('main-content')?.classList.contains('p-6')).toBe(inset)
})
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `mise run ui:test -- src/lib/returnTo.test.ts src/routes/__tests__/projectRoutes.test.tsx`
Expected: FAIL, `returnTo` module not found.

- [ ] **Step 3: Implement**

- `safeReturnTo` accepts a value only when all of these hold: `state` is an object with a string `returnTo`; it starts with one `/` and has no `\`; its pathname matches a registry route other than `notFound`; that route is visible for `visibility`; the pathname is not `/login`; the pathname differs from `currentPathname`. No history-based return.
- `ReturnLink` reads `useLocation().state` and the auth roles, and links to `safeReturnTo(...) ?? fallback`.
- `ProjectLayout` renders `<ReturnLink fallback={`/projects/${project.project_id}`} />` under the section navigation when the route id is `buildDefects`, `projectCompare`, `projectTests`, `projectReport` or `projectTrace`.
- Entry links: add `state={returnState(location)}` to every link and `navigate` call into those five routes. Find them with `command grep -rnE "reports/|/compare|/tests|trace/|/builds/" ui/src --include=*.tsx | command grep -v __tests__`. Known ones: `OverviewTab.tsx:156`, `FailureSummaryPanel.tsx:98`, `RunFailures.tsx:371`. The previous and next trace controls in `TraceViewerPage.tsx` pass `location.state` on unchanged.
- Viewer frame: when `match.route.contentFrame` is `'full-width'`, `#main-content` in `Layout.tsx` drops `p-6` and becomes `flex min-h-0 flex-col overflow-hidden`; `ProjectLayout` becomes a flex column, keeps `px-6 pt-6` around the header, and lets the outlet fill the rest. In `ReportViewerPage.tsx:42` and `TraceViewerPage.tsx:68` replace `-m-6 flex h-[calc(100vh-6rem)] flex-col` with `flex min-h-0 flex-1 flex-col`. The iframe `src`, `sandbox`, report toggles and trace controls do not change.

- [ ] **Step 4: Run the tests and see them pass**

Run: `mise run ui:test -- src/lib src/routes src/components/app src/features/reports src/features/trace && mise run ui:typecheck && mise run ui:lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A ui/src
git commit -m "feat(ui): add safe return links and a full-width viewer frame"
```

---

### Task 5: Project sections

**Files:**
- Modify: `ui/src/lib/projectNav.ts`, `ui/src/lib/projectNav.test.ts`, `ui/src/components/ui/tabs-nav.tsx`, `ui/src/components/app/ProjectLayout.tsx`, `ui/src/lib/routeRegistry.test.ts`
- Test: `ui/src/components/app/__tests__/ProjectLayout.test.tsx`

**Interfaces:**
- Consumes: `getProjectSection`, `safeReturnTo`, `ProjectSection`.
- Produces, replacing `projectNavItems`:
  - `interface SectionItem { section: ProjectSection; to: string; label: string; 'data-testid': string }`
  - `projectSectionItems(project: ProjectEntry | undefined): SectionItem[]`
  - `projectLocalItems(project: ProjectEntry | undefined, section: ProjectSection | null): NavItem[]`
  - `TabsNavItem` gains `active?: boolean`. When it is defined, it decides the active style and `aria-current` instead of `NavLink`'s own match.

Values:

| Section | Label | Path after `/projects/{id}` | `data-testid` | Local items |
|---------|-------|------------------------------|---------------|-------------|
| `overview` | Overview | (none) | `sidebar-nav-overview` | none |
| `failures` | Failures | `/defects` | `sidebar-nav-failures` | Defects `/defects` `sidebar-nav-defects`; Known Issues `/known-issues` `sidebar-nav-known-issues` |
| `trends` | Trends | `/analytics` | `sidebar-nav-trends` | Analytics `/analytics` `sidebar-nav-analytics`; Timeline `/timeline` `sidebar-nav-timeline` |
| `artifacts` | Artifacts | `/attachments` | `sidebar-nav-attachments` | none |
| `pipelineRuns` (parent only) | Pipeline Runs | (none) | `sidebar-nav-overview` | none |

- [ ] **Step 1: Write the failing tests**

`projectNav.test.ts` (replace the six-tab cases):

```ts
it('gives a leaf project four sections', () => {
  expect(projectSectionItems(leaf).map((i) => [i.section, i.label, i.to])).toEqual([
    ['overview', 'Overview', '/projects/12'],
    ['failures', 'Failures', '/projects/12/defects'],
    ['trends', 'Trends', '/projects/12/analytics'],
    ['artifacts', 'Artifacts', '/projects/12/attachments'],
  ])
})

it('gives a parent project only Pipeline Runs', () => {
  expect(projectSectionItems(parent).map((i) => [i.section, i.label, i.to])).toEqual([
    ['pipelineRuns', 'Pipeline Runs', '/projects/3'],
  ])
})

it('offers local navigation inside Failures and Trends only', () => {
  expect(projectLocalItems(leaf, 'failures').map((i) => i.label)).toEqual(['Defects', 'Known Issues'])
  expect(projectLocalItems(leaf, 'trends').map((i) => i.label)).toEqual(['Analytics', 'Timeline'])
  expect(projectLocalItems(leaf, 'overview')).toEqual([])
  expect(projectLocalItems(leaf, 'artifacts')).toEqual([])
})
```

`routeRegistry.test.ts`:

```ts
it.each([
  ['/projects/12/builds/5/defects', 'failures'],
  ['/projects/12/trace/x', 'artifacts'],
  ['/projects/12/compare', 'overview'],
  ['/projects/12/tests', 'overview'],
])('maps %s to the %s section', (path, section) => {
  expect(getProjectSection(path)).toBe(section)
})
```

`ProjectLayout.test.tsx`:

```ts
it('marks Failures current on Known Issues and shows its local navigation', async () => {
  renderAt('/projects/12/known-issues')
  const sections = await screen.findByRole('navigation', { name: 'Project sections' })
  expect(within(sections).getByRole('link', { name: 'Failures' })).toHaveAttribute('aria-current', 'page')
  expect(within(sections).getAllByRole('link', { current: 'page' })).toHaveLength(1)
  const local = screen.getByRole('navigation', { name: 'Failures' })
  expect(within(local).getByRole('link', { name: 'Known Issues' })).toHaveAttribute('aria-current', 'page')
})

it('keeps the opening section current on a report', async () => {
  renderAt({ pathname: '/projects/12/reports/5', state: { returnTo: '/projects/12/defects' } })
  const sections = await screen.findByRole('navigation', { name: 'Project sections' })
  expect(within(sections).getByRole('link', { name: 'Failures' })).toHaveAttribute('aria-current', 'page')
})

it('marks Overview current on a report opened without an origin', async () => {
  renderAt('/projects/12/reports/5')
  const sections = await screen.findByRole('navigation', { name: 'Project sections' })
  expect(within(sections).getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page')
})

it('changes section through the labelled selector', async () => {
  renderAt('/projects/12')
  await userEvent.click(await screen.findByRole('combobox', { name: 'Project section' }))
  await userEvent.click(screen.getByRole('option', { name: 'Trends' }))
  await waitFor(() => expect(currentUrl()).toBe('/projects/12/analytics'))
})
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `mise run ui:test -- src/lib/projectNav.test.ts src/lib/routeRegistry.test.ts src/components/app/__tests__/ProjectLayout.test.tsx`
Expected: FAIL, `projectSectionItems` is not exported.

- [ ] **Step 3: Implement**

- `projectNav.ts`: the two functions with the table's values. Remove `projectNavItems`, `ALL_NAV_ITEMS` and `PARENT_HIDDEN_TABS`.
- `ProjectLayout.tsx`: the current section is `getProjectSection(pathname, context)`. On `projectReport` it is the section of the safe return location when that location is a route of the same project (its `params.id` equals the project's numeric id), else `overview`. Render the sections with `TabsNav` (`aria-label="Project sections"`, `active` set from the current section, classes `hidden sm:flex`). Render a Radix `Select` from `ui/src/components/ui/select` with the label `Project section` and class `sm:hidden`; a choice navigates to the item's `to`. Render the local items in a second `TabsNav` whose `aria-label` is the section label (`Failures` or `Trends`); it shows on every width.
- `tabs-nav.tsx`: support `active`.

- [ ] **Step 4: Run the tests and see them pass**

Run: `mise run ui:test -- src/lib src/components && mise run ui:typecheck && mise run ui:lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A ui/src
git commit -m "feat(ui): group project pages into four sections"
```

---

### Task 6: Global navigation

**Files:**
- Modify: `ui/src/lib/routeRegistry.ts`, `ui/src/lib/routeRegistry.test.ts`, `ui/src/components/app/AppSidebar.tsx`, `ui/src/components/app/TopBar.tsx`, `ui/src/components/ui/sidebar.tsx`
- Test: `ui/src/components/app/__tests__/AppSidebar.test.tsx`, `ui/src/components/app/__tests__/TopBar.test.tsx` (new)

**Interfaces:**
- Consumes: `getVisibleRoutes`, `getActiveDestination`.
- Produces: `getSidebarGroups(context: RouteVisibilityContext): { id: SidebarGroup; label: string; items: RouteDefinition[] }[]`. Order and labels: `work` Work, `integrations` Integrations, `administration` Administration. A group without visible items is left out.

- [ ] **Step 1: Write the failing tests**

`AppSidebar.test.tsx`:

```ts
it.each([
  ['viewer', ['Runs', 'Projects']],
  ['editor', ['Runs', 'Projects', 'Webhooks']],
  ['admin', ['Runs', 'Projects', 'Webhooks', 'System Monitor', 'Users']],
] as const)('shows a %s exactly these destinations', (role, names) => {
  renderSidebar({ role, mcpEnabled: false })
  expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(names)
})

it('adds Pending Proposals for an admin when MCP is enabled', async () => {
  renderSidebar({ role: 'admin', mcpEnabled: true })
  expect(await screen.findByRole('link', { name: 'Pending Proposals' })).toBeVisible()
})

it('labels only the groups that have items', () => {
  renderSidebar({ role: 'viewer', mcpEnabled: false })
  expect(screen.getByText('Work')).toBeVisible()
  expect(screen.queryByText('Integrations')).toBeNull()
  expect(screen.queryByText('Administration')).toBeNull()
})

it.each([
  ['/', 'Runs'],
  ['/runs/7/abc1234', 'Runs'],
  ['/projects', 'Projects'],
  ['/projects/12/analytics', 'Projects'],
  ['/admin', 'System Monitor'],
  ['/admin/proposals', 'Pending Proposals'],
])('marks one destination current at %s', async (path, name) => {
  renderSidebar({ role: 'admin', mcpEnabled: true, path })
  await screen.findByRole('link', { name: 'Pending Proposals' })
  const current = screen.getAllByRole('link', { current: 'page' })
  expect(current.map((link) => link.textContent)).toEqual([name])
})

it('marks nothing current on Profile', () => {
  renderSidebar({ role: 'admin', mcpEnabled: false, path: '/settings/profile' })
  expect(screen.queryAllByRole('link', { current: 'page' })).toEqual([])
})
```

`TopBar.test.tsx`:

```ts
it('keeps only personal destinations in the account menu', async () => {
  renderTopBar({ role: 'admin' })
  await userEvent.click(screen.getByRole('button', { name: 'User menu' }))
  expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
    'Profile',
    'API Keys',
    'Sign out',
  ])
})
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `mise run ui:test -- src/components/app/__tests__/AppSidebar.test.tsx src/components/app/__tests__/TopBar.test.tsx`
Expected: FAIL: the sidebar lists API Keys and has no group named Work, and the account menu lists Users.

- [ ] **Step 3: Implement**

- Registry: `getSidebarGroups`.
- `AppSidebar.tsx`: render `getSidebarGroups({ roles, capabilities: { mcpEnabled } })`. Each item is a `NavLink` to `route.pattern` with the label `route.sidebarLabel`. An item is active when `getActiveDestination(pathname) === route.activeDestination`; pass that to `SidebarMenuButton isActive` and set `aria-current="page"` from it, not from `NavLink`'s own match. Icons by route id: `runs` `Rows3`, `projects` `Gauge`, `webhooks` `Bell`, `systemMonitor` `Shield`, `pendingProposals` `Inbox`, `users` `UsersRound`. Keep the config query for `mcp_enabled`, the version footer, the collapse tooltips and the keyboard toggle. On a mobile drawer, a click on a destination calls `setOpenMobile(false)`.
- `sidebar.tsx`: the active menu button shows three signals: a Control Blue bar on its left edge, a tonal background, and stronger text and icon colour. Use the tokens that `DESIGN.md` names under Navigation.
- `TopBar.tsx`: remove the Users item from the account menu.

- [ ] **Step 4: Run the tests and see them pass**

Run: `mise run ui:test -- src/components src/lib/routeRegistry.test.ts && mise run ui:typecheck && mise run ui:lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A ui/src
git commit -m "feat(ui): render the sidebar from the route registry"
```

---

### Task 7: Shell, access and focus

**Files:**
- Create: `ui/src/components/app/RouteAccessGate.tsx`, `ui/src/components/app/useRouteHeadingFocus.ts`
- Modify: `ui/src/lib/routeRegistry.ts`, `ui/src/components/app/Layout.tsx`, `ui/src/components/app/TopBar.tsx`, `ui/src/components/app/AppSidebar.tsx`, `ui/src/routes/index.tsx` (`PageLoader`), `ui/src/features/admin/AdminPage.tsx`, `ui/src/features/admin/PendingProposalsPage.tsx`, and the pages listed in step 3
- Test: `ui/src/routes/__tests__/shellRoutes.test.tsx` (new, real route tree), `ui/src/components/app/__tests__/useRouteHeadingFocus.test.tsx` (new), `ui/src/components/app/__tests__/TopBar.test.tsx`

**Interfaces:**
- Consumes: `RecoveryState`, `matchRoute`.
- Produces:
  - `hasMinimumRole(roles: readonly Role[], minimumRole: Role): boolean`, now exported from the registry.
  - `RouteAccessGate()`: renders `<Outlet />` when the role is sufficient, else `<RecoveryState title={`This page needs the ${minimumRole} role`} description="Your account does not have it. Ask an administrator for access." />`.
  - `useRouteHeadingFocus(): void`.

- [ ] **Step 1: Write the failing tests**

`shellRoutes.test.tsx`:

```ts
it('names the required role when a viewer opens /admin', async () => {
  renderAt('/admin', { role: 'viewer' })
  expect(await screen.findByRole('heading', { name: 'This page needs the admin role' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Go to Runs' })).toHaveAttribute('href', '/')
  expect(screen.queryByRole('heading', { name: 'System Monitor' })).toBeNull()
})

it('lets an admin open /admin', async () => {
  renderAt('/admin', { role: 'admin' })
  expect(await screen.findByRole('heading', { name: 'System Monitor' })).toBeVisible()
})

it('moves focus to the heading of a lazily loaded page', async () => {
  renderAt('/', { role: 'viewer' })
  await userEvent.click(await screen.findByRole('link', { name: 'Projects' }))
  await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Projects' })).toHaveFocus())
})

it('announces the page loader', () => {
  renderAt('/projects', { role: 'viewer' })
  expect(screen.getByRole('status')).toHaveTextContent('Loading page')
})

it('names every navigation region differently', async () => {
  renderAt('/projects/12/known-issues', { role: 'admin' })
  await screen.findByRole('navigation', { name: 'Project sections' })
  const names = screen.getAllByRole('navigation').map((nav) => nav.getAttribute('aria-label'))
  expect(names).toContain('Main')
  expect(new Set(names).size).toBe(names.length)
})
```

`useRouteHeadingFocus.test.tsx`, with this harness in a `MemoryRouter` that starts at `/a`:

```tsx
function Harness() {
  useRouteHeadingFocus()
  return (
    <div id="main-content">
      <Link to="/b">plain</Link>
      <Link to="/b" state={{ keepFocus: true }}>keep</Link>
      <Routes>
        <Route path="/a" element={<h1>Page A</h1>} />
        <Route path="/b" element={<h1>Page B</h1>} />
      </Routes>
    </div>
  )
}

it('moves focus to the page heading after a navigation', async () => {
  await userEvent.click(screen.getByRole('link', { name: 'plain' }))
  expect(screen.getByRole('heading', { name: 'Page B' })).toHaveFocus()
})

it('leaves focus alone on first load', () => {
  expect(screen.getByRole('heading', { name: 'Page A' })).not.toHaveFocus()
})

it('leaves focus alone when the navigation asks to keep it', async () => {
  await userEvent.click(screen.getByRole('link', { name: 'keep' }))
  expect(screen.getByRole('heading', { name: 'Page B' })).not.toHaveFocus()
  expect(screen.getByRole('link', { name: 'keep' })).toHaveFocus()
})
```

`TopBar.test.tsx`:

```ts
it('names the product in the top bar', () => {
  renderTopBar({ role: 'viewer' })
  expect(screen.getByRole('link', { name: 'AllureDeck' })).toHaveAttribute('href', '/')
})

it.each([
  ['MacIntel', '⌘K'],
  ['Linux x86_64', 'Ctrl K'],
])('shows the search shortcut for %s', (platform, hint) => {
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform)
  renderTopBar({ role: 'viewer' })
  expect(screen.getByRole('button', { name: 'Search' })).toHaveTextContent(hint)
})
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `mise run ui:test -- src/routes/__tests__/shellRoutes.test.tsx src/components/app/__tests__/useRouteHeadingFocus.test.tsx src/components/app/__tests__/TopBar.test.tsx`
Expected: FAIL.

- [ ] **Step 3: Implement**

- `RouteAccessGate` replaces `<Outlet />` in `Layout.tsx`. It checks only the role with `hasMinimumRole`; the MCP capability check stays in `PendingProposalsPage`. Remove the whole-page `isAdmin` blocks at `AdminPage.tsx:12` and `PendingProposalsPage.tsx:478`.
- `useRouteHeadingFocus`, called in `Layout`: after `location.pathname` changes, focus the `h1` inside `#main-content` with `tabindex="-1"` and `preventScroll`. If the heading is not there yet because a lazy page is loading, wait for it with a `MutationObserver` and stop on the next navigation. Skip the first render. Skip when `location.state?.keepFocus` is true. `AppSidebar` passes `state={{ keepFocus: true }}` on its links while the mobile drawer is open, so the drawer returns focus to its trigger.
- `TopBar.tsx`: the home link holds the mark with an empty `alt` and the visible text `AllureDeck`. The search hint is `⌘K` when `navigator.platform` starts with `Mac`, else `Ctrl K`.
- `PageLoader`: `role="status"` with the visually hidden text `Loading page`.
- Navigation names: the sidebar navigation has `aria-label="Main"`.
- Inset: remove the outer `p-6` from these page roots, keeping `space-y-6`: `AdminPage.tsx:17`, `PendingProposalsPage.tsx:391` and `:553`, `ComparePage.tsx:110` and `:130`, `DashboardPage.tsx:175` and `:216`, `ProfilePage.tsx:197` and `:204`, `UsersPage.tsx:118`, `APIKeysPage.tsx:23`, `WebhooksPage.tsx:44`, `TestHistoryPage.tsx:56` and `:78`.

- [ ] **Step 4: Verify the inset and run the tests**

Run: `command grep -rnE 'className="(space-y-6 )?p-6"' ui/src/features`
Expected: no output.

Run: `mise run ui:test -- src/components src/routes src/features/admin src/features/settings && mise run ui:typecheck && mise run ui:lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A ui/src
git commit -m "feat(ui): gate pages by role and focus the heading after navigation"
```

---

### Task 8: Projects hierarchy browser

**Files:**
- Create: `ui/src/features/dashboard/components/tree.ts`, `ui/src/features/dashboard/components/tree.test.ts`
- Modify: `ui/src/features/dashboard/DashboardPage.tsx`, `components/DashboardHeader.tsx`, `components/DashboardTable.tsx`, `components/DashboardProjectRow.tsx`, `components/sort.ts`
- Test: `ui/src/features/dashboard/__tests__/DashboardPage.test.tsx`

**Interfaces:**
- Produces: `buildProjectTree(projects: readonly DashboardProjectEntry[], search: string, sortField: SortField, sortDir: SortDir): { rows: DashboardProjectEntry[]; forcedOpen: ReadonlySet<number> }`.
  - A parent is an entry with `is_group` or with children.
  - `rows` holds the parents first, then the standalone projects. The existing sort applies inside each of the two groups.
  - The search ignores case and reads `display_name` and `slug`. A parent that matches stays with all its children. A parent with a matching child stays with only the matching children, and its id is in `forcedOpen`. A standalone project stays when it matches.
  - An empty search keeps everything and leaves `forcedOpen` empty.

- [ ] **Step 1: Write the failing tests**

`tree.test.ts`, with `shop` (id 1, children `api` id 2 and `mobile` id 3), `bank` (id 4, child `api` id 5) and standalone `alpha` (id 6):

```ts
it('puts parents before standalone projects', () => {
  expect(buildProjectTree(projects, '', 'name', 'asc').rows.map((r) => r.slug)).toEqual(['bank', 'shop', 'alpha'])
})

it('keeps the parent of a matching child, opens it, and hides the other children', () => {
  const tree = buildProjectTree(projects, 'MOBILE', 'name', 'asc')
  expect(tree.rows.map((r) => r.slug)).toEqual(['shop'])
  expect(tree.rows[0]?.children?.map((c) => c.slug)).toEqual(['mobile'])
  expect([...tree.forcedOpen]).toEqual([1])
})

it('keeps all children of a matching parent without opening it', () => {
  const tree = buildProjectTree(projects, 'bank', 'name', 'asc')
  expect(tree.rows[0]?.children?.map((c) => c.slug)).toEqual(['api'])
  expect(tree.forcedOpen.size).toBe(0)
})

it('shows both parents when two children share a name', () => {
  const tree = buildProjectTree(projects, 'api', 'name', 'asc')
  expect(tree.rows.map((r) => r.slug)).toEqual(['bank', 'shop'])
  expect([...tree.forcedOpen].sort()).toEqual([1, 4])
})

it('returns no rows for a search without a match', () => {
  expect(buildProjectTree(projects, 'zzz', 'name', 'asc').rows).toEqual([])
})
```

`DashboardPage.test.tsx`. The file's `mockData` holds `proj-alpha` (id 1), `proj-beta` (id 2) and the parent `group-one` (id 3) with `child-a` and `child-b`. Its helper is `renderPage(roles = [], data = mockData)`; give it a third parameter `url = '/projects'`. `manyStandalone(n)` is a new helper in the file that returns `n` standalone entries in the shape of `mockData`.

```ts
it('has one search field and no Grouped or All switch', async () => {
  renderPage()
  await screen.findByRole('table')
  expect(screen.getAllByRole('textbox')).toHaveLength(1)
  expect(screen.queryByLabelText('View mode')).toBeNull()
})

it('links a parent name to its project page', async () => {
  renderPage()
  expect(await screen.findByRole('link', { name: /group-one/ })).toHaveAttribute('href', '/projects/3')
})

it('restores the manual expansion when the search is cleared', async () => {
  renderPage()
  const search = await screen.findByRole('textbox', { name: 'Search projects' })
  await userEvent.click(screen.getByRole('button', { name: 'Expand group-one' }))
  await userEvent.type(search, 'proj-beta')
  expect(screen.queryByText('child-a')).toBeNull()
  await userEvent.clear(search)
  expect(screen.getByText('child-a')).toBeVisible()
})

it('says so when the search matches nothing', async () => {
  renderPage()
  await userEvent.type(await screen.findByRole('textbox', { name: 'Search projects' }), 'zzz')
  expect(screen.getByText('No projects match "zzz"')).toBeVisible()
})

it('renders 300 projects in one table', async () => {
  renderPage([], manyStandalone(300))
  await screen.findByRole('table')
  const body = screen.getAllByRole('rowgroup')[1]
  expect(within(body!).getAllByRole('row')).toHaveLength(300)
})

it('opens the parent named by an old ?group= link', async () => {
  renderPage([], mockData, '/projects?group=3')
  expect(await screen.findByText('child-a')).toBeVisible()
})
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `mise run ui:test -- src/features/dashboard`
Expected: FAIL, `tree` module not found.

- [ ] **Step 3: Implement**

- `tree.ts` as specified.
- `DashboardPage.tsx`: replace the `viewMode` and drill-down logic with `buildProjectTree`. A parent row is open when its id is in `expandedGroups` or in `forcedOpen`; the search never writes to `expandedGroups`. Read `?group=<id>` once to seed `expandedGroups`; nothing else uses it.
- Remove `viewMode`, `ViewMode`, the `Segmented` switch, `groupId`, `onClearGroup`, `onDrillDown` and the drilled-down title from `DashboardHeader`, `DashboardTable`, `DashboardProjectRow` and `sort.ts`.
- A parent's name links to `/projects/<project_id>`, as a leaf's name does. Only the chevron expands the row.
- Keep the loading, empty and error states, the single role-based create action, numeric project links and the sort controls. The filtered-empty state reads `No projects match "<search>"`.

- [ ] **Step 4: Run the tests and see them pass**

Run: `mise run ui:test -- src/features/dashboard src/features/projects && mise run ui:typecheck && mise run ui:lint`
Expected: PASS. Remove the two existing tests of removed behaviour: `clicking the group name triggers drill-down (not chevron expand)` and `switches to the flat "All" view: children as rows, no groups or chevrons`.

- [ ] **Step 5: Commit**

```bash
git add -A ui/src/features/dashboard
git commit -m "feat(ui): show projects as one searchable hierarchy table"
```

---

### Task 9: Explicit reorganize mode

**Files:**
- Modify: `ui/src/features/dashboard/DashboardPage.tsx`, `components/DashboardHeader.tsx`, `components/DashboardTable.tsx`, `ui/src/features/projects/components/DndProjectProvider.tsx`
- Test: `ui/src/features/dashboard/__tests__/DashboardPage.test.tsx`

**Interfaces:**
- Produces:
  - `DndProjectProvider` props gain `enabled: boolean`. When it is false the provider registers no sensors and `isProjectDraggable` returns false for every id.
  - `DashboardTable` props gain `reorganizing: boolean`. It passes `enabled={isAdmin && reorganizing}` to the provider at `DashboardTable.tsx:46`.
  - `DashboardHeader` props gain `reorganizing: boolean` and `onReorganizeChange: (on: boolean) => void`.

- [ ] **Step 1: Write the failing tests**

The row spreads its drag attributes at `DashboardProjectRow.tsx:87`. If that element is not the table row, filter that element's role instead.

```ts
const draggableRows = () =>
  screen.getAllByRole('row').filter((row) => row.getAttribute('aria-roledescription') === 'draggable')

it('offers Reorganize to administrators only', async () => {
  renderPage(['editor'])
  await screen.findByRole('table')
  expect(screen.queryByRole('button', { name: 'Reorganize' })).toBeNull()
})

it('makes rows draggable only between Reorganize and Done', async () => {
  renderPage(['admin'])
  await screen.findByRole('table')
  expect(draggableRows()).toHaveLength(0)
  await userEvent.click(screen.getByRole('button', { name: 'Reorganize' }))
  expect(screen.getByRole('status')).toHaveTextContent('Reorganizing projects')
  expect(draggableRows().length).toBeGreaterThan(0)
  await userEvent.click(screen.getByRole('button', { name: 'Done' }))
  expect(draggableRows()).toHaveLength(0)
})
```

- [ ] **Step 2: Run the tests and see them fail**

Run: `mise run ui:test -- src/features/dashboard`
Expected: FAIL, no button named Reorganize.

- [ ] **Step 3: Implement**

`DashboardPage` holds `reorganizing` in `useState(false)`. The header shows `Reorganize` to administrators; in the mode it shows a `role="status"` text `Reorganizing projects` and a `Done` button. Rows already take their drag attributes from `isProjectDraggable` (`DashboardProjectRow.tsx:60`), and `NoGroupDropZone` already shows only during a drag, so neither file changes. The drop mutation, its invalidation and the row actions do not change. There is no staged save.

- [ ] **Step 4: Run the tests and see them pass**

Run: `mise run ui:test -- src/features/dashboard src/features/projects && mise run ui:typecheck && mise run ui:lint`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add -A ui/src/features
git commit -m "feat(ui): reorganize projects in an explicit mode"
```

---

### Task 10: Gate and handoff

**Files:**
- Modify: the progress file; `/home/mkutlak/WORK/kutlak/ALLURE/TRACKER.md` (outer workspace, not in this repository)

- [ ] **Step 1: Run the full UI gate**

Run: `mise run ui:check && mise run ui:build`
Expected: `ui:check` runs typecheck, lint and the tests with coverage, and all pass; coverage stays at or above the floors in `ui/vitest.config.ts` (lines 67, functions 62, branches 65, statements 66); the build succeeds. Do not lower a floor.

- [ ] **Step 2: Look at the result in a browser**

Start the API with `mise run api:run` and the UI with `mise run ui:dev`, open `http://localhost:7474`, and check each line. If the API does not start locally, record that under `Open failures` and leave this step to Martin.

- The sidebar shows Work, Integrations and Administration, and one highlighted destination.
- The account menu holds Profile, API Keys and Sign out.
- Runs and Projects show no breadcrumb bar. A project page shows `Projects / parent / child`.
- A leaf project shows Overview, Failures, Trends and Artifacts, with the summary chips in the header.
- A report opened from a project shows the project header, a `Back to ...` link, and the viewer at full width.
- The projects list is one table. Reorganize appears for an administrator only.

Record what differs in the progress file under `Open failures`.

- [ ] **Step 3: Request the whole-branch review**

Use superpowers:requesting-code-review on `main..dev-v2`. Fix Critical and Important findings, then rerun step 1.

- [ ] **Step 4: Record the state**

Update the progress file: tasks done, open failures, and the input for the second plan (spec sections Runs Workspace, Responsive Behavior, Accessibility, and the E2E list in Test Strategy). Add an entry to `/home/mkutlak/WORK/kutlak/ALLURE/TRACKER.md` and keep that file under 300 lines.

```bash
git add docs/superpowers/plans && git commit -m "docs: record navigation and projects progress"
```

Do not merge and do not push.

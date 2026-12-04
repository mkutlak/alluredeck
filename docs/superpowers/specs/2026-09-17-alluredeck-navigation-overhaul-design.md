# AllureDeck Navigation Overhaul Design

Status: design approved 2026-09-17. Restart section added 2026-12-03, pending review.

Date: 2026-09-17, updated 2026-12-03 and 2026-12-04

## Purpose

This design replaces the current navigation model while keeping the existing API behavior.

The new interface keeps Runs as the daily home. It gives users one reliable location model across the sidebar, breadcrumbs, project navigation, and page titles.

The work evolves the Calm Control Room visual system. It does not replace the product identity or the current frontend stack.

## Restart, December 2026

### State

Work on this design stopped on 2026-09-19 inside task 3 of the plan. `main` then moved 162 commits. 71 of them change `ui/`.

- Branch `feat/navigation-overhaul` forks from `9af94c8`. It holds three commits: the plan, the route registry (task 1), and registry-driven breadcrumbs (task 2).
- Worktree `.worktrees/navigation-overhaul` holds an uncommitted attempt at task 3. It changes `ProjectGuard.tsx`, `ProjectLayout.tsx`, `resolveProject.ts`, `routes/index.tsx` and their tests.
- The September plan is `docs/superpowers/plans/2026-09-19-navigation-overhaul.md` on that branch.

The rest of this document is still the target. Martin confirmed this on 2026-12-03. He considered a from-zero UI rewrite and dropped it: the problems are in the shell and the projects pages, not in the feature pages.

### Approaches

Three ways to restart were considered.

- **A. Port, then continue.** Create `dev-v2` from current `main`. Carry over the September commits, resolve the conflicts, then continue from task 3. A dry-run merge shows that `routeRegistry.ts`, `routeRegistry.test.ts` and `useRouteMetadata.ts` (713 lines) carry over without conflict. `BreadcrumbBar.tsx`, `BreadcrumbBar.test.tsx` and `routes/index.tsx` conflict.
- **B. Start again from task 1.** Same design, none of the September code. It rewrites 713 lines that already have tests, with no gain.
- **C. Rebase `feat/navigation-overhaul` in place.** Same conflicts as A, with the uncommitted task 3 files in the way.

Martin picked A.

### Decisions

Martin's decisions:

- Finish this design. Do not rewrite the UI from zero.
- Use approach A on a branch named `dev-v2`.
- Allow edits to existing tests where this design changes the behaviour they assert. See Test Strategy.
- Hide the breadcrumb bar when the trail has one item. See Breadcrumb Bar.

Martin's decisions of 2026-12-04, taken before the second plan (`docs/superpowers/plans/2026-12-04-runs-validation-and-e2e.md`):

- The runs feed gets no failure preview and no `Show all N failures` label. The row that `main` added in October already shows what failed before a click. See Runs Workspace.
- The registry has no mobile label. No component read the field. See Route Registry.
- `e2e/` gets one development dependency, `@axe-core/playwright` at an exact version, for the WCAG and contrast scan. The UI gets no new dependency.

Claude's calls, open to correction:

- `dev-v2` merges into `main` once, when all tasks are done. `main` releases automatically, so a task-by-task merge would release a half-changed navigation.
- Merge `main` into `dev-v2` regularly, so the branch does not drift a second time.
- The uncommitted task 3 attempt is reference material only. `main` rewrote the same files and tests, and the attempt had no review.
- `feat/navigation-overhaul` and its worktree stay untouched until `dev-v2` merges.
- The September plan is input. A new plan is written against current `main`.
- Order of work: tasks 1 to 7, then 11 and 12, then 8 to 10, then 13 and 14. Tasks 8 to 10 change the runs feed, which is outside the navigation and projects problems that prompted the restart.
- The registry's access rule drives two things: which sidebar items a user sees, and one shared permission-denied state in the shell. That state names the required role and links to Runs and Projects. It replaces the whole-page `isAdmin` checks in `AdminPage.tsx` and `PendingProposalsPage.tsx`. Who can open which page does not change.
- The status summary in the project header uses the query that feeds the summary chips in `OverviewTab.tsx` today. The chips move into the header and do not repeat on Overview. A project without that data shows no summary.
- The large-list state of the Projects workspace has no special interface. The same table renders every row and the page scrolls. A test with a few hundred projects covers it.

### What changed on `main` since September

The port must keep everything `main` fixed. A regression of one of these items is a failure, even if the new navigation works.

- **New route.** `/runs/:groupId/:runKey` renders `RunPage`. The registry needs an entry for it. See Runs Workspace.
- **Breadcrumbs.** `main` moved the breadcrumb map into `ui/src/components/app/breadcrumbs.ts` (`buildBreadcrumbs`). It fixed the Projects link, truncation of long names and the loading skeleton in `BreadcrumbBar.tsx`. The port keeps those rendering fixes. Registry selectors replace the map in `breadcrumbs.ts`, so that one route map remains.
- **Project guard.** `ProjectGuard.tsx` now redirects a slug URL to the numeric URL and keeps the tab, query and hash. Task 3 keeps this redirect. The toast and redirect for an unknown project is still there, and task 3 still replaces it.
- **Document title.** `ProjectLayout.tsx` sets the document title for each tab. Registry titles replace this. Only one place sets the title.
- **Shell.** `Layout.tsx` already has a skip link and a focusable `#main-content` with the `p-6` inset. What remains is the second inset that global pages add: the Projects list sits 48 pixels in, a project page 24 pixels.
- **Account menu.** It already holds Profile, API Keys, Users (administrators) and Sign out. What remains: remove Users from the menu, and remove API Keys from the sidebar.
- **Sidebar.** Unchanged since September. It has the groups Home and Administration and does not use a registry.
- **Projects list and project sections.** Unchanged in structure: the Grouped and All switch, and six flat tabs. The tab model is `ui/src/lib/projectNav.ts`.
- **Runs feed.** Reworked in October. Branch and group filters share one row and live in the URL. Failures carry origin tags. Rows support keyboard navigation. Passing rows have no disclosure control. The page title is still `Runs`. Tasks 8 to 10 must be checked against this code before they are planned, because the feed already meets some of their requirements.
- **Tests.** `main` pruned the UI tests on 2026-09-25 and 2026-09-26. See Test Strategy.
- **Screenshots.** `docs/screenshots/` was refreshed on 2026-10-26 and shows the current shell.
- **Dependencies.** React Router stays on major version 8 (`^8.3.1` in September, `^8.5.1` now). The registry uses `matchPath` from `react-router`.

### Left to the builder

- How to resolve the three conflicted files.
- Whether `breadcrumbs.ts` stays as a thin adapter over the registry or is deleted.
- How much of tasks 8 to 10 remains after the check against the current runs feed.
- The task breakdown of the new plan.

## Users and Operating Mode

The interface uses Operate mode. Operate mode helps a user complete a task with little distraction.

QA engineers and developers inspect pipeline health, find failures, and open detailed evidence. Administrators manage users, system operations, and integrations.

Users often arrive during a failed CI run. They need fast orientation, visible failure evidence, and a reliable return path.

## Problems

The current interface has five structural problems.

- Breadcrumbs report incorrect locations and link Projects to Runs.
- Sidebar items do not show the intended active state.
- Personal, integration, and administration destinations appear in the same group.
- Deep project routes can lose the project header and project navigation.
- Global pages and project pages use different content padding.

Status on `main` at 2026-12-03: the Projects breadcrumb links to `/projects` (commit `d7794a7`), and pages outside Projects and Runs show no breadcrumb bar. The other parts of these five problems remain.

## Goals

- Keep Runs as the default route and daily workspace.
- Keep all current API requests and response contracts.
- Give every route one correct title, breadcrumb, active state, and access rule.
- Reduce repeated destinations and visible choices.
- Keep project context visible on every project route.
- Show useful failure evidence before users open a detailed report.
- Support desktop, mobile, keyboard use, screen readers, and 200 percent zoom.
- Give AllureDeck a stronger visual identity without a full theme replacement.

## Non-Goals

- Do not change API behavior or database behavior.
- Do not redesign the embedded Allure or Playwright report viewers.
- Do not change authentication, permissions, or role definitions.
- Do not add a new component library or state library.
- Do not add user-defined navigation or dashboard customization.
- Do not add a new project hierarchy level.

## Design Principles

### One location model

Each route has one name and one place in the hierarchy. The sidebar, breadcrumb, page title, and mobile navigation use that same definition.

### Stable global navigation

The sidebar does not change when the user opens a project. Project navigation stays inside the project workspace.

### Evidence before controls

Failure evidence receives more attention than configuration controls. The interface shows the next useful fact before it offers more options.

### One control zone per purpose

Each page has one header, one action area, and at most one filter row. Secondary controls use menus or local subnavigation.

### Preserve context

Project context means the visible project identity and return path. Every project route keeps this context, including reports, traces, tests, and comparison pages.

## Global Information Architecture

The global sidebar contains stable destinations only.

### Work

- Runs
- Projects

### Integrations

Editors and administrators see this group.

- Webhooks

### Administration

Administrators see this group.

- System Monitor
- Pending Proposals, when MCP is enabled
- Users

The account menu contains personal destinations only.

- Profile
- API Keys
- Sign out

The theme control remains in the top bar. Creation actions remain role-based and use one Create menu.

## Route Registry

A route registry is the source for navigation labels.

The registry does not replace React Router. It provides display and access metadata for the existing route tree.

Each registry entry contains these values.

- Stable route identifier
- React Router match pattern
- Page title
- Breadcrumb label and parent
- Sidebar group and sidebar label
- Active destination identifier
- Required role or capability
- Project-context requirement

The September list also had a mobile label. It was removed on 2026-12-04, because the mobile drawer and the section select show the same labels as the desktop.

The registry covers every authenticated route. Unknown routes use the not-found definition.

The sidebar and breadcrumb components do not contain separate route maps. They read route matches from the registry.

Runs uses an exact `/` match. Projects stays active for `/projects` and all project routes.

## Global Shell

### Top Bar

The top bar shows the AllureDeck mark and name. The mark uses the accessible name `AllureDeck`.

The right side contains search, the Create menu, theme control, and account menu. It does not contain project selection or project section navigation.

Search keeps the current command interface. Its keyboard hint adapts to the user platform when the browser exposes that information.

### Sidebar

The expanded sidebar is the desktop default. It shows text labels and the current application version.

The active item uses three signals.

- A Control Blue accent bar
- A quiet tonal background
- Stronger text and icon color

The sidebar keeps the current keyboard toggle. It stores the current collapse preference through the existing preference system.

### Breadcrumb Bar

The breadcrumb shows the real route hierarchy. It never uses Projects as a generic root.

Global examples include `Administration / Users` and `Integrations / Webhooks`. Project examples include `Projects / Parent / Child / Failures / Known Issues`.

The bar is hidden when the trail has one item. This applies to Runs, Projects, Profile and API Keys, where the item would only repeat the page title.

Profile and API Keys have no parent item. The Failures item links to `/projects/:id/defects`. The Trends item links to `/projects/:id/analytics`.

Middle items can truncate when space is limited. The current item remains visible.

### Content Frame

The shell owns the 24-pixel content inset. Pages do not add a second outer inset.

Full-width report content can request an explicit full-width frame. The route definition controls that exception.

## Runs Workspace

The sidebar label remains Runs. The page title is Pipeline runs.

The page description states that the feed shows recent pipeline activity across project groups.

The filter row contains project group and branch controls. Runs remain ordered from newest to oldest.

Each run summary shows these values.

- Project group
- Branch and commit
- Run time
- Suite health
- Test totals
- Duration
- Overall status

Passing runs do not show a failure disclosure control.

Failed runs show their failing suites and the failure counts by origin before user action. The row opens on a click, and the client loads the detailed failure list then. It uses the existing failed-test endpoint and TanStack Query caching. Expanded content keeps the current detailed failure presentation.

The September design also had a one-failure preview in each closed row and a `Show all N failures` label. Martin dropped both on 2026-12-04: the October row already shows what failed, and a preview costs one more request for each failing run.

The Runs workspace includes loading, empty, filtered-empty, page-error, and pagination states. A page error shows under the filter row, keeps the filters, and offers a retry action.

Each run has its own page at `/runs/:groupId/:runKey`. `main` added this page in October 2026. The page belongs to Runs, and the sidebar keeps Runs active on it. The breadcrumb stays `Runs / <project group> / <run>`, as on `main`.

## Projects Workspace

Projects is a hierarchy browser for parent, child, and standalone projects.

The page uses one search field, one grouped table, and one role-based creation action. It removes the Grouped and All view switch.

Parent projects appear before standalone projects. Each parent row expands to show its child projects.

Search matches parent and child names. A matching child keeps its parent visible for context.

Project reorganization remains available to administrators. A named Reorganize action enters an explicit edit mode for drag and drop.

The Projects workspace includes loading, empty, filtered-empty, error, long-name, large-list, and permission states.

## Project Workspace

The project header stays visible at the start of every project page. It contains the project name, parent relationship, status summary, and one actions menu.

Leaf projects use four primary sections.

- Overview
- Failures
- Trends
- Artifacts

Failures contains Defects and Known Issues. Trends contains Analytics and Timeline. Artifacts opens Attachments.

The existing URLs stay valid.

- `/projects/:id` opens Overview.
- `/projects/:id/defects` opens Failures with Defects selected.
- `/projects/:id/known-issues` opens Failures with Known Issues selected.
- `/projects/:id/analytics` opens Trends with Analytics selected.
- `/projects/:id/timeline` opens Trends with Timeline selected.
- `/projects/:id/attachments` opens Artifacts.

Parent projects use Pipeline Runs as their only primary section. They do not show leaf-project sections.

Compare, Tests, reports, traces, and build defects remain contextual routes. They render inside the project context frame.

Reports and traces keep the project header and the section navigation above the viewer. The viewer takes the full remaining width and height, without the 24-pixel inset.

These routes show a clear return action. The action returns to the page that opened the route when that location is safe.

If no safe location exists, the action returns to the project Overview or Pipeline Runs page.

## Responsive Behavior

Desktop uses the expanded sidebar and horizontal project navigation.

Medium screens can use the collapsed sidebar. Tooltips expose labels for collapsed destinations.

Mobile uses a drawer for global navigation. A destination selection closes the drawer and moves focus to the heading of the new page. Closing the drawer without a selection returns focus to its trigger.

Mobile replaces the four primary project sections with a labeled section selector. Failures and Trends keep their two-item local navigation.

Breadcrumbs preserve the current item and truncate middle items. Long technical values use safe truncation with a full-value tooltip.

No route creates horizontal page scrolling at 320 CSS pixels or 200 percent zoom.

## Visual Direction

The design keeps the Cool Console palette, Control Blue actions, and semantic result colors.

The shell uses stronger tonal separation between navigation, content, and temporary layers. Borders remain more important than shadows.

The top bar shows the AllureDeck wordmark. The existing gopher illustration can appear in first-run empty states for Runs and Projects.

Inter remains the interface font. JetBrains Mono remains limited to commits, identifiers, paths, durations, and technical values.

Status never depends on color alone. Each status uses text, an icon, a shape, or a combination of these signals.

Motion remains brief and functional. It supports drawers, disclosure, loading transitions, and focus movement.

## Accessibility

Every navigation region has a unique accessible name. Active links use `aria-current="page"` and a visible active style.

A skip link moves focus to the main content. Route changes move focus to the page heading.

Loading, success, and error changes use appropriate live regions. The page loader includes an announced status.

All controls support keyboard use. Focus returns to the opening control after drawers, menus, and dialogs close, except after a navigation, when it moves to the page heading.

Touch targets have a minimum 44-by-44 CSS pixel area on touch layouts.

Text and control contrast meet WCAG 2.2 AA. The design supports reduced motion and 200 percent zoom.

## Error and Edge States

An unresolved project shows a project-not-found state. It offers links to Runs and Projects.

The global not-found page offers the same recovery routes. It does not redirect automatically.

Permission errors explain the required role and provide a safe return action. They do not hide the reason behind a generic error.

An error in the failure list of an opened run does not block the Runs feed. The row keeps its failure count and offers a retry action.

A failed feed request shows an error with a retry action. It does not show the empty state.

Long names, missing optional metadata, large result counts, and slow requests preserve the page hierarchy.

## Frontend Boundaries

The implementation stays inside the current React frontend. It uses React Router, Radix UI, Tailwind CSS, Lucide, Zustand, and TanStack Query.

The route registry belongs in `ui/src/lib/`. It does not import page components or API clients.

The global shell remains in `ui/src/components/app/`. Project navigation stays near `ProjectLayout` and its navigation model.

Runs and Projects keep their current feature folders. Shared navigation primitives remain in `ui/src/components/ui/`.

The implementation does not add a new runtime dependency.

## API and Data Constraints

All API paths, request payloads, response payloads, and access rules remain unchanged.

The Runs feed keeps the current feed and failed-test requests. The Projects workspace keeps the current dashboard and project mutation requests.

The overhaul can change query timing and presentation. It cannot change server meaning or require a migration.

## Migration

Existing bookmarks remain valid because project section URLs do not change.

The deprecated `/dashboard` redirect continues to point to `/projects`.

The implementation removes duplicate sidebar links only after the account menu contains Profile and API Keys.

The implementation moves deep routes into the project context frame before it replaces project navigation.

The repository replaces the stale navigation screenshots after the new shell passes functional tests.

## Test Strategy

Use test-driven development for each behavior change.

Add unit tests for route matching, breadcrumb generation, active navigation, role visibility, and project section grouping.

Add component tests for mobile selection, drawer focus return, and error states. Check responsive overflow in a real browser, because jsdom has no layout.

Add E2E coverage for these user journeys.

- Open Runs, filter the feed, and inspect a failure.
- Open Projects, expand a group, and enter a child project.
- Move between the four project sections without losing project context.
- Open Compare, Tests, a report, and a trace, then return safely.
- Open Profile, API Keys, Webhooks, and administration pages with correct role visibility.
- Use the shell with keyboard navigation and a mobile viewport.

Create current desktop and mobile screenshots after the E2E flows pass.

Repository rules require explicit user permission before changes to existing tests. Martin gave this permission in September for scoped edits to existing navigation tests. He confirmed it again for `dev-v2` on 2026-12-03. Existing tests may be edited where this design changes the behaviour they assert. Tests of unrelated features stay untouched. No test is weakened to hide a defect.

Follow `ui/CLAUDE.md`: coverage is a floor, not a goal. Do not add render-only or change-detector tests. The test lists in the September plan are an upper limit, not a quota.

## Acceptance Criteria

- Runs opens at `/` and shows Pipeline runs as the page title.
- Projects opens at `/projects` and remains active on all project routes.
- Every authenticated route has a correct title.
- Every route with a trail of two or more items shows a correct breadcrumb. A route with a one-item trail shows no breadcrumb bar.
- No breadcrumb label links to a different named destination.
- The sidebar shows one visible active destination.
- Personal destinations appear only in the account menu.
- Administration contains only administrator destinations.
- Every project route keeps project context or uses an intentional full-width frame with a return path.
- Leaf projects show four primary sections.
- Current project URLs remain valid.
- Passing runs show no failure disclosure.
- Failed runs show their failing suites before user action.
- Desktop and mobile layouts have no unintended horizontal scrolling.
- Keyboard users can operate every navigation control.
- The UI quality gate and navigation E2E tests pass.
- New screenshots match the implemented navigation model.

## Approved Decisions

- Use Runs as the primary entry point.
- Evolve the current visual system instead of replacing it.
- Keep API behavior unchanged.
- Use a route-model overhaul instead of workspace switching.
- Keep a small global sidebar and contextual project navigation.
- Finish this design instead of a from-zero UI rewrite (2026-12-03).
- Restart on a `dev-v2` branch from current `main` and port the September commits (2026-12-03).
- No failure preview on the runs feed, no mobile label in the registry, and `@axe-core/playwright` as a pinned development dependency of `e2e/` (2026-12-04).

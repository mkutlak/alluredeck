# Navigation and projects: progress

Plan: `docs/superpowers/plans/2026-12-03-navigation-and-projects.md`. Branch `dev-v2`, worktree `.worktrees/dev-v2`.

## Done

- Worktree and branch created from `main` at `f4cdc6d`. Tools and UI dependencies installed.
- Task 1: route registry ported (`1a44615`) and the run page registered (`c9eb682`).
- Task 2: breadcrumb bar reads the registry (`fccdc75`, `7648c7e`); `breadcrumbs.ts` and its two test files deleted.
- Phase A review (tasks 1 and 2): two findings fixed in `cf23483` (route params decoded once in `matchRoute`; the shared-slug test now goes through the real parent lookup). Re-review clean. 172 test files, 1049 tests pass.
- Task 3: every project route renders under the project header; unknown project, load error and unknown path show recovery states; summary chips moved into the header (`c94617d`).
- Task 4: "Back to ..." links on the five contextual project routes, accepted only for a visible route of the registry; report and trace viewers fill the content area under the header (`eec04b4`).
- Task 5: project pages grouped into four sections (a parent project has one), local navigation inside Failures and Trends, a `Project section` selector on narrow screens (`3be5eff`).
- Phase B review (tasks 3 to 5): all three match their requirements; no code fix needed. One finding parked to Plan 2 (the e2e spec below). 176 test files, 1102 tests pass.
- Task 6: the sidebar renders from the registry in the groups Work, Integrations and Administration; one destination is current at a time; API Keys left the sidebar and Users left the account menu (`6ecb877`).
- Task 7: one role gate in the shell ("This page needs the admin role" replaces the silent redirects); focus moves to the page heading after a navigation; home link named AllureDeck; search hint by platform; announced page loader; sidebar navigation named Main; pages no longer add a second inset (`5ee1abe`).
- Phase C review (tasks 6 and 7): two findings fixed in `1ba4c4c` (heading focus survives a page that swaps its heading; the proposals tab bar is a named navigation, and the test rejects an unnamed one). Re-review clean. 179 test files, 1127 tests pass.
- Task 8: the Projects page is one hierarchy table (parents first, then standalone projects) with one search that filters parents and children; the Grouped/All switch and the group drill-down are gone; a parent's name links to its project page (`164eb25`).
- Task 9: drag and drop of projects works only between `Reorganize` and `Done`, and only for an administrator (`6dc4914`).
- Phase D review (tasks 8 and 9): two findings fixed in `161a32a` (focus stays on the Reorganize/Done button and the status region exists before its text; the chevron of a parent that the search holds open is disabled). The drag sensors are no longer switched off outside the mode, because rows already ignore drags there. Re-review clean. 180 test files, 1141 tests pass.
- Task 10, gate: `mise run ui:check` and `mise run ui:build` pass at `161a32a` and again at `4ed85a8` (180 test files, 1149 tests; coverage statements 77.93, branches 77.59, functions 72.22, lines 79.28; floors 66, 65, 62, 67).
- Task 10, whole-branch review of `f4cdc6d..161a32a` (opus): ready with fixes. Fixed in `4ed85a8`, re-review clean:
  - A percent-encoded URL such as `/%61dmin` passed the role gate, because the router decodes a path before it matches and the registry did not. `matchRoute` now decodes the same way; params are decoded once.
  - Compare, build defects and test history rendered a second `h1`. They now use an `h2`; the project name is the only `h1`. The Compare heading is the registry title `Build Comparison`.
  - Three extra back controls are gone: `Back to project defects`, the `Back to project` button of the Compare error state, and `Close` in the trace viewer. The `Back to ...` link of the project header is the one way back.
  - The sidebar accepts a config response without `data`. Heading focus survives a navigation that changes only the router state.

## Next

- Plan 1 is complete except the browser look (see Open failures). `dev-v2` is not pushed and not merged; it merges into `main` once, after Plan 2.
- Plan 2 is written (2026-12-04): `2026-12-04-runs-validation-and-e2e.md`, with its own progress file next to it. Continue there. Its first task is "the registry as the only source".

## Open failures

- `e2e/tests/dashboard-navigation.spec.ts` and `e2e/tests/visual-regression.spec.ts` fail since tasks 5 and 8 (details under "Input for Plan 2"). Owner: Plan 2. No end-to-end spec was run here; the failures were found by reading the specs.
- The browser look of Task 10 step 2 was not done. `mise run api:run` builds and then exits with `configuration error: DATABASE_URL is required`; no Postgres runs on this machine. It needs the dev stack (`mise run docker:up-dev`) or a database URL. The six lines to check are in Task 10 step 2 of the plan. Owner: Martin, or Plan 2's browser checks.

## Notes for later tasks

- `ProjectEntry.children` is `number[]`. The plan's test snippets that write `children: [{ project_id: 12 }]` must use `children: [12]`.
- `matchRoute` returns decoded params. A link built from a param must use `encodeURIComponent`.
- A report page's trail is `Projects / <project> / Report #<id>`; the `Overview` link crumb of `main` is gone.
- `TestHistoryPage` still shows the heading "Test History"; the registry title and breadcrumb say `Tests`, as on `main`.

## Input for Plan 2

Plan 2 covers the spec sections Runs Workspace, Responsive Behavior, Accessibility, and the E2E list in Test Strategy. Start it with an audit of `e2e/`: no end-to-end spec was run or edited in Plan 1.

First task, before any new route: the registry as the only source (final review, Important). Today:

- Section labels and paths exist in `ui/src/lib/projectNav.ts` and in `virtualSection` of `ui/src/lib/routeRegistry.ts`.
- The parent-project check is copied in `routeRegistry.ts`, `projectNav.ts`, `ProjectLayout.tsx` and `OverviewTab.tsx`. Export one `isParentProject`.
- The list of contextual routes (`CONTEXTUAL_ROUTES`) lives in `ProjectLayout.tsx`. Make it a flag of the registry.
- Global pages write their titles as literals: `RunsFeedPage` says `Runs`, the registry says `Pipeline runs`.
- The account menu of `TopBar` uses literal paths; `accountLabel` and `mobileLabel` of the registry are never read.

End-to-end specs known to fail on `dev-v2`:

- `e2e/tests/dashboard-navigation.spec.ts` lines 11 and 23, and `e2e/tests/visual-regression.spec.ts` line 24, click the button `All` of the Projects page. The `View mode` switch (`Grouped`, `All`) is gone. Children show after their parent is expanded or when a search matches them.
- `e2e/tests/dashboard-navigation.spec.ts` lines 44 to 56 ("navigate project tabs") looks for `sidebar-nav-analytics`, `sidebar-nav-defects` and `sidebar-nav-timeline` inside `Project sections`. They now sit in the local navigation of `Failures` and `Trends`: click `sidebar-nav-failures` or `sidebar-nav-trends` first.

What changed for a spec that finds things by name, role or text:

- Sidebar: groups `Work` (Runs, Projects), `Integrations` (Webhooks), `Administration` (System Monitor, Pending Proposals, Users). The link `API Keys` left the sidebar and stays in the account menu. The account menu lost `Users`. The sidebar is a navigation named `Main`. Links have `aria-current="page"` and no `active` class.
- Top bar: the home link is named `AllureDeck` (the logo `alt` is empty). The search hint is `⌘K` on a Mac and `Ctrl K` elsewhere.
- Access: a page above the user's role shows the heading `This page needs the <role> role` with the links `Go to Runs` and `Go to Projects`. There is no redirect any more (`/admin`, `/admin/proposals`, `/settings/users`, `/settings/webhooks`).
- Loading: the page loader has `role="status"` and the text `Loading page`.
- Focus: after a navigation to a new path, focus is on the page's `h1`.
- Project pages: four sections (`Overview`, `Failures`, `Trends`, `Artifacts`), a parent project has `Pipeline Runs` only. On narrow screens a select named `Project section` replaces the tab row. Report, trace, compare, tests and build-defects pages show the project header and a `Back to ...` link.
- An unknown project shows `Project not found`; a failed request shows `Could not load the project` with `Retry`. There is no toast and no redirect.
- Projects page: one table; the drill-down into a group and the title `Projects > <group>` are gone; a parent's name is a link to `/projects/<id>` and shows `display_name` when set; the empty search result reads `No projects match "<search>"`; `?group=<id>` only opens that parent.
- Drag and drop of a project needs a click on `Reorganize` first (administrators only); `Done` ends the mode.
- The pending-proposals tab bar is a navigation named `Proposal type`.
- A project page has one `h1`, the project name. `Build Comparison`, `Build #<id> — Defects` and `Test History` are `h2`. The Compare page no longer repeats the project name.
- `Back to project defects`, the Compare button `Back to project` and the trace viewer's `Close` are gone. Use the `Back to ...` link.
- An encoded admin URL (`/%61dmin`) shows the role page for a viewer.

Browser checks nobody did yet:

- Report and trace viewers under the project header: full width, no double scroll bar, at desktop width and at 375 px.
- The active sidebar item (blue bar, tonal background, stronger text) in light mode, dark mode, the collapsed sidebar and the mobile drawer.
- The mobile drawer: a destination closes it and focus returns to the trigger.
- The top bar with the `AllureDeck` text at 375 px.
- The search palette: focus after it closes and navigates.
- A real drag in reorganize mode, and Enter or Space on a control inside a draggable row.
- 320 px width, 200% zoom, touch target sizes, contrast.

## Open minor findings (triaged by the final review; none blocks Plan 2)

From the final review:

- `DashboardPage` error and empty states have no `h1`, so heading focus finds nothing there.
- A not-found page inside a project hides the breadcrumb bar.
- `ReturnLink` builds its label with the current project's context, so a parent's index reads `Overview`.
- `safeReturnTo` gets no capabilities, so `/admin/proposals` is never a valid return target.
- The slug check in `ProjectGuard` is case-sensitive (`/Projects/<slug>` renders blank); this is on `main` too.
- The outer `*` route in `ui/src/routes/index.tsx` is unreachable. `TopBar` uses the deprecated `navigator.platform`.
- `routeRegistry.test` has change-detector tests (metadata contract, full-width constants, label strings).
- `ui/src/features/projects/useProjectDisplay.ts` has no caller since `4ed85a8`. Delete it.
- `TraceViewerPage` runs `decodeURIComponent` on a param the router already decoded; a name with a literal `%` throws. This is on `main` too.

From the phase reviews:

- Skeleton gate in `useRouteMetadata.ts` is untested.
- Parent crumb is dropped when the parent is not in the project list (`main` fell back to the parent id with a link).
- Run group crumb: a group without children gets a file icon, an unresolved group has none, a group with a parent loses its `Parent/` prefix.
- Index title is computed by re-matching the pattern; an id with `/` falls to "Page not found".
- Duplicated branch in `projectBreadcrumbs`; `breadcrumbParent` is unused for run and project routes; two tests assert constants; `isLast` and `crumb.current` duplicate each other in `BreadcrumbBar.tsx`; `routeRegistry.ts` is over 500 lines.
- Phase B: a 404 for an unknown project is retried once, so "Project not found" shows after about one second; Retry gives no feedback and the error has no live region; the refetch of the single-project query has no test.
- Phase B: `safeReturnTo` has no explicit `/login` rule (it holds while `/login` stays outside the registry); a trailing slash defeats the same-page check.
- Phase B: `ProjectLayout` re-derives values `useRouteMetadata` returns and runs `safeReturnTo` a second time; the contextual route ids live in the component; nine entry links have no test for their return state.
- Phase B: build-defects and report pages show the local navigation with no current item; `ProjectSummaryChips.test.tsx` waits for the branch request to start, not to finish.
- Phase C: the `isAdmin` redirect in `UsersPage` is unreachable behind the shell gate. It stays as a second guard (final review).
- Phase C: in-project tab switches and the search palette also move focus to the heading (check the palette in a browser).
- Phase C: the page loader's `role="status"` text is present at insertion, which many screen readers do not announce; `Pagination` always uses the name `pagination`, so two on one page share it.
- Phase C: the sidebar group list does not force every `SidebarGroup` to be present; no test fails if an active-state signal is removed.
- Phase C, not confirmed: `ProfilePage` and `DefectDetail` tests print `act()` warnings; believed to predate the branch.
- Phase D: the chevron label uses the slug while the row shows `display_name`; a disabled chevron still reads `Collapse <slug>`; children of a parent keep the API order whatever the sort; the search is not trimmed.
- Phase D: `tree.test.ts` has no case for a `display_name` match, descending sort or input immutability.
- Phase D, existed before: a draggable row strips `tabIndex`, so a project cannot be moved with the keyboard.

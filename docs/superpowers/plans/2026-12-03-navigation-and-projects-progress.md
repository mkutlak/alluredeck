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

## Next

- Phase D: task 8 (projects hierarchy browser), task 9 (reorganize mode). Then the phase D review, then task 10 (gate, browser look, whole-branch review).

## Open failures

- `e2e/tests/dashboard-navigation.spec.ts` ("navigate project tabs") fails since task 5. Owner: Plan 2. Not run here; the phase B reviewer verified it by reading the spec.

## Notes for later tasks

- `ProjectEntry.children` is `number[]`. The plan's test snippets that write `children: [{ project_id: 12 }]` must use `children: [12]`.
- `matchRoute` returns decoded params. A link built from a param must use `encodeURIComponent`.
- A report page's trail is `Projects / <project> / Report #<id>`; the `Overview` link crumb of `main` is gone.
- `TestHistoryPage` still shows the heading "Test History"; the registry title and breadcrumb say `Tests`, as on `main`.

## Notes for Plan 2

- `e2e/tests/dashboard-navigation.spec.ts` ("navigate project tabs") looks for the analytics, defects and timeline test ids inside `Project sections`. Since task 5 they sit in the local navigation of Failures and Trends. The spec fails until Plan 2 updates it.
- The report and trace viewer frames are asserted by class names only. They need a look in a browser.
- Task 6 changed what the end-to-end specs can find: the sidebar link "API Keys" and the account-menu item "Users" are gone, the sidebar group "Home" is now "Work", and Webhooks sits in a new group "Integrations".
- Task 7 changed more names the end-to-end specs can find: the home link is named "AllureDeck" (the logo `alt` is empty), the sidebar navigation is named `Main`, the page loader has `role="status"`, and a page the role may not open shows "This page needs the <role> role" in place of a redirect.
- The active sidebar item (blue bar, tonal background, stronger text) is asserted by class names only. Check light mode, dark mode, the collapsed sidebar and the mobile drawer in a browser.

## Deferred minor findings (for the final review)

- Skeleton gate in `useRouteMetadata.ts` is untested.
- Parent crumb is dropped when the parent is not in the project list (`main` fell back to the parent id with a link).
- Run group crumb: a group without children gets a file icon, an unresolved group has none, a group with a parent loses its `Parent/` prefix.
- Index title is computed by re-matching the pattern; an id with `/` falls to "Page not found".
- Duplicated branch in `projectBreadcrumbs`; `breadcrumbParent` is unused for run and project routes; two tests assert constants; `isLast` and `crumb.current` duplicate each other in `BreadcrumbBar.tsx`; `routeRegistry.ts` is over 500 lines.
- Phase B, fix recommended: the build defects page keeps its own "Back to project defects" link next to the new return link; the compare page keeps a `navigate(-1)` button in its invalid-parameters state.
- Phase B: a 404 for an unknown project is retried once, so "Project not found" shows after about one second; Retry gives no feedback and the error has no live region; the refetch of the single-project query has no test.
- Phase B: `safeReturnTo` has no explicit `/login` rule (it holds while `/login` stays outside the registry); a trailing slash defeats the same-page check.
- Phase B: `ProjectLayout` re-derives values `useRouteMetadata` returns and runs `safeReturnTo` a second time; the contextual route ids live in the component; nine entry links have no test for their return state.
- Phase B: build-defects and report pages show the local navigation with no current item; `ProjectSummaryChips.test.tsx` waits for the branch request to start, not to finish.
- Phase C: the `isAdmin` redirect in `UsersPage` is unreachable behind the shell gate and its test still passes; remove both.
- Phase C: the focus hook lists router `state` in its dependencies, so a state-only change during a lazy load stops it; in-project tab switches and the search palette also move focus to the heading (check the palette in a browser).
- Phase C: the page loader's `role="status"` text is present at insertion, which many screen readers do not announce; `Pagination` always uses the name `pagination`, so two on one page share it.
- Phase C: `AppSidebar` reads `configResp?.data.mcp_enabled` without guarding `data`; the sidebar group list does not force every `SidebarGroup` to be present; no test fails if an active-state signal is removed.
- Phase C, not confirmed: `ProfilePage` and `DefectDetail` tests print `act()` warnings; believed to predate the branch.

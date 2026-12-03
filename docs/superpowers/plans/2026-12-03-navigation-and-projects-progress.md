# Navigation and projects: progress

Plan: `docs/superpowers/plans/2026-12-03-navigation-and-projects.md`. Branch `dev-v2`, worktree `.worktrees/dev-v2`.

## Done

- Worktree and branch created from `main` at `f4cdc6d`. Tools and UI dependencies installed.
- Task 1: route registry ported (`1a44615`) and the run page registered (`c9eb682`).
- Task 2: breadcrumb bar reads the registry (`fccdc75`, `7648c7e`); `breadcrumbs.ts` and its two test files deleted.
- Phase A review (tasks 1 and 2): two findings fixed in `cf23483` (route params decoded once in `matchRoute`; the shared-slug test now goes through the real parent lookup). Re-review clean. 172 test files, 1049 tests pass.

## Next

- Phase B: task 3 (project header on every project route, recovery states), task 4 (safe returns, viewer frame), task 5 (four project sections). Then the phase B review.

## Open failures

- None.

## Notes for later tasks

- `ProjectEntry.children` is `number[]`. The plan's test snippets that write `children: [{ project_id: 12 }]` must use `children: [12]`.
- `matchRoute` returns decoded params. A link built from a param must use `encodeURIComponent`.
- A report page's trail is `Projects / <project> / Report #<id>`; the `Overview` link crumb of `main` is gone.
- `TestHistoryPage` still shows the heading "Test History"; the registry title and breadcrumb say `Tests`, as on `main`.

## Deferred minor findings (for the final review)

- Skeleton gate in `useRouteMetadata.ts` is untested.
- Parent crumb is dropped when the parent is not in the project list (`main` fell back to the parent id with a link).
- Run group crumb: a group without children gets a file icon, an unresolved group has none, a group with a parent loses its `Parent/` prefix.
- Index title is computed by re-matching the pattern; an id with `/` falls to "Page not found".
- Duplicated branch in `projectBreadcrumbs`; `breadcrumbParent` is unused for run and project routes; two tests assert constants; `isLast` and `crumb.current` duplicate each other in `BreadcrumbBar.tsx`; `routeRegistry.ts` is over 500 lines.

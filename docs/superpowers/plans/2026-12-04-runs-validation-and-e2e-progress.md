# Runs Page, Browser Validation and E2E: Progress

Plan: `docs/superpowers/plans/2026-12-04-runs-validation-and-e2e.md`
Spec: `docs/superpowers/specs/2026-09-17-alluredeck-navigation-overhaul-design.md`
Branch: `dev-v2`, worktree `.worktrees/dev-v2`. No push, no merge into `main`.

## Done

- 2026-12-04: the plan is written. The spec holds the three decisions of 2026-12-04. No code changed. The plan, the spec edit and this file are not committed.

## Next

- Martin reviews the plan and picks the execution method.
- Then Task 1, step 1 (bring `main` in).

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
- That the `h1` of each global page equals its registry title. Task 1 step 6 settles it.

## E2E audit

Task 3 step 3 fills this: each failing test and its cause.

## Task log

One entry per task: commits, test evidence, defects found.

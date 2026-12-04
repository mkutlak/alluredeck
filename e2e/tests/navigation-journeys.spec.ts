import type { Page } from '@playwright/test'
import { test, expect } from '../fixtures/project'
import {
  createRun,
  deleteRun,
  FAILING_HISTORY_ID,
  FAILING_TEST_NAME,
  type RunScenario,
} from '../fixtures/run'

// The page title is what these journeys are about, so it is found by its role and name.
const h1 = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true })

test.describe('Navigation journeys', () => {
  let run: RunScenario
  // A run on another branch: the branch filter must leave it out of the feed.
  let otherRun: RunScenario
  let suiteLabel: string

  test.beforeAll(async () => {
    test.setTimeout(180_000)
    run = await createRun({ results: 'failing-results', branch: `e2e/journeys-${Date.now()}` })
    suiteLabel = `${run.groupSlug}/${run.suiteSlug}`
    // Not a branch that contains run.branch: the option is found by a substring of its name.
    otherRun = await createRun({
      results: 'sample-results',
      branch: `e2e/other-${Date.now()}`,
      slugPrefix: 'e2e-other',
    })
  })

  test.afterAll(async () => {
    const deletions = await Promise.allSettled([run, otherRun].filter(Boolean).map(deleteRun))
    for (const deletion of deletions) if (deletion.status === 'rejected') throw deletion.reason
  })

  test('runs: filter the feed, inspect a failure, open its history and come back to the filtered feed', async ({
    authenticatedPage: page,
  }) => {
    await expect(h1(page, 'Pipeline runs')).toBeVisible({ timeout: 10_000 })

    await page.getByRole('combobox', { name: 'Filter by branch' }).click()
    await page.getByRole('option', { name: run.branch }).click()
    // searchParams decodes the `/` of the branch; the filter must hold this branch and no other.
    const onBranchFilter = (url: URL) => url.searchParams.get('branch') === run.branch
    await expect(page).toHaveURL(onBranchFilter)
    const rows = page.getByTestId('run-row')
    // The row has no test id for its run; the link to the run's own page names it.
    const runRow = rows.filter({
      has: page.locator(`a[href="/runs/${run.groupId}/${run.pipelineId}"]`),
    })
    await expect(rows).toHaveCount(1)
    await expect(runRow).toHaveCount(1)

    // Before any click: a failing run already names its failing suite.
    await expect(rows.getByTestId('run-suite-chip')).toBeVisible()

    await rows.getByTestId('run-row-toggle').click()
    const failure = page
      .getByTestId('run-failures')
      .getByTestId('run-failure-row')
      .filter({ hasText: FAILING_TEST_NAME })
    await expect(failure).toBeVisible()

    // exact: the row's report link is named "Allure report for <test>".
    await failure.getByRole('link', { name: FAILING_TEST_NAME, exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/projects/${run.suiteId}/tests`))
    await expect(h1(page, suiteLabel)).toBeVisible()
    await expect(page.getByRole('heading', { level: 2, name: 'Test History' })).toBeVisible()

    await page.getByRole('link', { name: 'Back to Pipeline runs' }).click()
    await expect(page).toHaveURL(onBranchFilter)
    await expect(rows).toHaveCount(1)
    await expect(runRow).toHaveCount(1)
  })

  test('projects: expand a group and enter a child project', async ({ authenticatedPage: page }) => {
    await page.goto('/projects')
    const main = page.getByRole('main')
    await main.getByRole('button', { name: `Expand ${run.groupSlug}` }).click()
    await main.getByRole('link', { name: run.suiteSlug }).click()

    await expect(page).toHaveURL(new RegExp(`/projects/${run.suiteId}$`))
    await expect(h1(page, suiteLabel)).toBeVisible()
    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
    await expect(breadcrumb).toContainText('Projects')
    await expect(breadcrumb).toContainText(run.groupSlug)
    await expect(breadcrumb).toContainText(run.suiteSlug)

    await page.getByTestId('project-parent-link').click()
    await expect(page).toHaveURL(new RegExp(`/projects/${run.groupId}$`))
    await expect(page.getByTestId('sidebar-nav-overview')).toHaveText('Pipeline Runs')
    await expect(page.getByTestId('sidebar-nav-failures')).toHaveCount(0)
  })

  test('a report opens under the project header and returns to the overview', async ({
    authenticatedPage: page,
    freshProject,
  }) => {
    await page.goto(`/projects/${freshProject.projectSlug}`)
    await expect(page.getByTestId('project-overview')).toBeVisible({ timeout: 10_000 })

    await page.getByTestId('report-row').getByRole('link', { name: 'View' }).click()
    await expect(page.getByTestId('allure-iframe')).toBeVisible()
    await expect(h1(page, freshProject.projectSlug)).toBeVisible()

    await page.getByRole('link', { name: 'Back to Overview' }).click()
    await expect(page.getByTestId('project-overview')).toBeVisible()
    await expect(page).toHaveURL(/\/projects\/\d+$/)
  })

  test('bookmarked contextual pages keep the project header and fall back to the overview', async ({
    authenticatedPage: page,
  }) => {
    const compare = `/projects/${run.suiteSlug}/compare?a=${run.reportId}&b=${run.reportId}`
    const bookmarks = [
      compare,
      `/projects/${run.suiteId}/tests?history_id=${FAILING_HISTORY_ID}`,
      `/projects/${run.suiteId}/trace/no-such-trace.zip?reportId=${run.reportId}`,
    ]

    // The first bookmark names the project by slug; the page moves to its numeric id.
    await page.goto(compare)
    await expect(page).toHaveURL(
      new RegExp(`/projects/${run.suiteId}/compare\\?a=${run.reportId}&b=${run.reportId}$`),
    )

    for (const bookmark of bookmarks) {
      await test.step(bookmark, async () => {
        await page.goto(bookmark)
        await expect(h1(page, suiteLabel)).toBeVisible({ timeout: 10_000 })
        await expect(page.getByRole('link', { name: 'Back to Overview' })).toHaveAttribute(
          'href',
          `/projects/${run.suiteId}`,
        )
      })
    }
  })

  test('an administrator reaches every global page from the sidebar and the account menu', async ({
    authenticatedPage: page,
  }) => {
    const main = page.getByRole('navigation', { name: 'Main', exact: true })
    const link = (name: string) => main.getByRole('link', { name, exact: true })
    for (const name of ['Runs', 'Projects', 'Webhooks', 'System Monitor', 'Users']) {
      await expect(link(name)).toBeVisible({ timeout: 10_000 })
    }
    await expect(link('API Keys')).toHaveCount(0)

    const destinations = [
      { name: 'Webhooks', path: '/settings/webhooks' },
      { name: 'System Monitor', path: '/admin' },
      { name: 'Users', path: '/settings/users' },
    ]
    for (const { name, path } of destinations) {
      await test.step(name, async () => {
        await link(name).click()
        await expect(page).toHaveURL((url) => url.pathname === path)
        await expect(h1(page, name)).toBeVisible()
        await expect(link(name)).toHaveAttribute('aria-current', 'page')
        // The one current link is the one clicked.
        await expect(main.locator('[aria-current]')).toHaveCount(1)
      })
    }
    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' })
    await expect(breadcrumb).toContainText('Administration')
    await expect(breadcrumb).toContainText('Users')

    const userMenu = page.getByRole('button', { name: 'User menu' })
    await userMenu.click()
    await expect(page.getByRole('menuitem')).toHaveCount(3)
    for (const name of ['Profile', 'API Keys', 'Sign out']) {
      await expect(page.getByRole('menuitem', { name, exact: true })).toBeVisible()
    }

    await page.getByRole('menuitem', { name: 'Profile', exact: true }).click()
    await expect(page).toHaveURL((url) => url.pathname === '/settings/profile')
    await expect(h1(page, 'Profile')).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toHaveCount(0)
    await expect(main.locator('[aria-current]')).toHaveCount(0)

    await userMenu.click()
    await page.getByRole('menuitem', { name: 'API Keys', exact: true }).click()
    await expect(page).toHaveURL((url) => url.pathname === '/settings/api-keys')
    await expect(h1(page, 'API Keys')).toBeVisible()
  })

  test('a viewer sees no restricted destination and gets the role page by URL', async ({
    viewerPage: page,
  }) => {
    const main = page.getByRole('navigation', { name: 'Main', exact: true })
    await expect(main.getByRole('link')).toHaveText(['Runs', 'Projects'])
    await expect(page.getByRole('button', { name: 'Create new' })).toHaveCount(0)

    const restricted = [
      { path: '/admin', role: 'admin' },
      { path: '/admin/proposals', role: 'admin' },
      { path: '/settings/users', role: 'admin' },
      { path: '/%61dmin', role: 'admin' },
      { path: '/settings/webhooks', role: 'editor' },
    ]
    for (const { path, role } of restricted) {
      await test.step(path, async () => {
        await page.goto(path)
        await expect(h1(page, `This page needs the ${role} role`)).toBeVisible({ timeout: 10_000 })
        await expect(page.getByRole('link', { name: 'Go to Runs' })).toBeVisible()
        await expect(page.getByRole('link', { name: 'Go to Projects' })).toBeVisible()
        await expect(page).toHaveURL((url) => url.pathname === path)
      })
    }
  })

  test('unknown pages and unknown projects offer the way back', async ({
    authenticatedPage: page,
  }) => {
    const unknown = [
      { path: '/no-such-page', title: 'Page not found' },
      { path: '/projects/99999999', title: 'Project not found' },
    ]
    for (const { path, title } of unknown) {
      await test.step(path, async () => {
        await page.goto(path)
        await expect(h1(page, title)).toBeVisible({ timeout: 10_000 })
        await expect(page.getByRole('link', { name: 'Go to Runs' })).toBeVisible()
        await expect(page.getByRole('link', { name: 'Go to Projects' })).toBeVisible()
        await expect(page).toHaveURL((url) => url.pathname === path)
      })
    }
  })
})

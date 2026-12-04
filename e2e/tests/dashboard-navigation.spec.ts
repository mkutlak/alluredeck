import { test, expect } from '../fixtures/project'

test.describe('Dashboard & Navigation', () => {
  test('dashboard shows project cards', async ({ authenticatedPage: page, freshProject }) => {
    // Post-IA-redesign: "/" is the global Runs feed; the projects dashboard moved to "/projects".
    await page.goto('/projects')
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible({
      timeout: 10_000,
    })
    await expect(
      page.getByRole('main').getByRole('link', { name: freshProject.projectSlug }),
    ).toBeVisible({ timeout: 10_000 })
  })

  test('navigate into project overview', async ({ authenticatedPage: page, freshProject }) => {
    // Post-IA-redesign: "/" is the global Runs feed; the projects dashboard moved to "/projects".
    await page.goto('/projects')
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible({
      timeout: 10_000,
    })
    await expect(
      page.getByRole('main').getByRole('link', { name: freshProject.projectSlug }),
    ).toBeVisible({ timeout: 10_000 })

    await page.getByRole('main').getByRole('link', { name: freshProject.projectSlug }).click()
    await expect(page).toHaveURL(/\/projects\/\d+/, { timeout: 10_000 })

    await expect(page.getByTestId('sidebar-nav-overview')).toBeVisible()
  })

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

  test('view allure report in iframe', async ({ authenticatedPage: page, freshProject }) => {
    await page.goto(`/projects/${freshProject.projectSlug}`)
    await expect(page.getByTestId('project-overview')).toBeVisible({ timeout: 10_000 })

    const reportRow = page.getByTestId('report-row').first()
    await expect(reportRow).toBeVisible({ timeout: 10_000 })
    await reportRow.getByRole('link', { name: 'View' }).click()
    await page.waitForURL(/\/reports\//, { timeout: 10_000 })

    await expect(page.getByTestId('allure-iframe')).toBeVisible()
    await expect(page.getByRole('link', { name: /open in new tab/i })).toBeVisible()
  })

  test('toggle playwright/allure view', async ({ authenticatedPage: page, freshProject }) => {
    await page.goto(`/projects/${freshProject.projectSlug}`)
    await expect(page.getByTestId('project-overview')).toBeVisible({ timeout: 10_000 })

    const reportRow = page.getByTestId('report-row').first()
    await expect(reportRow).toBeVisible({ timeout: 10_000 })
    await reportRow.getByRole('link', { name: 'View' }).click()
    await page.waitForURL(/\/reports\//, { timeout: 10_000 })

    const playwrightToggle = page.getByTestId('view-toggle-playwright')
    const allureToggle = page.getByTestId('view-toggle-allure')

    if (await playwrightToggle.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await allureToggle.click()
      const iframe = page.getByTestId('allure-iframe')
      await expect(iframe).toHaveAttribute('src', /\/reports\//)

      await playwrightToggle.click()
      await expect(iframe).toHaveAttribute('src', /\/playwright-reports\//)
    }
  })

  test('custom attachments', async ({ authenticatedPage: page }, testInfo) => {
    // Post-IA-redesign: "/" now lands on the global Runs feed, not the projects dashboard.
    await expect(page.getByRole('heading', { name: 'Pipeline runs' })).toBeVisible({
      timeout: 10_000,
    })

    // Attach a JSON summary
    const summary = {
      timestamp: new Date().toISOString(),
      url: page.url(),
      title: await page.title(),
    }
    await testInfo.attach('page-summary.json', {
      body: JSON.stringify(summary, null, 2),
      contentType: 'application/json',
    })

    // Attach an HTML snippet
    const bodyHtml = await page
      .locator('body')
      .innerHTML()
      .catch(() => '<p>N/A</p>')
    await testInfo.attach('dashboard-snapshot.html', {
      body: `<!DOCTYPE html><html><head><title>Dashboard Snapshot</title></head><body>${bodyHtml}</body></html>`,
      contentType: 'text/html',
    })

    // Attach a manual full-page screenshot
    const screenshot = await page.screenshot({ fullPage: true })
    await testInfo.attach('full-dashboard-screenshot.png', {
      body: screenshot,
      contentType: 'image/png',
    })

    await expect(page).toHaveTitle(/AllureDeck/)
  })
})

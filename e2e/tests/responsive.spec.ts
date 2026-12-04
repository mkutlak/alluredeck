import type { Locator, Page } from '@playwright/test'
import { test, expect } from '../fixtures/project'
import { createRun, deleteRun, type RunScenario } from '../fixtures/run'
import { waitUntilSettled } from '../fixtures/settled'

// The narrowest width that still shows the desktop sidebar (the drawer starts below 1024).
const DESKTOP = { viewport: { width: 1024, height: 768 } }
// A 1280 by 720 window at 200 percent zoom.
const ZOOM_200 = { viewport: { width: 640, height: 360 }, deviceScaleFactor: 2 }
const PHONE = { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true }

// The page title is what these checks wait for, so it is found by its role and name.
const h1 = (page: Page, name: string | RegExp) =>
  page.getByRole('heading', { level: 1, name, exact: true })

async function expectNoSidewaysScroll(page: Page, run: RunScenario, suiteLabel: string) {
  const suite = `/projects/${run.suiteId}`
  const routes: { path: string; heading: string | RegExp }[] = [
    { path: '/', heading: 'Pipeline runs' },
    { path: `/runs/${run.groupId}/${run.pipelineId}`, heading: new RegExp(run.pipelineId) },
    { path: '/projects', heading: 'Projects' },
    { path: `/projects/${run.groupId}`, heading: run.groupSlug },
    { path: suite, heading: suiteLabel },
    { path: `${suite}/defects`, heading: suiteLabel },
    { path: `${suite}/known-issues`, heading: suiteLabel },
    { path: `${suite}/analytics`, heading: suiteLabel },
    { path: `${suite}/timeline`, heading: suiteLabel },
    { path: `${suite}/attachments`, heading: suiteLabel },
    { path: `${suite}/compare?a=${run.reportId}&b=${run.reportId}`, heading: suiteLabel },
    { path: `${suite}/reports/${run.reportId}`, heading: suiteLabel },
    { path: '/settings/profile', heading: 'Profile' },
    { path: '/settings/api-keys', heading: 'API Keys' },
    { path: '/settings/webhooks', heading: 'Webhooks' },
    { path: '/admin', heading: 'System Monitor' },
    { path: '/settings/users', heading: 'Users' },
    { path: '/no-such-page', heading: 'Page not found' },
  ]
  for (const { path, heading } of routes) {
    await test.step(path, async () => {
      await page.goto(path)
      await expect(h1(page, heading)).toBeVisible({ timeout: 10_000 })
      // The tables and cards that make a page wide arrive with the data, after the heading.
      await waitUntilSettled(page)
      const overflowing = await page.evaluate(() =>
        [
          document.documentElement,
          document.querySelector('header'),
          document.getElementById('main-content'),
        ]
          .filter((el) => el !== null && el.scrollWidth > el.clientWidth + 1)
          .map((el) => el?.id || el?.tagName),
      )
      expect.soft(overflowing, path).toEqual([])
    })
  }
}

// WCAG 2.5.8 asks for 24 pixels; 44 is the size of the Apple and Material touch guides.
async function expectTouchSize(target: Locator, name: string) {
  await expect(target, name).toBeVisible()
  const box = await target.boundingBox()
  expect.soft(box?.width, `${name}, width`).toBeGreaterThanOrEqual(44)
  expect.soft(box?.height, `${name}, height`).toBeGreaterThanOrEqual(44)
}

// Projects is visited first, so that its page is loaded and cached when the drawer chooses it again:
// its heading is then in the page in the same commit as the route change.
async function expectDrawerFocusesLoadedHeading(page: Page) {
  const openDrawer = async () => {
    await page.getByRole('button', { name: 'Toggle Sidebar' }).click()
    return page.getByRole('dialog')
  }
  const projects = h1(page, 'Projects')

  await page.goto('/projects')
  await expect(projects).toBeVisible({ timeout: 10_000 })
  let drawer = await openDrawer()
  await drawer.getByRole('link', { name: 'Runs', exact: true }).click()
  await expect(h1(page, 'Pipeline runs')).toBeVisible({ timeout: 10_000 })
  await expect(drawer).toBeHidden()

  drawer = await openDrawer()
  await drawer.getByRole('link', { name: 'Projects', exact: true }).click()
  await expect(drawer).toBeHidden()
  await expect(projects).toBeFocused()
}

test.describe('Responsive layout', () => {
  let run: RunScenario
  let suiteLabel: string

  test.beforeAll(async () => {
    test.setTimeout(90_000)
    run = await createRun({
      results: 'failing-results',
      branch: `e2e/responsive-${'long-branch-name-'.repeat(4)}${Date.now()}`,
      slugPrefix: 'e2e-responsive-a-very-long-project-name-to-test-truncation',
    })
    suiteLabel = `${run.groupSlug}/${run.suiteSlug}`
  })

  test.afterAll(async () => {
    if (run) await deleteRun(run)
  })

  test.describe('at 1024 by 768', () => {
    test.use(DESKTOP)

    test('no page scrolls sideways', async ({ authenticatedPage: page }) => {
      test.setTimeout(120_000)
      await expectNoSidewaysScroll(page, run, suiteLabel)
    })
  })

  test.describe('at 640 by 360 (a 1280 by 720 window at 200 percent zoom)', () => {
    test.use(ZOOM_200)

    test('no page scrolls sideways', async ({ authenticatedPage: page }) => {
      test.setTimeout(120_000)
      await expectNoSidewaysScroll(page, run, suiteLabel)
    })
  })

  test.describe('on a phone, 320 by 568 with touch', () => {
    test.use(PHONE)

    test('no page scrolls sideways', async ({ authenticatedPage: page }) => {
      test.setTimeout(120_000)
      await expectNoSidewaysScroll(page, run, suiteLabel)
    })

    test('the drawer closes on a destination and moves focus to the page heading', async ({
      authenticatedPage: page,
    }) => {
      const trigger = page.getByRole('button', { name: 'Toggle Sidebar' })
      await trigger.click()
      const drawer = page.getByRole('dialog')
      await expect(drawer.getByRole('navigation', { name: 'Main', exact: true })).toBeVisible()

      await drawer.getByRole('link', { name: 'Projects', exact: true }).click()
      await expect(drawer).toBeHidden()
      await expect(page).toHaveURL((url) => url.pathname === '/projects')
      await expect(page.getByRole('heading', { level: 1, name: 'Projects' })).toBeFocused()
    })

    test('the drawer moves focus to the heading of a page that is already loaded', async ({
      authenticatedPage: page,
    }) => {
      await expectDrawerFocusesLoadedHeading(page)
    })

    test.describe('with reduced motion', () => {
      // `reducedMotion` is a context option, not a test option: only `contextOptions` passes it on.
      test.use({ contextOptions: { reducedMotion: 'reduce' } })

      test('the drawer moves focus to the heading of a page that is already loaded, with reduced motion', async ({
        authenticatedPage: page,
      }) => {
        await expectDrawerFocusesLoadedHeading(page)
      })
    })

    test('a plain close of the drawer gives focus back to its trigger', async ({
      authenticatedPage: page,
    }) => {
      const trigger = page.getByRole('button', { name: 'Toggle Sidebar' })
      await trigger.click()
      const drawer = page.getByRole('dialog')
      await expect(drawer.getByRole('navigation', { name: 'Main', exact: true })).toBeVisible()
      const url = page.url()

      await page.keyboard.press('Escape')
      await expect(drawer).toBeHidden()
      expect(page.url()).toBe(url)
      await expect(trigger).toBeFocused()
    })

    test('the section select replaces the tab row on a phone', async ({
      authenticatedPage: page,
    }) => {
      await page.goto(`/projects/${run.suiteId}`)
      await expect(h1(page, suiteLabel)).toBeVisible({ timeout: 10_000 })
      await expect(page.getByRole('combobox', { name: 'Project section' })).toBeVisible()
      // includeHidden: the row is in the page, and the test proves that it is not shown.
      await expect(
        page.getByRole('navigation', { name: 'Project sections', includeHidden: true }),
      ).toBeHidden()

      await page.getByRole('combobox', { name: 'Project section' }).click()
      await page.getByRole('option', { name: 'Trends', exact: true }).click()
      await expect(page).toHaveURL((url) => url.pathname.endsWith('/analytics'))
      await expect(page.getByTestId('sidebar-nav-timeline')).toBeVisible()
      await expect(h1(page, suiteLabel)).toBeVisible()
    })

    test('touch controls are at least 44 by 44 CSS pixels', async ({ authenticatedPage: page }) => {
      expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true)

      // Any page: the top bar and the drawer. The name of Search holds its shortcut (Linux here).
      for (const name of [
        'Toggle Sidebar',
        'Search Ctrl K',
        'Create new',
        'Toggle theme',
        'User menu',
      ]) {
        await expectTouchSize(page.getByRole('button', { name, exact: true }), name)
      }
      await page.getByRole('button', { name: 'Toggle Sidebar' }).click()
      const drawer = page.getByRole('navigation', { name: 'Main', exact: true })
      for (const name of ['Runs', 'Projects']) {
        await expectTouchSize(drawer.getByRole('link', { name, exact: true }), `drawer ${name}`)
      }
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toBeHidden()

      // The feed, narrowed to this run's branch so that the one row toggle is this run's.
      await page.goto(`/?branch=${encodeURIComponent(run.branch)}`)
      await expect(h1(page, 'Pipeline runs')).toBeVisible({ timeout: 10_000 })
      await expectTouchSize(
        page.getByRole('combobox', { name: 'Filter by branch' }),
        'branch filter',
      )
      await expectTouchSize(page.getByRole('button', { name: 'Filter by group' }), 'group filter')
      await expectTouchSize(page.getByTestId('run-row-toggle'), 'run row toggle')

      await page.goto(`/projects/${run.suiteId}/defects`)
      await expect(h1(page, suiteLabel)).toBeVisible({ timeout: 10_000 })
      await expectTouchSize(
        page.getByRole('combobox', { name: 'Project section' }),
        'section select',
      )
      await expectTouchSize(
        page.getByRole('button', { name: 'Project actions' }),
        'project actions',
      )
      await expectTouchSize(page.getByTestId('sidebar-nav-defects'), 'defects tab')
      await expectTouchSize(page.getByTestId('sidebar-nav-known-issues'), 'known issues tab')

      await page.goto('/projects')
      await expect(h1(page, 'Projects')).toBeVisible({ timeout: 10_000 })
      await expectTouchSize(
        page.getByRole('button', { name: `Expand ${run.groupSlug}`, exact: true }),
        'expand group',
      )
      await expectTouchSize(
        page.getByRole('button', { name: 'Reorganize', exact: true }),
        'reorganize',
      )
    })
  })
})

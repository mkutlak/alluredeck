import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { test, expect } from '../fixtures/project'
import { createRun, deleteRun, type RunScenario } from '../fixtures/run'
import { waitUntilSettled } from '../fixtures/settled'

const PHONE = { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true }

// The page title is what these checks wait for, so it is found by its role and name.
const h1 = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true })

async function expectNoViolations(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  const found = results.violations.map(
    (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
  )
  expect.soft(found, label).toEqual([])
}

test.describe('Accessibility', () => {
  let run: RunScenario
  let suiteLabel: string

  test.beforeAll(async () => {
    test.setTimeout(90_000)
    run = await createRun({ results: 'failing-results', branch: `e2e/a11y-${Date.now()}` })
    suiteLabel = `${run.groupSlug}/${run.suiteSlug}`
  })

  test.afterAll(async () => {
    if (run) await deleteRun(run)
  })

  for (const scheme of ['light', 'dark'] as const) {
    test.describe(`${scheme} theme`, () => {
      test.use({ colorScheme: scheme })

      // The app follows the system theme, so a wrong class would scan the other theme twice.
      const expectTheme = async (page: Page) => {
        const html = page.locator('html')
        if (scheme === 'dark') await expect(html).toHaveClass(/(^|\s)dark(\s|$)/)
        else await expect(html).not.toHaveClass(/(^|\s)dark(\s|$)/)
      }

      test(`no WCAG A or AA violation (${scheme})`, async ({ authenticatedPage: page }) => {
        test.setTimeout(120_000)
        const pages = [
          { path: '/', heading: 'Pipeline runs' },
          { path: '/projects', heading: 'Projects' },
          { path: `/projects/${run.suiteId}`, heading: suiteLabel },
          { path: `/projects/${run.groupId}`, heading: run.groupSlug },
          { path: '/settings/profile', heading: 'Profile' },
          { path: '/settings/api-keys', heading: 'API Keys' },
          { path: '/no-such-page', heading: 'Page not found' },
        ]
        for (const { path, heading } of pages) {
          await test.step(path, async () => {
            await page.goto(path)
            await expect(h1(page, heading)).toBeVisible({ timeout: 10_000 })
            await expectTheme(page)
            await waitUntilSettled(page)
            await expectNoViolations(page, `${path} (${scheme})`)
          })
        }
      })

      test(`no WCAG A or AA violation on /admin as a viewer (${scheme})`, async ({
        viewerPage: page,
      }) => {
        await page.goto('/admin')
        await expect(h1(page, 'This page needs the admin role')).toBeVisible({ timeout: 10_000 })
        await expectTheme(page)
        await waitUntilSettled(page)
        await expectNoViolations(page, `/admin as viewer (${scheme})`)
      })

      test.describe('at 320 pixels', () => {
        test.use(PHONE)

        test(`no WCAG A or AA violation with the drawer open (${scheme})`, async ({
          authenticatedPage: page,
        }) => {
          await expect(h1(page, 'Pipeline runs')).toBeVisible({ timeout: 10_000 })
          await expectTheme(page)
          await waitUntilSettled(page)
          await page.getByRole('button', { name: 'Toggle Sidebar' }).click()
          await expect(
            page.getByRole('dialog').getByRole('navigation', { name: 'Main', exact: true }),
          ).toBeVisible()
          await expectNoViolations(page, `drawer open at 320 (${scheme})`)
        })
      })
    })
  }

  test('every navigation region has its own name', async ({ authenticatedPage: page }) => {
    // `regions`: how many navigations the page has, so that an empty list cannot pass.
    const pages = [
      { path: '/', heading: 'Pipeline runs', regions: 1 },
      // Breadcrumb, Main, Project sections and the local navigation named after the section.
      { path: `/projects/${run.suiteId}/defects`, heading: suiteLabel, regions: 4 },
    ]
    for (const { path, heading, regions } of pages) {
      await test.step(path, async () => {
        await page.goto(path)
        await expect(h1(page, heading)).toBeVisible({ timeout: 10_000 })
        await waitUntilSettled(page)
        const labels = await page
          .getByRole('navigation')
          .evaluateAll((navs) => navs.map((nav) => nav.getAttribute('aria-label') ?? ''))
        expect(labels.length, `${path}: ${labels.join(' | ')}`).toBeGreaterThanOrEqual(regions)
        expect(
          labels.every((label) => label.trim() !== ''),
          `${path}: empty name`,
        ).toBe(true)
        expect(new Set(labels).size, `${path}: ${labels.join(' | ')}`).toBe(labels.length)
      })
    }
  })

  test('keyboard: skip link, heading focus and collapsed sidebar', async ({
    authenticatedPage: page,
  }) => {
    // A fresh load, so that focus starts on the page and not on a heading of an earlier route.
    await page.goto('/')
    await expect(h1(page, 'Pipeline runs')).toBeVisible({ timeout: 10_000 })

    await page.keyboard.press('Tab')
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#main-content')).toBeFocused()

    const main = page.getByRole('navigation', { name: 'Main', exact: true })
    const projects = main.getByRole('link', { name: 'Projects', exact: true })
    await projects.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL((url) => url.pathname === '/projects')
    await expect(h1(page, 'Projects')).toBeFocused()

    // The sidebar shrinks to icons; the tooltip is then the only visible name of a link.
    await page.keyboard.press('Control+b')
    await projects.focus()
    await expect(page.getByRole('tooltip', { name: 'Projects', exact: true })).toBeVisible()

    // A menu or dialog gives focus back to the button that opened it.
    for (const name of ['User menu', 'Search']) {
      await test.step(name, async () => {
        // Not exact: the name of Search holds its shortcut (`Search Ctrl K`).
        const trigger = page.getByRole('button', { name })
        await trigger.focus()
        await page.keyboard.press('Enter')
        await expect(page.getByRole(name === 'User menu' ? 'menu' : 'dialog')).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(trigger).toBeFocused()
      })
    }
  })

  test('the search palette opens a project and moves focus to its heading', async ({
    authenticatedPage: page,
  }) => {
    await page.goto('/')
    await expect(h1(page, 'Pipeline runs')).toBeVisible({ timeout: 10_000 })

    await page.keyboard.press('Control+k')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await page.keyboard.type(run.suiteSlug)

    // The results arrive after a debounce; the project is the first item and the palette selects it.
    const project = dialog.getByRole('option', { name: run.suiteSlug, exact: true })
    await expect(project).toHaveAttribute('aria-selected', 'true')
    await page.keyboard.press('Enter')

    await expect(page).toHaveURL((url) => url.pathname === `/projects/${run.suiteId}`)
    await expect(dialog).toBeHidden()
    await expect(h1(page, suiteLabel)).toBeFocused()
  })

  test.describe('with reduced motion', () => {
    // `reducedMotion` is a context option, not a test option: only `contextOptions` passes it on.
    test.use({
      contextOptions: { reducedMotion: 'reduce' },
      viewport: { width: 320, height: 568 },
    })

    test('reduced motion stops transitions and animations', async ({ authenticatedPage: page }) => {
      expect(
        await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches),
      ).toBe(true)
      await page.getByRole('button', { name: 'Toggle Sidebar' }).click()
      await expect(page.getByRole('dialog')).toBeVisible()

      const longest = await page.evaluate(() =>
        Math.max(
          0,
          ...[...document.querySelectorAll('*')].flatMap((el) => {
            const style = getComputedStyle(el)
            return [
              ...style.transitionDuration.split(','),
              ...style.animationDuration.split(','),
            ].map((d) => parseFloat(d) * (d.trim().endsWith('ms') ? 0.001 : 1))
          }),
        ),
      )
      expect(longest).toBeLessThanOrEqual(0.001)
    })
  })
})

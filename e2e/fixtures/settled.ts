import { expect, type Page } from '@playwright/test'

/**
 * Waits until a page has its data: no request in flight and no skeleton (the one place that uses
 * `animate-pulse`). The heading comes first, so a check made at the heading sees a placeholder.
 */
export async function waitUntilSettled(page: Page): Promise<void> {
  await page.waitForLoadState('networkidle')
  await expect(page.locator('.animate-pulse')).toHaveCount(0)
}

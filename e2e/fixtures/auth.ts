import { test as base, type Page } from '@playwright/test'
import { USERNAME, PASSWORD, VIEWER_USERNAME, VIEWER_PASSWORD } from './credentials'

async function signIn(page: Page, username: string, password: string): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('Username').fill(username)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.waitForURL('/')
}

export const test = base.extend<{ authenticatedPage: Page; viewerPage: Page }>({
  authenticatedPage: async ({ page }, use) => {
    await signIn(page, USERNAME, PASSWORD)
    await use(page)
  },
  // The test's own `page`, signed in as the viewer: use `authenticatedPage` or `viewerPage`, not both.
  viewerPage: async ({ page }, use) => {
    await signIn(page, VIEWER_USERNAME, VIEWER_PASSWORD)
    await use(page)
  },
})

export { expect } from '@playwright/test'

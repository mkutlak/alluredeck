import { test, expect } from '../fixtures/auth'
import { createRun, deleteRun, type RunScenario } from '../fixtures/run'

test.describe('Run page', () => {
  let scenario: RunScenario

  test.beforeAll(async () => {
    scenario = await createRun({ results: 'sample-results', branch: 'feature/run-page-deep-link' })
  })

  test.afterAll(async () => {
    if (scenario) await deleteRun(scenario)
  })

  test('a #suite- deep link lands on the run with that suite shown and focused', async ({
    authenticatedPage: page,
  }) => {
    const { groupId, suiteId, pipelineId } = scenario
    await page.goto(`/runs/${groupId}/${pipelineId}#suite-${suiteId}`)

    await expect(page.getByTestId('run-page')).toBeVisible({ timeout: 10_000 })
    await expect(page.getByRole('heading', { level: 1, name: pipelineId })).toBeVisible()
    await expect(page.getByText('feature/run-page-deep-link')).toBeVisible()
    // The suite passed, so it sits in the collapsed list that the hash must open. The id
    // is the deep-link contract itself, so it is the locator here.
    const suiteRow = page.locator(`#suite-${suiteId}`)
    await expect(suiteRow).toBeVisible()
    await expect(suiteRow).toBeFocused()
    await expect(page).toHaveTitle(`${pipelineId} · feature/run-page-deep-link — AllureDeck`)
  })

  test('an unknown run shows "Run not found" with a way back to Runs', async ({
    authenticatedPage: page,
  }) => {
    await page.goto(`/runs/${scenario.groupId}/no-such-run`)
    await expect(page.getByRole('heading', { level: 1, name: 'Run not found' })).toBeVisible({
      timeout: 10_000,
    })
    await page.getByRole('link', { name: 'Back to Runs' }).click()
    await expect(page.getByTestId('runs-feed')).toBeVisible({ timeout: 10_000 })
  })
})

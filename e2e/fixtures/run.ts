import * as os from 'node:os'
import * as path from 'node:path'
import { AllureDeckClient } from './alluredeck-client'
import { USERNAME, PASSWORD } from './credentials'

export const FAILING_TEST_NAME = 'Checkout total matches the cart'
export const FAILING_HISTORY_ID = 'e2e-demo-failing-test'

// A group with one suite whose build carries CI metadata, so it forms a pipeline run.
export interface RunScenario {
  groupId: number
  groupSlug: string
  suiteId: number
  suiteSlug: string
  pipelineId: string
  branch: string
  reportId: string
}

/** Slugs are `${slugPrefix}-group-${stamp}` and `${slugPrefix}-suite-${stamp}`; the API allows 100 characters. */
export async function createRun(opts: {
  results: 'sample-results' | 'failing-results'
  branch: string
  slugPrefix?: string
}): Promise<RunScenario> {
  const client = new AllureDeckClient()
  await client.login(USERNAME, PASSWORD)

  const stamp = Date.now()
  const slugPrefix = opts.slugPrefix ?? 'e2e-run'
  const group = await client.createProject(`${slugPrefix}-group-${stamp}`)
  let suite: { project_id: number; slug: string } | undefined
  try {
    suite = await client.createProject(`${slugPrefix}-suite-${stamp}`, group.project_id)
    const pipelineId = String(stamp)

    const tarGz = path.join(os.tmpdir(), `${slugPrefix}-suite-${stamp}.tar.gz`)
    AllureDeckClient.tarGzDirectory(path.join(process.cwd(), 'fixtures', opts.results), tarGz)
    const latestBefore = await client.getLatestReportId(String(suite.project_id))
    await client.uploadAllureResults(String(suite.project_id), tarGz, {
      ci_branch: opts.branch,
      ci_commit_sha: 'abcdef0123456789abcdef0123456789abcdef01',
      ci_pipeline_id: pipelineId,
    })
    await client.waitForNewReport(String(suite.project_id), latestBefore)
    const reportId = await client.getLatestReportId(String(suite.project_id))
    if (!reportId) throw new Error(`No report found for suite "${suite.slug}"`)

    return {
      groupId: group.project_id,
      groupSlug: group.slug,
      suiteId: suite.project_id,
      suiteSlug: suite.slug,
      pipelineId,
      branch: opts.branch,
      reportId,
    }
  } catch (error) {
    // The caller has no scenario yet, so nothing else deletes these. A failed cleanup is logged and never replaces `error`.
    const remove = (id: number) =>
      client
        .deleteProject(String(id))
        .catch((e: unknown) => console.warn(`  Cleanup of project ${id} failed:`, e))
    if (suite) await remove(suite.project_id)
    await remove(group.project_id)
    throw error
  }
}

export async function deleteRun(scenario: RunScenario): Promise<void> {
  const client = new AllureDeckClient()
  await client.login(USERNAME, PASSWORD)
  try {
    await client.deleteProject(String(scenario.suiteId))
  } finally {
    await client.deleteProject(String(scenario.groupId))
  }
}

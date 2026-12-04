import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { createTestQueryClient, renderWithProviders } from '@/test/render'
import { RunsFeedPage } from '../RunsFeedPage'
import { useUIStore } from '@/store/ui'
import type { PaginatedResponse, PipelineRun } from '@/types/api'

vi.mock('@/api/pipeline', () => ({
  fetchRunsFeed: vi.fn(),
  fetchPipelineRuns: vi.fn(),
  fetchRunFailures: vi.fn().mockResolvedValue({
    data: [],
    metadata: { message: 'ok', truncated: false },
  }),
}))

vi.mock('@/api/projects', () => ({
  getProjectIndex: vi.fn().mockResolvedValue({
    data: [{ project_id: 10, slug: 'acme', parent_id: null, children: [1, 2] }],
    metadata: { message: 'ok' },
  }),
  getProjects: vi.fn(),
}))

vi.mock('@/api/branches', () => ({
  fetchBranches: vi.fn().mockResolvedValue([
    { id: 1, project_id: 10, name: 'main', is_default: true, created_at: '2024-01-01T00:00:00Z' },
    {
      id: 2,
      project_id: 10,
      name: 'develop',
      is_default: false,
      created_at: '2024-01-01T00:00:00Z',
    },
  ]),
}))

vi.mock('@/api/builds', () => ({
  fetchBuildFailedTests: vi.fn().mockResolvedValue([]),
}))

import { fetchRunsFeed } from '@/api/pipeline'

function makeResponse(
  runs: PipelineRun[],
  overrides?: Partial<PaginatedResponse<PipelineRun[]>['pagination']>,
): PaginatedResponse<PipelineRun[]> {
  return {
    data: runs,
    metadata: { message: 'ok' },
    pagination: { page: 1, per_page: 10, total: runs.length, total_pages: 1, ...overrides },
  }
}

function makeRun(overrides?: Partial<PipelineRun>): PipelineRun {
  return {
    commit_sha: 'abc1234',
    branch: 'main',
    ci_build_url: 'https://ci/1',
    timestamp: '2026-04-03T18:00:00Z',
    group_project_id: 10,
    group_slug: 'acme',
    suites: [
      {
        project_id: 1,
        slug: 'api-cloud',
        build_number: 5,
        build_id: 105,
        pass_rate: 100,
        total: 42,
        failed: 0,
        duration_ms: 15000,
        status: 'passed',
        builds: [{ build_id: 105, build_number: 5 }],
      },
    ],
    aggregate: {
      suites_passed: 1,
      suites_total: 1,
      tests_passed: 42,
      tests_total: 42,
      pass_rate: 100,
      total_duration_ms: 15000,
    },
    ...overrides,
  }
}

// The branch select is enabled once the groups' branches have loaded, i.e. once
// the effective branch filter is settled.
async function waitForBranches() {
  await waitFor(() => {
    expect(screen.getByRole('combobox', { name: /filter by branch/i })).toBeEnabled()
  })
}

describe('RunsFeedPage', () => {
  beforeEach(() => {
    vi.mocked(fetchRunsFeed).mockReset()
    useUIStore.setState({ selectedBranch: undefined, runsFeedGroupIds: [] })
  })

  it('renders a row per run once data loads', async () => {
    vi.mocked(fetchRunsFeed).mockResolvedValue(makeResponse([makeRun()]))
    renderWithProviders(<RunsFeedPage />)

    await waitFor(() => {
      expect(screen.getAllByTestId('run-row')).toHaveLength(1)
    })
  })

  it('names the page Pipeline runs and says what the feed shows', async () => {
    vi.mocked(fetchRunsFeed).mockResolvedValue(makeResponse([makeRun()]))
    renderWithProviders(<RunsFeedPage />)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Pipeline runs' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Recent pipeline activity across project groups.')).toBeInTheDocument()
  })

  it('shows an error with Retry under the filters when the feed request fails', async () => {
    vi.mocked(fetchRunsFeed)
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue(makeResponse([makeRun()]))
    renderWithProviders(<RunsFeedPage />)
    const alert = await screen.findByRole('alert')
    expect(
      within(alert).getByRole('heading', { level: 2, name: 'Could not load runs' }),
    ).toBeInTheDocument()
    expect(screen.queryByText('No runs found')).not.toBeInTheDocument()
    expect(await screen.findByLabelText('Filter by branch')).toBeInTheDocument()

    await userEvent.click(within(alert).getByRole('button', { name: 'Retry' }))
    expect(await screen.findByTestId('run-row')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  // Runs is this page: a link to it would drop the branch and page that the retry keeps.
  it('offers no link to Runs in the error state', async () => {
    vi.mocked(fetchRunsFeed).mockRejectedValue(new Error('boom'))
    renderWithProviders(<RunsFeedPage />)
    const alert = await screen.findByRole('alert')

    expect(within(alert).getByRole('button', { name: 'Retry' })).toBeInTheDocument()
    expect(within(alert).getByRole('link', { name: 'Go to Projects' })).toBeInTheDocument()
    expect(within(alert).queryByRole('link', { name: 'Go to Runs' })).not.toBeInTheDocument()
  })

  it('keeps the rows on screen when a later refresh of the feed fails', async () => {
    vi.mocked(fetchRunsFeed)
      .mockResolvedValueOnce(makeResponse([makeRun()]))
      .mockRejectedValue(new Error('boom'))
    const queryClient = createTestQueryClient()
    renderWithProviders(<RunsFeedPage />, { queryClient })
    await screen.findByTestId('run-row')

    await queryClient.refetchQueries()
    await waitFor(() => expect(fetchRunsFeed).toHaveBeenCalledTimes(2))
    expect(screen.getByTestId('run-row')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows an empty state with a hint and a link to /projects', async () => {
    vi.mocked(fetchRunsFeed).mockResolvedValue(makeResponse([]))
    renderWithProviders(<RunsFeedPage />)

    expect(await screen.findByText(/CI metadata/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /projects/i })).toHaveAttribute('href', '/projects')
  })

  it.each([
    { name: 'no filters', route: '/', stored: undefined, groups: [], want: [undefined, undefined] },
    {
      name: 'a branch in the URL',
      route: '/?branch=main',
      stored: undefined,
      groups: [],
      want: ['main', undefined],
    },
    // The global branch belongs to the project pages; it must not filter the feed.
    {
      name: 'a branch stored by a project page',
      route: '/',
      stored: 'main',
      groups: [],
      want: [undefined, undefined],
    },
    {
      name: 'selected groups',
      route: '/',
      stored: undefined,
      groups: [10],
      want: [undefined, [10]],
    },
  ])('requests the feed for $name', async ({ route, stored, groups, want }) => {
    useUIStore.setState({ selectedBranch: stored, runsFeedGroupIds: groups })
    vi.mocked(fetchRunsFeed).mockResolvedValue(makeResponse([]))
    renderWithProviders(<RunsFeedPage />, { route })

    await waitForBranches()
    await waitFor(() => {
      expect(fetchRunsFeed).toHaveBeenLastCalledWith(1, undefined, ...want)
    })
  })

  // The branch case moved to URL params: RunsFeedPageUrlState.test.tsx.
  it.each([
    {
      name: 'group',
      // Through the group filter: the URL, not the store, drives the feed.
      change: async (user: ReturnType<typeof userEvent.setup>) => {
        await user.click(screen.getByRole('button', { name: /filter by group/i }))
        await user.click(await screen.findByRole('checkbox', { name: 'acme' }))
      },
      want: [undefined, [10]],
    },
  ])('resets to page 1 when the $name filter changes', async ({ change, want }) => {
    const user = userEvent.setup()
    vi.mocked(fetchRunsFeed).mockImplementation((page = 1) =>
      Promise.resolve(makeResponse([makeRun()], { page, total_pages: 3 })),
    )
    renderWithProviders(<RunsFeedPage />)
    await waitForBranches()

    await user.click(await screen.findByRole('button', { name: /next/i }))
    await waitFor(() => {
      expect(fetchRunsFeed).toHaveBeenLastCalledWith(2, undefined, undefined, undefined)
    })

    await change(user)

    await waitFor(() => {
      expect(fetchRunsFeed).toHaveBeenLastCalledWith(1, undefined, ...want)
    })
  })
})

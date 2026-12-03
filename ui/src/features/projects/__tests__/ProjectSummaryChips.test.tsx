import { describe, it, expect, vi, beforeEach } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { renderWithProviders } from '@/test/render'
import { ProjectSummaryChips } from '../ProjectSummaryChips'
import * as reportsApi from '@/api/reports'
import * as branchesApi from '@/api/branches'
import { useUIStore } from '@/store/ui'

vi.mock('@/api/reports')
vi.mock('@/api/branches', () => ({
  fetchBranches: vi.fn().mockResolvedValue([]),
}))

function makeReport(id: string, isLatest = false, passed = 10, total = 10) {
  return {
    report_id: id,
    is_latest: isLatest,
    generated_at: '2024-01-15T10:00:00Z',
    duration_ms: 5000,
    statistic: { passed, failed: total - passed, broken: 0, skipped: 0, unknown: 0, total },
  }
}

function makePaginated(
  reports: ReturnType<typeof makeReport>[],
  pagination: { page: number; per_page: number; total: number; total_pages: number },
) {
  return {
    data: { project_id: 7, reports },
    metadata: { message: 'ok' },
    pagination,
  }
}

describe('ProjectSummaryChips', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useUIStore.setState({ selectedBranch: undefined, reportsPerPage: 20 })
  })

  // The API prepends the "latest" alias unfiltered by branch, so the header chips
  // come from a separate 1-entry branch-filtered query to agree with the table.
  // Regression (d66811e): the stored branch is shared across projects, so one this
  // project lacks must neither filter its history nor show a Branch chip.
  it.each([
    { stored: 'main', branch: 'main' },
    { stored: 'missing-branch', branch: undefined },
  ])(
    'derives header chips from the branch-filtered newest build (stored branch $stored)',
    async ({ stored, branch }) => {
      useUIStore.setState({ selectedBranch: stored })
      vi.mocked(branchesApi.fetchBranches).mockResolvedValue([
        {
          id: 1,
          project_id: 1,
          name: 'main',
          is_default: true,
          created_at: '2024-01-01T00:00:00Z',
        },
      ])
      vi.mocked(reportsApi.fetchReportHistory).mockImplementation((_pid, _page, perPage) =>
        Promise.resolve(
          perPage === 1
            ? makePaginated([makeReport('42', false, 10, 10)], {
                page: 1,
                per_page: 1,
                total: 5,
                total_pages: 5,
              })
            : makePaginated([makeReport('latest', true, 1, 10), makeReport('41', false, 5, 10)], {
                page: 1,
                per_page: 20,
                total: 1,
                total_pages: 1,
              }),
        ),
      )
      renderWithProviders(<ProjectSummaryChips projectId={7} />)

      // The effective branch is resolved against the project's branch list.
      await waitFor(() => expect(branchesApi.fetchBranches).toHaveBeenCalledWith('7'))
      await waitFor(() => {
        const chipRow = within(screen.getByText(/pass rate: 100%/i).parentElement!)
        expect(chipRow.queryByText(/^Branch:/)?.textContent).toBe(branch && `Branch: ${branch}`)
      })
      expect(screen.queryByText(/pass rate: (10|50)%/i)).not.toBeInTheDocument()
      expect(reportsApi.fetchReportHistory).toHaveBeenLastCalledWith(
        '7',
        1,
        expect.any(Number),
        branch,
      )
    },
  )
})

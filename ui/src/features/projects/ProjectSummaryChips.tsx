import { useQuery } from '@tanstack/react-query'
import { fetchReportHistory } from '@/api/reports'
import { fetchBranches } from '@/api/branches'
import { queryKeys } from '@/lib/query-keys'
import { useUIStore } from '@/store/ui'
import { formatDuration, formatPassRate } from '@/lib/utils'
import { getPassRateBadgeClass } from '@/lib/status-colors'
import { Badge } from '@/components/ui/badge'
import { deriveHeaderChips, resolveEffectiveBranch } from './overviewHelpers'

export function ProjectSummaryChips({ projectId }: { projectId: number }) {
  const id = String(projectId)
  const selectedBranch = useUIStore((s) => s.selectedBranch)

  const { data: branchesData } = useQuery({
    queryKey: queryKeys.branches.list(id),
    queryFn: () => fetchBranches(id),
    staleTime: 60_000,
  })
  const effectiveBranch = resolveEffectiveBranch(selectedBranch, branchesData)

  // Header stat chips must reflect the branch filter, so derive them from the
  // newest branch-filtered NUMBERED build (1-entry query) instead of the
  // "latest" alias, which the API prepends unfiltered by branch.
  const { data: chipHistoryData } = useQuery({
    queryKey: queryKeys.reportHistory(id, 1, effectiveBranch, 1),
    queryFn: () => fetchReportHistory(id, 1, 1, effectiveBranch),
    staleTime: 10_000,
  })

  const { chipLatest, passRate } = deriveHeaderChips(chipHistoryData?.data.reports ?? [])
  const stat = chipLatest?.statistic
  if (!stat || passRate == null) return null

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Badge
        variant={passRate >= 90 ? 'default' : passRate >= 70 ? 'secondary' : 'destructive'}
        className={getPassRateBadgeClass(passRate)}
      >
        Pass rate: {formatPassRate(stat.passed, stat.total, stat.skipped)}
      </Badge>
      <Badge variant="outline">Tests: {stat.total}</Badge>
      {stat.failed + stat.broken > 0 && (
        <Badge variant="destructive">Failed: {stat.failed + stat.broken}</Badge>
      )}
      {chipLatest?.duration_ms != null && (
        <Badge variant="outline">Last duration: {formatDuration(chipLatest.duration_ms)}</Badge>
      )}
      {chipLatest?.generated_at && (
        <Badge variant="outline">
          Last run:{' '}
          {new Date(chipLatest.generated_at).toLocaleDateString('en-US', {
            month: 'short',
            day: '2-digit',
          })}
        </Badge>
      )}
      {effectiveBranch && <Badge variant="outline">Branch: {effectiveBranch}</Badge>}
    </div>
  )
}

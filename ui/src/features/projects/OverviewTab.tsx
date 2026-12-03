import { useState, useMemo } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { returnState } from '@/lib/returnTo'
import { useQuery, useMutation, useQueryClient, keepPreviousData } from '@tanstack/react-query'
import { RefreshCw, Clock } from 'lucide-react'
import { fetchReportHistory, deleteReport } from '@/api/reports'
import { fetchBranches } from '@/api/branches'
import { extractErrorMessage } from '@/api/client'
import { invalidateProjectQueries, queryKeys } from '@/lib/query-keys'
import { useAuthStore, selectIsAdmin, selectIsEditor } from '@/store/auth'
import { useUIStore } from '@/store/ui'
import { formatDuration } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { toast } from '@/components/ui/use-toast'
import { FilterBar } from '@/components/app/FilterBar'
import { BranchSelect } from '@/components/app/BranchSelect'
import { EnvironmentCard } from '@/features/projects/EnvironmentCard'
import { CategoriesCard } from '@/features/projects/CategoriesCard'
import { FlakyTestsCard } from '@/features/projects/FlakyTestsCard'
import { PipelineRunsTab } from '@/features/pipeline'
import { formatProjectLabel } from '@/lib/projectLabel'
import { useProjectFromParam } from '@/lib/resolveProject'
import { ReportHistoryTable } from './ReportHistoryTable'
import { ReportPagination } from './ReportPagination'
import {
  resolveEffectiveBranch,
  splitReportHistory,
  toggleCompareSelection,
} from './overviewHelpers'

export function OverviewTab() {
  const { id: projectId } = useParams<{ id: string }>()
  const location = useLocation()
  const isAdmin = useAuthStore(selectIsAdmin)
  const isEditor = useAuthStore(selectIsEditor)
  const queryClient = useQueryClient()
  const [deleteReportId, setDeleteReportId] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const selectedBranch = useUIStore((s) => s.selectedBranch)
  const [selectedBuilds, setSelectedBuilds] = useState<Set<string>>(new Set())
  const reportsPerPage = useUIStore((s) => s.reportsPerPage)
  const setReportsPerPage = useUIStore((s) => s.setReportsPerPage)

  const { data: branchesData } = useQuery({
    queryKey: queryKeys.branches.list(projectId ?? ''),
    queryFn: () => fetchBranches(projectId ?? ''),
    enabled: !!projectId,
    staleTime: 60_000,
  })
  const effectiveBranch = resolveEffectiveBranch(selectedBranch, branchesData)

  // Hierarchy detection + numeric project_id for links: resolve the route param
  // (which may be a slug) the same way ProjectLayout does.
  const { project: currentProject, projects: allProjects } = useProjectFromParam(projectId)
  const isParentProject = (currentProject?.children?.length ?? 0) > 0

  const handleToggleBuild = (id: string) => {
    setSelectedBuilds((prev) => toggleCompareSelection(prev, id))
  }
  const [prevProjectId, setPrevProjectId] = useState(projectId)
  if (prevProjectId !== projectId) {
    setPrevProjectId(projectId)
    setPage(1)
  }

  // Reset to page 1 when branch filter changes
  const [prevBranch, setPrevBranch] = useState(selectedBranch)
  if (prevBranch !== selectedBranch) {
    setPrevBranch(selectedBranch)
    setPage(1)
  }

  const { data: historyData, isLoading } = useQuery({
    queryKey: queryKeys.reportHistory(projectId ?? '', page, effectiveBranch, reportsPerPage),
    queryFn: () => fetchReportHistory(projectId ?? '', page, reportsPerPage, effectiveBranch),
    enabled: !!projectId,
    staleTime: 10_000,
    placeholderData: keepPreviousData,
  })

  const deleteMutation = useMutation({
    mutationFn: (reportId: string) => deleteReport(projectId ?? '', reportId),
    onSuccess: (_, reportId) => {
      void invalidateProjectQueries(queryClient, projectId ?? '')
      toast({ title: 'Report deleted', description: `Report #${reportId} has been removed.` })
      setDeleteReportId(null)
    },
    onError: (err) => {
      toast({
        title: 'Delete failed',
        description: extractErrorMessage(err),
        variant: 'destructive',
      })
      setDeleteReportId(null)
    },
  })

  // Memoize derived data. Safe to compute before the projectId guard because
  // historyData and knownFailuresData are undefined until queries are enabled.
  const reports = useMemo(() => historyData?.data.reports ?? [], [historyData])
  const { latest, tableReports } = useMemo(() => splitReportHistory(reports), [reports])

  const pagination = historyData?.pagination

  if (!projectId) return null

  // Parent project view: show pipeline runs grouped by commit SHA
  if (isParentProject) {
    return (
      <PipelineRunsTab
        projectId={projectId}
        childIds={(currentProject?.children ?? []).map(String)}
      />
    )
  }

  const compareBarContent =
    selectedBuilds.size === 2
      ? (() => {
          const [a, b] = Array.from(selectedBuilds)
          // Numeric project_id, never the (possibly colliding) slug route param.
          const numericProjectId = currentProject?.project_id
          return (
            <div className="bg-muted/40 flex items-center gap-3 rounded-lg border px-4 py-2">
              <span className="text-muted-foreground text-sm">2 builds selected</span>
              {numericProjectId != null && (
                <Button asChild size="sm">
                  <Link
                    to={`/projects/${numericProjectId}/compare?a=${a}&b=${b}`}
                    state={returnState(location)}
                  >
                    Compare Selected
                  </Link>
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => setSelectedBuilds(new Set())}>
                Clear
              </Button>
            </div>
          )
        })()
      : null

  return (
    <div className="space-y-6" data-testid="project-overview">
      {/* Environment & Categories & Flaky Tests — G1/G2/A1 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 [&:empty]:hidden">
        <EnvironmentCard projectId={projectId} />
        <CategoriesCard projectId={projectId} />
        <FlakyTestsCard projectId={projectId} numericProjectId={currentProject?.project_id} />
      </div>

      {/* Compare Selected bar */}
      {compareBarContent}

      {/* Filter row */}
      <FilterBar filters={<BranchSelect />} />

      {/* Report history table */}
      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : tableReports.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-16 text-center">
          <RefreshCw size={36} className="text-muted-foreground/40" />
          <div>
            <p className="font-medium">No reports yet</p>
            <p className="text-muted-foreground text-sm">
              {isEditor
                ? 'Send results and generate a report to get started.'
                : 'No reports available for this project.'}
            </p>
          </div>
        </div>
      ) : (
        <ReportHistoryTable
          numericProjectId={currentProject?.project_id}
          reports={tableReports}
          isAdmin={isAdmin}
          onDeleteReport={setDeleteReportId}
          selectedBuilds={selectedBuilds}
          onToggleBuild={handleToggleBuild}
        />
      )}

      {/* Pagination controls */}
      {tableReports.length > 0 && (
        <ReportPagination
          page={page}
          totalPages={Math.max(1, pagination?.total_pages ?? 1)}
          onPageChange={setPage}
          perPage={reportsPerPage}
          onPerPageChange={(n) => {
            setReportsPerPage(n)
            setPage(1)
          }}
        />
      )}

      {/* Duration summary */}
      {latest?.duration_ms && (
        <p className="text-muted-foreground flex items-center gap-1 text-xs">
          <Clock size={12} />
          Latest suite duration:{' '}
          <span className="font-mono">{formatDuration(latest.duration_ms)}</span>
        </p>
      )}

      {/* Delete confirmation */}
      <AlertDialog
        open={deleteReportId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteReportId(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete report #{deleteReportId}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete report{' '}
              <span className="font-mono font-medium">#{deleteReportId}</span> for project{' '}
              <span className="font-mono font-medium">
                {formatProjectLabel(currentProject, allProjects)}
              </span>
              . This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteReportId && deleteMutation.mutate(deleteReportId)}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

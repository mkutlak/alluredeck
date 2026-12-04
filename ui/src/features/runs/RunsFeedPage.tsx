import { useEffect } from 'react'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight, GitCommitHorizontal } from 'lucide-react'
import { Link } from 'react-router'

import { env } from '@/lib/env'
import { ROUTES } from '@/lib/routeRegistry'
import { runsFeedOptions } from '@/lib/queries'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { PageHeader } from '@/components/app/PageHeader'
import { FilterBar } from '@/components/app/FilterBar'
import { RecoveryState } from '@/components/app/RecoveryState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Pagination, PaginationContent, PaginationItem } from '@/components/ui/pagination'
import { FeedBranchSelect } from './FeedBranchSelect'
import { GroupFilter } from './GroupFilter'
import { RunRow } from './RunRow'
import { runKeyOf } from './runKey'
import { useFeedParams } from './useFeedParams'
import { navigateRows } from './rowNavigation'

export function RunsFeedPage() {
  const { branch, groupIds, page, setPage, isFiltered, allRunsHref } = useFeedParams()
  useDocumentTitle(`${ROUTES.runs.title} — ${env.appTitle}`)

  const { data, isLoading, isPlaceholderData, isError, refetch } = useQuery({
    ...runsFeedOptions(page, branch, groupIds.length > 0 ? groupIds : undefined),
    placeholderData: keepPreviousData,
  })

  const runs = data?.data ?? []
  const pagination = data?.pagination
  const totalPages = Math.max(1, pagination?.total_pages ?? 1)

  // A page past the end (an old link, a filter that shrank) moves to the last page.
  // Only on real data for this page: placeholder data belongs to the previous one.
  const lastPage = data && !isPlaceholderData ? totalPages : undefined
  useEffect(() => {
    if (lastPage !== undefined && page > lastPage) setPage(lastPage)
  }, [page, lastPage, setPage])

  return (
    <div className="space-y-6" data-testid="runs-feed">
      <PageHeader
        title={ROUTES.runs.title}
        subtitle="Recent pipeline activity across project groups."
        titleVariant="sans"
        toolbar={
          <FilterBar
            filters={
              <>
                <FeedBranchSelect />
                <GroupFilter />
              </>
            }
          />
        }
      />

      {isLoading ? (
        // Same frame as the list, with rows at the real heights (a passing run is
        // 40px, a failing one 73px), so the page does not jump when data arrives.
        <div className="divide-y rounded-lg border">
          {['h-10', 'h-[73px]', 'h-10'].map((height, i) => (
            <Skeleton key={i} className={`${height} w-full rounded-none`} />
          ))}
        </div>
      ) : isError && data === undefined ? (
        <RecoveryState
          as="h2"
          title="Could not load runs"
          description="The request failed. Your filters are kept."
          onRetry={() => void refetch()}
          hideRunsLink
        />
      ) : runs.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed py-16 text-center">
          <GitCommitHorizontal size={36} className="text-muted-foreground/40" />
          {isFiltered ? (
            <>
              <div>
                <p className="font-medium">No runs match these filters</p>
                <p className="text-fact text-sm">
                  Runs on other branches or in other groups are hidden.
                </p>
              </div>
              <Link to={allRunsHref} className="text-primary text-sm hover:underline">
                Show all runs
              </Link>
            </>
          ) : (
            <>
              <div>
                <p className="font-medium">No runs found</p>
                <p className="text-fact text-sm">
                  Runs appear here when suites upload results with CI metadata.
                </p>
              </div>
              <Link to="/projects" className="text-primary text-sm hover:underline">
                Browse projects
              </Link>
            </>
          )}
        </div>
      ) : (
        // One bordered list with divided rows rather than a card per run: the
        // feed is meant to be scanned top to bottom, and per-card padding was
        // most of what made it tall.
        // role="list": Safari drops the list role from a list without bullets.
        // j/k move between rows while focus is in the list.
        <ul role="list" onKeyDown={navigateRows} className="@container divide-y rounded-lg border">
          {runs.map((run) => (
            <RunRow
              // A run is (group, key); its timestamp moves with every suite that uploads, and
              // a new key would rebuild the row and close it while it is being read.
              key={`${run.group_project_id ?? run.group_slug}:${runKeyOf(run)}`}
              run={run}
            />
          ))}
        </ul>
      )}

      {runs.length > 0 && totalPages > 1 && (
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(page - 1)}
                disabled={page <= 1}
              >
                <ChevronLeft size={14} />
                Previous
              </Button>
            </PaginationItem>
            <PaginationItem>
              <span className="text-fact px-4 text-sm">
                Page {page} of {totalPages}
              </span>
            </PaginationItem>
            <PaginationItem>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
              >
                Next
                <ChevronRight size={14} />
              </Button>
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  )
}

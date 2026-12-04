import { Plus, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/app/PageHeader'
import { FilterBar } from '@/components/app/FilterBar'
import { SearchInput } from '@/components/ui/SearchInput'
import { ROUTES } from '@/lib/routeRegistry'
import type { DashboardProjectEntry } from '@/types/api'

interface DashboardHeaderProps {
  projects: DashboardProjectEntry[]
  search: string
  onSearchChange: (value: string) => void
  isFetching: boolean
  onRefetch: () => void
  isAdmin: boolean
  onCreate: () => void
  reorganizing: boolean
  onReorganizeChange: (on: boolean) => void
}

export function DashboardHeader({
  projects,
  search,
  onSearchChange,
  isFetching,
  onRefetch,
  isAdmin,
  onCreate,
  reorganizing,
  onReorganizeChange,
}: DashboardHeaderProps) {
  return (
    <PageHeader
      title={ROUTES.projects.title}
      titleVariant="sans"
      subtitle={`${projects.length} project${projects.length !== 1 ? 's' : ''}`}
      actions={
        <>
          <Button variant="outline" size="icon" onClick={onRefetch} aria-label="Refresh">
            <RefreshCw className={isFetching ? 'animate-spin' : ''} />
          </Button>
          {isAdmin && (
            <>
              {/* One button and a live region that is always mounted, so focus and the
                  announcement survive the toggle. An empty region stays out of the flex gap. */}
              <span
                role="status"
                data-testid="reorganize-status"
                className="text-muted-foreground text-sm empty:sr-only"
              >
                {reorganizing ? 'Reorganizing projects' : ''}
              </span>
              <Button variant="outline" onClick={() => onReorganizeChange(!reorganizing)}>
                {reorganizing ? 'Done' : 'Reorganize'}
              </Button>
            </>
          )}
          {isAdmin && (
            <Button onClick={onCreate}>
              <Plus />
              New project
            </Button>
          )}
        </>
      }
      toolbar={
        <FilterBar
          search={
            <SearchInput
              placeholder="Search..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search projects"
              className="w-48"
            />
          }
        />
      }
    />
  )
}

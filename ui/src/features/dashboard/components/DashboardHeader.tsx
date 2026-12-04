import { Plus, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageHeader } from '@/components/app/PageHeader'
import { FilterBar } from '@/components/app/FilterBar'
import { SearchInput } from '@/components/ui/SearchInput'
import type { DashboardProjectEntry } from '@/types/api'

interface DashboardHeaderProps {
  projects: DashboardProjectEntry[]
  search: string
  onSearchChange: (value: string) => void
  isFetching: boolean
  onRefetch: () => void
  isAdmin: boolean
  onCreate: () => void
}

export function DashboardHeader({
  projects,
  search,
  onSearchChange,
  isFetching,
  onRefetch,
  isAdmin,
  onCreate,
}: DashboardHeaderProps) {
  return (
    <PageHeader
      title="Projects"
      titleVariant="sans"
      subtitle={`${projects.length} project${projects.length !== 1 ? 's' : ''}`}
      actions={
        <>
          <Button variant="outline" size="icon" onClick={onRefetch} aria-label="Refresh">
            <RefreshCw className={isFetching ? 'animate-spin' : ''} />
          </Button>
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

import { useState, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { Plus } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { dashboardOptions } from '@/lib/queries'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { useAuthStore, selectIsAdmin } from '@/store/auth'
import { CreateProjectDialog } from '@/features/projects/CreateProjectDialog'
import type { DndProject } from '@/features/projects/hooks/useProjectDnd'
import type { DashboardProjectEntry } from '@/types/api'
import { formatProjectLabel } from '@/lib/projectLabel'
import { DashboardHeader } from './components/DashboardHeader'
import { DashboardTable } from './components/DashboardTable'
import type { SortDir, SortField } from './components/sort'
import { buildProjectTree } from './components/tree'
import { env } from '@/lib/env'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { ROUTES } from '@/lib/routeRegistry'

export function DashboardPage() {
  useDocumentTitle(`${ROUTES.projects.title} — ${env.appTitle}`)
  const [createOpen, setCreateOpen] = useState(false)
  const [reorganizing, setReorganizing] = useState(false)
  const [search, setSearch] = useState('')
  const [sortField, setSortField] = useState<SortField>('name')
  const [sortDir, setSortDir] = useState<SortDir>('asc')
  const [searchParams] = useSearchParams()
  // An old `?group=<id>` link opens that parent; the URL is read once and never written back.
  const [expandedGroups, setExpandedGroups] = useState<Set<number>>(() => {
    const id = parseInt(searchParams.get('group') ?? '', 10)
    return new Set(Number.isNaN(id) ? [] : [id])
  })
  const isAdmin = useAuthStore(selectIsAdmin)

  const { data, isLoading, isFetching, isError, refetch } = useQuery(dashboardOptions())

  const handleToggleExpand = (projectId: number) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(projectId)) {
        next.delete(projectId)
      } else {
        next.add(projectId)
      }
      return next
    })
  }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDir('asc')
    }
  }

  const tree = useMemo(
    () => buildProjectTree(data?.projects ?? [], search, sortField, sortDir),
    [data, search, sortField, sortDir],
  )

  const allFlatProjects = useMemo(() => {
    if (!data) return undefined
    const flat: DashboardProjectEntry[] = []
    for (const p of data.projects) {
      flat.push(p)
      if (p.children) {
        for (const c of p.children) flat.push(c)
      }
    }
    return flat
  }, [data])

  const dndProjects: DndProject[] = useMemo(() => {
    if (!data) return []
    const items: DndProject[] = []
    for (const p of data.projects) {
      items.push({
        label: formatProjectLabel(p, data.projects),
        projectId: p.project_id,
        parentId: null, // top-level entries in dashboard
        hasChildren: !!(p.is_group && p.children?.length),
      })
      if (p.children) {
        for (const child of p.children) {
          items.push({
            label: formatProjectLabel(child, data.projects),
            projectId: child.project_id,
            parentId: p.project_id,
            hasChildren: false,
          })
        }
      }
    }
    return items
  }, [data])

  if (isLoading) {
    return (
      <div>
        <div className="mb-6">
          <h1 className="text-2xl font-bold">{ROUTES.projects.title}</h1>
        </div>
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-10 animate-pulse rounded-md" />
          ))}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
        <p className="text-lg font-medium">Failed to load dashboard.</p>
        <Button onClick={() => void refetch()}>Retry</Button>
      </div>
    )
  }

  if (!data || data.projects.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
        <p className="text-lg font-medium">No projects yet</p>
        <p className="text-muted-foreground text-sm">
          {isAdmin ? 'Create a project to get started.' : 'Ask an admin to create a project.'}
        </p>
        {isAdmin && (
          <Button onClick={() => setCreateOpen(true)}>
            <Plus />
            Create first project
          </Button>
        )}
        <CreateProjectDialog open={createOpen} onOpenChange={setCreateOpen} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <DashboardHeader
        projects={data.projects}
        search={search}
        onSearchChange={setSearch}
        isFetching={isFetching}
        onRefetch={() => void refetch()}
        isAdmin={isAdmin}
        onCreate={() => setCreateOpen(true)}
        reorganizing={reorganizing}
        onReorganizeChange={setReorganizing}
      />

      <DashboardTable
        rows={tree.rows}
        dndProjects={dndProjects}
        isAdmin={isAdmin}
        reorganizing={reorganizing}
        search={search}
        onSort={handleSort}
        allProjects={allFlatProjects}
        expandedGroups={expandedGroups}
        forcedOpen={tree.forcedOpen}
        onToggleExpand={handleToggleExpand}
      />

      <CreateProjectDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}

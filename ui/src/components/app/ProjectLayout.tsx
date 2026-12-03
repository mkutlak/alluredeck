import { NavLink, Outlet, useLocation, useParams } from 'react-router'
import { env } from '@/lib/env'
import { useProjectFromParam } from '@/lib/resolveProject'
import { formatProjectLabel } from '@/lib/projectLabel'
import { projectNavItems } from '@/lib/projectNav'
import { getRouteTitle, matchRoute, type RouteId } from '@/lib/routeRegistry'
import { cn } from '@/lib/utils'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/app/PageHeader'
import { ReturnLink } from '@/components/app/ReturnLink'
import { TabsNav } from '@/components/ui/tabs-nav'
import { ProjectActionsMenu } from '@/components/app/ProjectActionsMenu'
import { ProjectSummaryChips } from '@/features/projects/ProjectSummaryChips'

// Pages opened from another page, which they offer a way back to.
const CONTEXTUAL_ROUTES: readonly RouteId[] = [
  'buildDefects',
  'projectCompare',
  'projectTests',
  'projectReport',
  'projectTrace',
]

export function ProjectLayout() {
  const { id: projectId } = useParams<{ id: string }>()
  const { project, projects, isLoading } = useProjectFromParam(projectId)
  const { pathname } = useLocation()

  const parentProject = project?.parent_id
    ? projects?.find((p) => p.project_id === project.parent_id)
    : undefined
  // The one place a project route sets the tab title; the pages below do not.
  useDocumentTitle(
    project
      ? `${getRouteTitle(pathname, { project, parentProject })} · ${formatProjectLabel(project, projects)} — ${env.appTitle}`
      : undefined,
  )

  // A full-width route sits in a main area without padding, so the header keeps its own.
  const { id, contentFrame } = matchRoute(pathname).route
  const fullWidth = contentFrame === 'full-width'

  if (isLoading) {
    return (
      <div className={cn('space-y-4', fullWidth && 'px-6 pt-6')}>
        <Skeleton className="h-8 w-64" data-testid="project-layout-skeleton" />
        <Skeleton className="h-8 w-full" data-testid="project-layout-skeleton" />
      </div>
    )
  }

  if (!project) return null

  const isParentProject = (project.children?.length ?? 0) > 0

  return (
    <div className={fullWidth ? 'flex min-h-0 flex-1 flex-col' : 'space-y-6'}>
      <div className={cn('space-y-3', fullWidth && 'px-6 pt-6 pb-4')}>
        <PageHeader
          title={formatProjectLabel(project, projects)}
          subtitle={
            parentProject ? (
              <span className="flex items-center gap-1">
                Part of:{' '}
                <NavLink
                  to={`/projects/${parentProject.project_id}`}
                  className="text-primary hover:underline"
                  data-testid="project-parent-link"
                >
                  {parentProject.slug}
                </NavLink>
              </span>
            ) : undefined
          }
          meta={
            isParentProject ? undefined : <ProjectSummaryChips projectId={project.project_id} />
          }
          actions={<ProjectActionsMenu />}
          toolbar={<TabsNav items={projectNavItems(project)} aria-label="Project sections" />}
        />
        {CONTEXTUAL_ROUTES.includes(id) && (
          <ReturnLink fallback={`/projects/${project.project_id}`} />
        )}
      </div>

      <Outlet />
    </div>
  )
}

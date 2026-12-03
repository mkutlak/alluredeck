import { NavLink, Outlet, useLocation, useParams } from 'react-router'
import { env } from '@/lib/env'
import { useProjectFromParam } from '@/lib/resolveProject'
import { formatProjectLabel } from '@/lib/projectLabel'
import { projectNavItems } from '@/lib/projectNav'
import { getRouteTitle } from '@/lib/routeRegistry'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { Skeleton } from '@/components/ui/skeleton'
import { PageHeader } from '@/components/app/PageHeader'
import { TabsNav } from '@/components/ui/tabs-nav'
import { ProjectActionsMenu } from '@/components/app/ProjectActionsMenu'
import { ProjectSummaryChips } from '@/features/projects/ProjectSummaryChips'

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

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" data-testid="project-layout-skeleton" />
        <Skeleton className="h-8 w-full" data-testid="project-layout-skeleton" />
      </div>
    )
  }

  if (!project) return null

  const isParentProject = (project.children?.length ?? 0) > 0

  return (
    <div className="space-y-6">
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
        meta={isParentProject ? undefined : <ProjectSummaryChips projectId={project.project_id} />}
        actions={<ProjectActionsMenu />}
        toolbar={<TabsNav items={projectNavItems(project)} aria-label="Project sections" />}
      />

      <Outlet />
    </div>
  )
}

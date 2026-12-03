import { useLocation } from 'react-router'
import {
  getBreadcrumbs,
  getProjectSection,
  getRouteTitle,
  matchRoute,
  type BreadcrumbDescriptor,
  type ProjectRouteContext,
  type ProjectSection,
  type RouteMatch,
} from '@/lib/routeRegistry'
import { useProjectFromParam } from '@/lib/resolveProject'

export interface RouteMetadata {
  breadcrumbs: BreadcrumbDescriptor[]
  isLoading: boolean
  match: RouteMatch
  projectContext: ProjectRouteContext
  projectSection: ProjectSection | null
  title: string
}

export function useRouteMetadata(): RouteMetadata {
  const { pathname } = useLocation()
  const match = matchRoute(pathname)
  const { project, projects, isLoading } = useProjectFromParam(
    match.params.id ?? match.params.groupId,
  )
  const parentProject =
    project?.parent_id == null
      ? undefined
      : projects?.find((candidate) => candidate.project_id === project.parent_id)
  const projectContext = { project, parentProject }

  return {
    breadcrumbs: getBreadcrumbs(pathname, projectContext),
    isLoading: (match.route.requiresProjectContext || match.route.id === 'run') && isLoading,
    match,
    projectContext,
    projectSection: getProjectSection(pathname, projectContext),
    title: getRouteTitle(pathname, projectContext),
  }
}

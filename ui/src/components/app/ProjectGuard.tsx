import { Navigate, Outlet, useLocation, useParams } from 'react-router'
import { Loader2 } from 'lucide-react'
import { ApiError } from '@/api/client'
import { useProjectFromParam } from '@/lib/resolveProject'
import { RecoveryState } from '@/components/app/RecoveryState'

export function ProjectGuard() {
  const { id } = useParams<{ id: string }>()
  const { project, isLoading, error, refetch } = useProjectFromParam(id)
  const location = useLocation()
  const { pathname, search, hash } = location
  const state: unknown = location.state

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="text-muted-foreground h-8 w-8 animate-spin" />
      </div>
    )
  }

  if (!project) {
    // Only a 404 (or a clean miss) proves the project is absent; any other failure may be transient.
    const missing = !error || (error instanceof ApiError && error.response?.status === 404)
    return missing ? (
      <RecoveryState title="Project not found" description={`No project with id "${id}".`} />
    ) : (
      <RecoveryState title="Could not load the project" onRetry={refetch} />
    )
  }

  // A slug URL is not unique (child slugs repeat across groups) and the nested routes
  // read the param as an id, so move to the numeric URL, keeping the tab, query and hash.
  if (id !== String(project.project_id)) {
    const to = pathname.replace(/^\/projects\/[^/]+/, `/projects/${project.project_id}`)
    // The redirect is no choice of the user: the page heading takes no focus, as on a numeric URL.
    return (
      <Navigate
        replace
        to={to + search + hash}
        state={{ ...(typeof state === 'object' ? state : null), keepFocus: true }}
      />
    )
  }

  return <Outlet />
}

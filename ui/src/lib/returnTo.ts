import { parsePath } from 'react-router'
import { isRouteVisible, matchRoute, type RouteVisibilityContext } from '@/lib/routeRegistry'

/** Router state a link leaves for a contextual page: where the user came from. */
export interface ReturnToState {
  returnTo: string
}

export function returnState(location: {
  pathname: string
  search: string
  hash: string
}): ReturnToState {
  return { returnTo: location.pathname + location.search + location.hash }
}

/**
 * The opening location from router state, or null when it is missing, not an in-app path of
 * a page this user may open, or the current page. State survives a reload and can be forged
 * by an earlier history entry, so it is checked against the route registry each time.
 */
export function safeReturnTo(
  state: unknown,
  currentPathname: string,
  visibility: RouteVisibilityContext,
): string | null {
  if (typeof state !== 'object' || state === null || !('returnTo' in state)) return null
  const { returnTo } = state
  if (typeof returnTo !== 'string') return null
  if (!returnTo.startsWith('/') || returnTo.startsWith('//') || returnTo.includes('\\')) return null

  const pathname = parsePath(returnTo).pathname ?? ''
  const { route } = matchRoute(pathname)
  if (route.id === 'notFound' || !isRouteVisible(route, visibility)) return null
  return pathname === currentPathname ? null : returnTo
}

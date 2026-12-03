import { Outlet, useLocation } from 'react-router'
import { hasMinimumRole, matchRoute } from '@/lib/routeRegistry'
import { useAuthStore } from '@/store/auth'
import { RecoveryState } from './RecoveryState'

// One role check for every page; the API still enforces access. The MCP capability
// check stays with the one page it concerns.
export function RouteAccessGate() {
  const roles = useAuthStore((s) => s.roles)
  const { pathname } = useLocation()
  const { minimumRole } = matchRoute(pathname).route.access

  if (hasMinimumRole(roles, minimumRole)) return <Outlet />

  return (
    <RecoveryState
      title={`This page needs the ${minimumRole} role`}
      description="Your account does not have it. Ask an administrator for access."
    />
  )
}

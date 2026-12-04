import { Link, useLocation } from 'react-router'
import { Bell, Gauge, Inbox, Rows3, Shield, UsersRound, type LucideIcon } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useAuthStore, selectIsAdmin } from '@/store/auth'
import { getConfig } from '@/api/system'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { env } from '@/lib/env'
import { getActiveDestination, getSidebarGroups, type RouteId } from '@/lib/routeRegistry'

const ROUTE_ICONS: Partial<Record<RouteId, LucideIcon>> = {
  runs: Rows3,
  projects: Gauge,
  webhooks: Bell,
  systemMonitor: Shield,
  pendingProposals: Inbox,
  users: UsersRound,
}

export function AppSidebar() {
  const roles = useAuthStore((s) => s.roles)
  const isAdmin = useAuthStore(selectIsAdmin)
  const { pathname } = useLocation()
  const { openMobile, setOpenMobile } = useSidebar()

  const { data: configResp } = useQuery({
    queryKey: ['config'],
    queryFn: getConfig,
    enabled: isAdmin,
  })

  const groups = getSidebarGroups({
    roles,
    capabilities: { mcpEnabled: configResp?.data?.mcp_enabled },
  })
  const activeDestination = getActiveDestination(pathname)

  return (
    <Sidebar collapsible="icon" className="h-full">
      <SidebarContent>
        {/* flex-1 flex-col: the administration group's mt-auto needs a flex column to push against. */}
        <nav aria-label="Main" className="flex flex-1 flex-col gap-2">
          {groups.map((group) => (
            <SidebarGroup
              key={group.id}
              className={group.id === 'administration' ? 'mt-auto' : undefined}
            >
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarMenu>
                {group.items.map((route) => {
                  const Icon = ROUTE_ICONS[route.id]
                  // NavLink derives aria-current from its own match and cannot be told it is
                  // current; the active destination also covers nested routes, so Link it is.
                  const isActive =
                    activeDestination !== null && activeDestination === route.activeDestination
                  return (
                    <SidebarMenuItem key={route.id}>
                      <SidebarMenuButton
                        asChild
                        isActive={isActive}
                        tooltip={route.sidebarLabel ?? undefined}
                      >
                        <Link
                          to={route.pattern}
                          // The drawer closes and gives focus back to its trigger.
                          state={openMobile ? { keepFocus: true } : undefined}
                          aria-current={isActive ? 'page' : undefined}
                          onClick={() => setOpenMobile(false)}
                        >
                          {Icon && <Icon />}
                          <span>{route.sidebarLabel}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroup>
          ))}
        </nav>
      </SidebarContent>
      <SidebarFooter>
        <p className="text-fact px-2 py-1 text-xs">v{env.appVersion}</p>
      </SidebarFooter>
    </Sidebar>
  )
}

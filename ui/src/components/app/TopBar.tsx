import { Link, useNavigate } from 'react-router'
import { Moon, Sun, LogOut, User, Search, Key, UserCircle, type LucideIcon } from 'lucide-react'
import { useTheme } from 'next-themes'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Separator } from '@/components/ui/separator'
import { SidebarTrigger } from '@/components/ui/sidebar'
import { getAccountRoutes, type RouteId } from '@/lib/routeRegistry'
import { useAuthStore, selectIsAdmin, selectIsEditor } from '@/store/auth'
import { logout } from '@/api/auth'
import { toast } from '@/components/ui/use-toast'
import { useSearchCommand } from '@/features/search'
import { CreateMenu } from './CreateMenu'

const ACCOUNT_ICONS: Partial<Record<RouteId, LucideIcon>> = {
  profile: UserCircle,
  apiKeys: Key,
}

export function TopBar() {
  const { theme, setTheme } = useTheme()
  const username = useAuthStore((s) => s.username)
  const roles = useAuthStore((s) => s.roles)
  const isAdmin = useAuthStore(selectIsAdmin)
  const isEditor = useAuthStore(selectIsEditor)
  const clearAuth = useAuthStore((s) => s.clearAuth)
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const { setOpen: setSearchOpen } = useSearchCommand()
  // The key handler takes either modifier; the hint shows the one the platform uses.
  const searchHint = navigator.platform.startsWith('Mac') ? '⌘K' : 'Ctrl K'

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSettled: () => {
      clearAuth()
      queryClient.clear()
      void navigate('/login', { replace: true })
    },
  })

  const handleThemeToggle = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark')
  }

  return (
    <header className="bg-background z-50 flex h-12 shrink-0 items-center gap-2 border-b px-4">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="hidden h-4 sm:block" />

      <Link to="/" className="flex items-center gap-2 text-sm font-semibold">
        <img src="/favicon.svg" alt="" className="h-5 w-5" />
        <span className="max-sm:sr-only">AllureDeck</span>
      </Link>
      <div className="flex-1" />

      {/* Search trigger */}
      <Button
        variant="ghost"
        className="text-fact h-8 gap-2 px-3 text-sm"
        onClick={() => setSearchOpen(true)}
        // The name holds all the visible text (WCAG 2.5.3), and so tells the shortcut too.
        aria-label={`Search ${searchHint}`}
      >
        <Search size={16} />
        <span className="hidden sm:inline">Search...</span>
        <kbd className="bg-muted text-foreground pointer-events-none hidden rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium select-none sm:inline">
          {searchHint}
        </kbd>
      </Button>

      {/* Create menu (admin only) */}
      <CreateMenu />

      {/* Theme toggle */}
      <Button variant="ghost" size="icon" onClick={handleThemeToggle} aria-label="Toggle theme">
        {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
      </Button>

      {/* User menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="User menu">
            <User size={16} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium">{username ?? 'User'}</p>
              <p className="text-muted-foreground text-xs">
                {isAdmin ? 'Administrator' : isEditor ? 'Editor' : 'Viewer'}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {getAccountRoutes({ roles }).map((route) => {
            const Icon = ACCOUNT_ICONS[route.id]
            return (
              <DropdownMenuItem key={route.id} asChild>
                <Link to={route.pattern} className="flex cursor-pointer items-center gap-2">
                  {Icon && <Icon size={14} />}
                  {route.accountLabel}
                </Link>
              </DropdownMenuItem>
            )
          })}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => {
              logoutMutation.mutate()
              toast({ title: 'Signed out', description: 'You have been logged out.' })
            }}
            className="text-destructive focus:text-destructive"
          >
            <LogOut size={14} />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}

import { useLocation } from 'react-router'
import { TooltipProvider } from '@/components/ui/tooltip'
import { SidebarInset, SidebarProvider, readSidebarOpen } from '@/components/ui/sidebar'
import { SearchCommand } from '@/features/search'
import { usePreferencesSync } from '@/hooks/usePreferencesSync'
import { matchRoute } from '@/lib/routeRegistry'
import { cn } from '@/lib/utils'
import { AppSidebar } from './AppSidebar'
import { BreadcrumbBar } from './BreadcrumbBar'
import { RouteAccessGate } from './RouteAccessGate'
import { TopBar } from './TopBar'
import { useRouteHeadingFocus } from './useRouteHeadingFocus'

export function Layout() {
  usePreferencesSync()
  useRouteHeadingFocus()
  const { pathname } = useLocation()
  const fullWidth = matchRoute(pathname).route.contentFrame === 'full-width'

  return (
    <TooltipProvider>
      <SearchCommand>
        <SidebarProvider
          defaultOpen={readSidebarOpen()}
          className="h-svh min-h-0 flex-col overflow-hidden"
        >
          {/* The router would treat the hash as a navigation, so the link moves focus itself.
              The content is focusable only until focus leaves it: a permanent tabindex would
              take focus on every click into blank space. z-[60]: above the top bar (z-50),
              below toasts (z-[100]). */}
          <a
            href="#main-content"
            onClick={(e) => {
              e.preventDefault()
              const main = document.getElementById('main-content')
              if (!main) return
              main.tabIndex = -1
              main.focus()
              if (document.activeElement !== main) main.removeAttribute('tabindex')
              main.addEventListener('blur', () => main.removeAttribute('tabindex'), { once: true })
            }}
            className="focus:bg-background focus:text-foreground sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-md focus:border focus:px-3 focus:py-2 focus:text-sm"
          >
            Skip to content
          </a>
          <TopBar />
          <BreadcrumbBar />
          <div className="flex min-h-0 flex-1">
            <AppSidebar />
            {/* min-w-0: a flex item defaults to min-width:auto, so one long unbroken line
                (an error message) would widen the pane and squeeze the sidebar. */}
            <SidebarInset className="min-w-0">
              {/* A viewer owns the full width and height; the page below frames itself. */}
              <div
                id="main-content"
                className={cn(
                  'flex-1 focus:outline-none',
                  fullWidth ? 'flex min-h-0 flex-col overflow-hidden' : 'overflow-auto p-6',
                )}
              >
                <RouteAccessGate />
              </div>
            </SidebarInset>
          </div>
        </SidebarProvider>
      </SearchCommand>
    </TooltipProvider>
  )
}

import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

function keepsFocus(state: unknown): boolean {
  return (
    typeof state === 'object' && state !== null && 'keepFocus' in state && state.keepFocus === true
  )
}

function focusHeading(): boolean {
  const heading = document.querySelector<HTMLElement>('#main-content h1')
  if (!heading) return false
  heading.tabIndex = -1
  heading.focus({ preventScroll: true })
  return true
}

/**
 * After a navigation to another path, moves focus to the page heading so a keyboard or
 * screen reader user starts at the top of the new page. A lazy page has no heading yet,
 * so wait for it; the next navigation stops the wait.
 */
export function useRouteHeadingFocus(): void {
  const location = useLocation()
  const { pathname } = location
  const state: unknown = location.state
  const previousPathname = useRef(pathname)

  useEffect(() => {
    if (previousPathname.current === pathname) return
    previousPathname.current = pathname
    if (keepsFocus(state) || focusHeading()) return

    const main = document.getElementById('main-content')
    if (!main) return
    const observer = new MutationObserver(() => {
      if (focusHeading()) observer.disconnect()
    })
    observer.observe(main, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [pathname, state])
}

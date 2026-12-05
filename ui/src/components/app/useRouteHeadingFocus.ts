import { useEffectEvent, useLayoutEffect, useRef } from 'react'
import { useLocation } from 'react-router'

function keepsFocus(state: unknown): boolean {
  return (
    typeof state === 'object' && state !== null && 'keepFocus' in state && state.keepFocus === true
  )
}

/**
 * After a navigation to another path, moves focus to the page heading so a keyboard or
 * screen reader user starts at the top of the new page. A lazy page has no heading yet, and
 * a page may replace its heading once its data arrives, so keep watching until the next
 * navigation. Focus moves only while it sits on the page body or on the element it was on:
 * a control the user has chosen since keeps it.
 */
export function useRouteHeadingFocus(): void {
  const location = useLocation()
  const { pathname } = location
  const previousPathname = useRef(pathname)
  // Read when the pathname changes; a later change of the state alone must not restart the effect.
  const arrivedWithKeepFocus = useEffectEvent(() => keepsFocus(location.state))

  // A layout effect runs before every child's passive effect, so a page's own focus target wins.
  useLayoutEffect(() => {
    if (previousPathname.current === pathname) return
    previousPathname.current = pathname
    if (arrivedWithKeepFocus()) return

    const main = document.getElementById('main-content')
    if (!main) return
    let focusHolder = document.activeElement
    let focused: HTMLElement | null = null

    const focusHeading = () => {
      if (focused?.isConnected) return
      const active = document.activeElement
      if (active !== document.body && active !== focusHolder) return
      focused = main.querySelector('h1')
      if (!focused) return
      focused.tabIndex = -1
      focused.focus({ preventScroll: true })
      focusHolder = focused
    }

    focusHeading()
    const observer = new MutationObserver(focusHeading)
    observer.observe(main, { childList: true, subtree: true })
    return () => observer.disconnect()
  }, [pathname])
}

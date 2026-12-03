import { ArrowLeft } from 'lucide-react'
import { Link, parsePath, useLocation } from 'react-router'
import { safeReturnTo } from '@/lib/returnTo'
import { getRouteTitle } from '@/lib/routeRegistry'
import { useAuthStore } from '@/store/auth'
import { useRouteMetadata } from './useRouteMetadata'

/** Back to the page that opened this one when that is safe, else to `fallback`. */
export function ReturnLink({ fallback }: { fallback: string }) {
  const location = useLocation()
  const roles = useAuthStore((state) => state.roles)
  const { projectContext } = useRouteMetadata()

  const target = safeReturnTo(location.state, location.pathname, { roles }) ?? fallback
  const title = getRouteTitle(parsePath(target).pathname ?? '', projectContext)

  return (
    <Link
      to={target}
      className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
    >
      <ArrowLeft size={14} aria-hidden="true" />
      {`Back to ${title}`}
    </Link>
  )
}

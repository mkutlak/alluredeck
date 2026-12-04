import { Link, NavLink } from 'react-router'
import { cn } from '@/lib/utils'

export interface TabsNavItem {
  to: string
  label: string
  end?: boolean
  /** When defined, decides the active style and `aria-current` instead of the route match. */
  active?: boolean
  'data-testid'?: string
}

export interface TabsNavProps {
  items: TabsNavItem[]
  'aria-label': string
  className?: string
}

const tabClass = (isActive: boolean) =>
  cn(
    '-mb-px border-b-2 px-3 py-2 text-sm transition-colors pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center',
    isActive
      ? 'border-primary text-foreground font-medium'
      : 'text-muted-foreground hover:text-foreground hover:border-muted-foreground/30 border-transparent',
  )

export function TabsNav({ items, 'aria-label': ariaLabel, className }: TabsNavProps) {
  return (
    <nav aria-label={ariaLabel} className={cn('flex items-center gap-1 border-b', className)}>
      {items.map((item) =>
        // NavLink cannot be told it is current, so an item that is gets a plain Link.
        item.active === undefined ? (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            data-testid={item['data-testid']}
            className={({ isActive }) => tabClass(isActive)}
          >
            {item.label}
          </NavLink>
        ) : (
          <Link
            key={item.to}
            to={item.to}
            aria-current={item.active ? 'page' : undefined}
            data-testid={item['data-testid']}
            className={tabClass(item.active)}
          >
            {item.label}
          </Link>
        ),
      )}
    </nav>
  )
}

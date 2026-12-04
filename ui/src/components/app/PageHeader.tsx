import { type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface PageHeaderProps {
  title: ReactNode
  /** 'h2' where a page header above already holds the h1 */
  as?: 'h1' | 'h2'
  /** default 'mono' (project pages); 'sans' for global pages */
  titleVariant?: 'mono' | 'sans'
  /** muted text-sm line under title */
  subtitle?: ReactNode
  /** optional row under subtitle (e.g. stat chips) */
  meta?: ReactNode
  /** right-aligned, centered with title */
  actions?: ReactNode
  /** full-width row below */
  toolbar?: ReactNode
}

export function PageHeader({
  title,
  as: Heading = 'h1',
  titleVariant = 'mono',
  subtitle,
  meta,
  actions,
  toolbar,
}: PageHeaderProps) {
  return (
    <header className="space-y-2">
      <div className="flex items-start justify-between gap-x-4 gap-y-2 max-sm:flex-wrap">
        <div className="min-w-0">
          <Heading className={cn('text-2xl font-semibold', titleVariant !== 'sans' && 'font-mono')}>
            {title}
          </Heading>
          {subtitle && <p className="text-muted-foreground text-sm">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 sm:shrink-0">{actions}</div>}
      </div>
      {meta}
      {toolbar}
    </header>
  )
}

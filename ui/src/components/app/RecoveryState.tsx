import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

export interface RecoveryStateProps {
  title: string
  description?: string
  onRetry?: () => void
  /** 'h2' where a page header above already holds the h1 */
  as?: 'h1' | 'h2'
  /** On the Runs page itself, where the link would drop the filters and the page */
  hideRunsLink?: boolean
}

export function RecoveryState({
  title,
  description,
  onRetry,
  as: Heading = 'h1',
  hideRunsLink,
}: RecoveryStateProps) {
  return (
    <div
      role={onRetry ? 'alert' : undefined}
      className="flex flex-col items-center justify-center gap-3 py-24 text-center"
    >
      <Heading className="text-lg font-medium">{title}</Heading>
      {description && <p className="text-muted-foreground text-sm">{description}</p>}
      <div className="flex items-center gap-2">
        {onRetry && <Button onClick={onRetry}>Retry</Button>}
        {!hideRunsLink && (
          <Button asChild variant="outline">
            <Link to="/">Go to Runs</Link>
          </Button>
        )}
        <Button asChild variant="outline">
          <Link to="/projects">Go to Projects</Link>
        </Button>
      </div>
    </div>
  )
}

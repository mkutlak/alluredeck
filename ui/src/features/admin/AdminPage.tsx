import { JobsCard } from './components/JobsCard'
import { ResultsCard } from './components/ResultsCard'
import { env } from '@/lib/env'
import { useDocumentTitle } from '@/lib/useDocumentTitle'
import { ROUTES } from '@/lib/routeRegistry'

export function AdminPage() {
  useDocumentTitle(`${ROUTES.systemMonitor.title} — ${env.appTitle}`)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">{ROUTES.systemMonitor.title}</h1>
      <JobsCard />
      <ResultsCard />
    </div>
  )
}

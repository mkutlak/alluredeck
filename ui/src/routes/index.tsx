import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { AuthGuard } from '@/features/auth/AuthGuard'
import { LoginPage } from '@/features/auth/LoginPage'
import { Layout } from '@/components/app/Layout'
import { ErrorBoundary } from '@/components/app/ErrorBoundary'
import { ProjectGuard } from '@/components/app/ProjectGuard'
import { ProjectLayout } from '@/components/app/ProjectLayout'
import { RecoveryState } from '@/components/app/RecoveryState'
import { getRouterPath } from '@/lib/routeRegistry'

const DashboardPage = lazy(() =>
  import('@/features/dashboard').then((m) => ({ default: m.DashboardPage })),
)
const RunsFeedPage = lazy(() =>
  import('@/features/runs').then((m) => ({ default: m.RunsFeedPage })),
)
const RunPage = lazy(() => import('@/features/runs').then((m) => ({ default: m.RunPage })))
const OverviewTab = lazy(() =>
  import('@/features/projects/OverviewTab').then((m) => ({ default: m.OverviewTab })),
)
const AnalyticsTab = lazy(() =>
  import('@/features/analytics/AnalyticsTab').then((m) => ({ default: m.AnalyticsTab })),
)
const KnownIssuesTab = lazy(() =>
  import('@/features/known-issues/KnownIssuesTab').then((m) => ({ default: m.KnownIssuesTab })),
)
const TimelineTab = lazy(() =>
  import('@/features/timeline/TimelineTab').then((m) => ({ default: m.TimelineTab })),
)
const ReportViewerPage = lazy(() =>
  import('@/features/reports/ReportViewerPage').then((m) => ({ default: m.ReportViewerPage })),
)
const ComparePage = lazy(() =>
  import('@/features/compare/ComparePage').then((m) => ({ default: m.ComparePage })),
)
const AdminPage = lazy(() => import('@/features/admin').then((m) => ({ default: m.AdminPage })))
const PendingProposalsPage = lazy(() =>
  import('@/features/admin/PendingProposalsPage').then((m) => ({
    default: m.PendingProposalsPage,
  })),
)
const APIKeysPage = lazy(() =>
  import('@/features/settings/APIKeysPage').then((m) => ({ default: m.APIKeysPage })),
)
const WebhooksPage = lazy(() =>
  import('@/features/settings/WebhooksPage').then((m) => ({
    default: m.WebhooksPage,
  })),
)
const UsersPage = lazy(() =>
  import('@/features/settings/users/UsersPage').then((m) => ({ default: m.UsersPage })),
)
const ProfilePage = lazy(() =>
  import('@/features/settings/users/ProfilePage').then((m) => ({ default: m.ProfilePage })),
)
const TestHistoryPage = lazy(() =>
  import('@/features/tests/TestHistoryPage').then((m) => ({ default: m.TestHistoryPage })),
)
const AttachmentsTab = lazy(() =>
  import('@/features/attachments').then((m) => ({ default: m.AttachmentsTab })),
)
const ProjectDefectsView = lazy(() =>
  import('@/features/defects/ProjectDefectsView').then((m) => ({ default: m.ProjectDefectsView })),
)
const BuildDefectsView = lazy(() =>
  import('@/features/defects/BuildDefectsView').then((m) => ({ default: m.BuildDefectsView })),
)
const TraceViewerPage = lazy(() => import('@/features/trace/TraceViewerPage'))

function PageLoader() {
  return (
    <div role="status" className="flex h-64 items-center justify-center">
      <div
        aria-hidden="true"
        className="border-primary h-6 w-6 animate-spin rounded-full border-2 border-t-transparent"
      />
      <span className="sr-only">Loading page</span>
    </div>
  )
}

// Inside a project the header above already holds the h1, so there it passes as="h2".
function NotFound({ as }: { as?: 'h2' }) {
  return (
    <RecoveryState
      as={as}
      title="Page not found"
      description="The page you're looking for doesn't exist."
    />
  )
}

export function AppRoutes() {
  return (
    <ErrorBoundary>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          element={
            <AuthGuard>
              <Layout />
            </AuthGuard>
          }
        >
          <Route
            index
            element={
              <Suspense fallback={<PageLoader />}>
                <RunsFeedPage />
              </Suspense>
            }
          />
          <Route
            path={getRouterPath('run')}
            element={
              <Suspense fallback={<PageLoader />}>
                <RunPage />
              </Suspense>
            }
          />
          <Route
            path={getRouterPath('projects')}
            element={
              <Suspense fallback={<PageLoader />}>
                <DashboardPage />
              </Suspense>
            }
          />
          <Route path={getRouterPath('projectIndex')} element={<ProjectGuard />}>
            <Route element={<ProjectLayout />}>
              <Route
                index
                element={
                  <Suspense fallback={<PageLoader />}>
                    <OverviewTab />
                  </Suspense>
                }
              />
              <Route
                path={getRouterPath('projectAnalytics', 'projectIndex')}
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AnalyticsTab />
                  </Suspense>
                }
              />
              <Route
                path={getRouterPath('projectKnownIssues', 'projectIndex')}
                element={
                  <Suspense fallback={<PageLoader />}>
                    <KnownIssuesTab />
                  </Suspense>
                }
              />
              <Route
                path={getRouterPath('projectDefects', 'projectIndex')}
                element={
                  <Suspense fallback={<PageLoader />}>
                    <ProjectDefectsView />
                  </Suspense>
                }
              />
              <Route
                path={getRouterPath('projectTimeline', 'projectIndex')}
                element={
                  <Suspense fallback={<PageLoader />}>
                    <TimelineTab />
                  </Suspense>
                }
              />
              <Route
                path={getRouterPath('projectAttachments', 'projectIndex')}
                element={
                  <Suspense fallback={<PageLoader />}>
                    <AttachmentsTab />
                  </Suspense>
                }
              />
              <Route
                path={getRouterPath('buildDefects', 'projectIndex')}
                element={
                  <Suspense fallback={<PageLoader />}>
                    <BuildDefectsView />
                  </Suspense>
                }
              />
              <Route
                path={getRouterPath('projectCompare', 'projectIndex')}
                element={
                  <Suspense fallback={<PageLoader />}>
                    <ComparePage />
                  </Suspense>
                }
              />
              <Route
                path={getRouterPath('projectTests', 'projectIndex')}
                element={
                  <Suspense fallback={<PageLoader />}>
                    <TestHistoryPage />
                  </Suspense>
                }
              />
              <Route
                path={getRouterPath('projectReport', 'projectIndex')}
                element={
                  <Suspense fallback={<PageLoader />}>
                    <ReportViewerPage />
                  </Suspense>
                }
              />
              <Route
                path={getRouterPath('projectTrace', 'projectIndex')}
                element={
                  <Suspense fallback={<PageLoader />}>
                    <TraceViewerPage />
                  </Suspense>
                }
              />
              <Route path="*" element={<NotFound as="h2" />} />
            </Route>
          </Route>
          <Route
            path={getRouterPath('systemMonitor')}
            element={
              <Suspense fallback={<PageLoader />}>
                <AdminPage />
              </Suspense>
            }
          />
          <Route
            path={getRouterPath('pendingProposals')}
            element={
              <Suspense fallback={<PageLoader />}>
                <PendingProposalsPage />
              </Suspense>
            }
          />
          <Route
            path={getRouterPath('apiKeys')}
            element={
              <Suspense fallback={<PageLoader />}>
                <APIKeysPage />
              </Suspense>
            }
          />
          <Route
            path={getRouterPath('webhooks')}
            element={
              <Suspense fallback={<PageLoader />}>
                <WebhooksPage />
              </Suspense>
            }
          />
          <Route
            path={getRouterPath('users')}
            element={
              <Suspense fallback={<PageLoader />}>
                <UsersPage />
              </Suspense>
            }
          />
          <Route
            path={getRouterPath('profile')}
            element={
              <Suspense fallback={<PageLoader />}>
                <ProfilePage />
              </Suspense>
            }
          />
          <Route
            path={getRouterPath('dashboardRedirect')}
            element={<Navigate to="/projects" replace />}
          />
          <Route path={getRouterPath('notFound')} element={<NotFound />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ErrorBoundary>
  )
}

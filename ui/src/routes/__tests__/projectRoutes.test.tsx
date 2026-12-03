import { screen, waitFor } from '@testing-library/react'
import { Outlet, useLocation } from 'react-router'
import { vi } from 'vitest'
import { renderWithProviders } from '@/test/render'
import { AppRoutes } from '..'

// Only the layout is under test: auth, the shell, the chips and the pages are stand-ins.
vi.mock('@/features/auth/AuthGuard', () => ({
  AuthGuard: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))
vi.mock('@/components/app/Layout', () => ({
  Layout: function Layout() {
    const { pathname, search } = useLocation()
    return (
      <>
        <p data-testid="location">{pathname + search}</p>
        <Outlet />
      </>
    )
  },
}))
vi.mock('@/features/projects/ProjectSummaryChips', () => ({ ProjectSummaryChips: () => null }))
vi.mock('@/features/defects/BuildDefectsView', () => ({ BuildDefectsView: () => <p>page</p> }))
vi.mock('@/features/compare/ComparePage', () => ({ ComparePage: () => <p>page</p> }))
vi.mock('@/features/tests/TestHistoryPage', () => ({ TestHistoryPage: () => <p>page</p> }))
vi.mock('@/features/reports/ReportViewerPage', () => ({ ReportViewerPage: () => <p>page</p> }))
vi.mock('@/features/trace/TraceViewerPage', () => ({ default: () => <p>page</p> }))
vi.mock('@/api/projects', () => ({
  getProjectIndex: vi.fn().mockResolvedValue({
    data: [
      { project_id: 3, slug: 'webshop', children: [12] },
      { project_id: 12, slug: 'webshop-web', parent_id: 3 },
    ],
    metadata: { message: 'ok' },
  }),
  getProject: vi.fn(),
}))

function renderAt(url: string) {
  return renderWithProviders(<AppRoutes />, { route: url })
}

function currentUrl() {
  return screen.getByTestId('location').textContent
}

describe('project routes', () => {
  it.each(['compare?a=1&b=2', 'tests', 'builds/5/defects', 'reports/5', 'trace/x'])(
    'keeps the project header on %s',
    async (path) => {
      renderAt(`/projects/12/${path}`)
      expect(
        await screen.findByRole('heading', { level: 1, name: 'webshop/webshop-web' }),
      ).toBeVisible()
      expect(screen.getByRole('navigation', { name: 'Project sections' })).toBeVisible()
    },
  )

  it('redirects a slug bookmark of a contextual route to the numeric URL', async () => {
    renderAt('/projects/webshop-web/compare?a=1&b=2')
    await waitFor(() => expect(currentUrl()).toBe('/projects/12/compare?a=1&b=2'))
    expect(screen.getByRole('heading', { level: 1, name: 'webshop/webshop-web' })).toBeVisible()
  })

  it('keeps the project header on an unknown path inside a project', async () => {
    renderAt('/projects/12/nope')
    expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeVisible()
    expect(screen.getByRole('heading', { level: 1, name: 'webshop/webshop-web' })).toBeVisible()
    expect(screen.getByRole('navigation', { name: 'Project sections' })).toBeVisible()
  })

  it('renders the not-found state with its own h1 outside a project', async () => {
    renderAt('/nope')
    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
  })
})

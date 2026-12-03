import { screen, waitFor } from '@testing-library/react'
import { Outlet, useLocation, type InitialEntry } from 'react-router'
import { vi } from 'vitest'
import { useAuthStore } from '@/store/auth'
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

function renderAt(entry: InitialEntry) {
  return renderWithProviders(<AppRoutes />, { route: entry })
}

beforeEach(() => {
  useAuthStore.setState({ roles: ['viewer'] })
})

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

  it('offers a return to the opening page with its query', async () => {
    renderAt({
      pathname: '/projects/12/reports/5',
      state: { returnTo: '/projects/12/defects?status=open' },
    })
    expect(await screen.findByRole('link', { name: 'Back to Defects' })).toHaveAttribute(
      'href',
      '/projects/12/defects?status=open',
    )
  })

  it('falls back to the project when the return state is forged', async () => {
    renderAt({ pathname: '/projects/12/reports/5', state: { returnTo: '//evil.example' } })
    expect(await screen.findByRole('link', { name: 'Back to Overview' })).toHaveAttribute(
      'href',
      '/projects/12',
    )
  })

  it('offers no return on a page that is not contextual', async () => {
    renderAt('/projects/12/defects')
    await screen.findByRole('navigation', { name: 'Project sections' })
    expect(screen.queryByRole('link', { name: /^Back to/ })).not.toBeInTheDocument()
  })

  it('renders the not-found state with its own h1 outside a project', async () => {
    renderAt('/nope')
    expect(await screen.findByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()
  })
})

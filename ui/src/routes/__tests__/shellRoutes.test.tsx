import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { vi } from 'vitest'
import { getConfig } from '@/api/system'
import { fetchBuildDefects, fetchBuildDefectSummary } from '@/api/defects'
import { getProjectIndex } from '@/api/projects'
import { fetchBuildComparison } from '@/api/reports'
import { useAuthStore, type Role } from '@/store/auth'
import { renderWithProviders } from '@/test/render'
import type { ConfigData } from '@/types/api'
import { AppRoutes } from '..'

// The real shell and route tree are under test: auth, search, preferences and the pages are
// stand-ins, each page reduced to the heading it owns.
vi.mock('@/features/auth/AuthGuard', () => ({
  AuthGuard: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}))
vi.mock('@/hooks/usePreferencesSync', () => ({ usePreferencesSync: () => undefined }))
vi.mock('@/features/search', () => ({
  SearchCommand: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  useSearchCommand: () => ({ setOpen: vi.fn() }),
}))
vi.mock('@/features/runs', () => ({
  RunsFeedPage: () => <h1>Runs</h1>,
  RunPage: () => <h1>Run</h1>,
}))
vi.mock('@/features/dashboard', () => ({ DashboardPage: () => <h1>Projects</h1> }))
vi.mock('@/features/admin', () => ({ AdminPage: () => <h1>System Monitor</h1> }))
vi.mock('@/features/projects/ProjectSummaryChips', () => ({ ProjectSummaryChips: () => null }))
vi.mock('@/features/known-issues/KnownIssuesTab', () => ({
  KnownIssuesTab: () => <p>known issues</p>,
}))
vi.mock('@/api/defects')
vi.mock('@/api/projects')
vi.mock('@/api/reports')
vi.mock('@/api/system')

// SidebarProvider's mobile check needs matchMedia, which jsdom lacks.
vi.stubGlobal('matchMedia', () => ({
  matches: false,
  addEventListener() {},
  removeEventListener() {},
}))

function renderAt(url: string, { role }: { role: Role }) {
  useAuthStore.setState({ roles: [role] })
  vi.mocked(getConfig).mockResolvedValue({
    data: { mcp_enabled: false } as ConfigData,
    metadata: { message: 'OK' },
  })
  vi.mocked(getProjectIndex).mockResolvedValue({
    data: [{ project_id: 12, slug: 'webshop' }],
    metadata: { message: 'OK' },
  })
  return renderWithProviders(<AppRoutes />, { route: url })
}

describe('the shell', () => {
  it('names the required role when a viewer opens /admin', async () => {
    renderAt('/admin', { role: 'viewer' })
    expect(
      await screen.findByRole('heading', { name: 'This page needs the admin role' }),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'Go to Runs' })).toHaveAttribute('href', '/')
    expect(screen.queryByRole('heading', { name: 'System Monitor' })).toBeNull()
  })

  it('names the required role when a viewer opens the percent-encoded /%61dmin', async () => {
    renderAt('/%61dmin', { role: 'viewer' })
    expect(
      await screen.findByRole('heading', { name: 'This page needs the admin role' }),
    ).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'System Monitor' })).toBeNull()
  })

  it('lets an admin open /admin', async () => {
    renderAt('/admin', { role: 'admin' })
    expect(await screen.findByRole('heading', { name: 'System Monitor' })).toBeVisible()
  })

  it('moves focus to the heading of a lazily loaded page', async () => {
    renderAt('/', { role: 'viewer' })
    await userEvent.click(await screen.findByRole('link', { name: 'Projects' }))
    await waitFor(() =>
      expect(screen.getByRole('heading', { level: 1, name: 'Projects' })).toHaveFocus(),
    )
  })

  it('announces the page loader', async () => {
    // A lazy page loads once per file, so this test owns the one no other test opens.
    renderAt('/runs/12/48213', { role: 'viewer' })
    expect(screen.getByRole('status')).toHaveTextContent('Loading page')
    // Let the lazy page settle before the test ends.
    expect(await screen.findByRole('heading', { name: 'Run' })).toBeVisible()
  })

  it.each([
    ['/projects/12/compare?a=1&b=2', 'Build Comparison'],
    ['/projects/12/builds/42/defects', 'Build #42 — Defects'],
  ])('keeps the project name as the only h1 on %s', async (url, pageHeading) => {
    vi.mocked(fetchBuildComparison).mockResolvedValue({
      build_a: 1,
      build_b: 2,
      summary: { regressed: 0, fixed: 0, added: 0, removed: 0, total: 0 },
      tests: [],
    })
    vi.mocked(fetchBuildDefectSummary).mockResolvedValue({
      total_groups: 0,
      affected_tests: 0,
      new_defects: 0,
      regressions: 0,
      by_category: {},
      by_resolution: {},
    })
    vi.mocked(fetchBuildDefects).mockResolvedValue({
      data: [],
      metadata: { message: 'OK' },
      pagination: { total: 0, page: 1, per_page: 25, total_pages: 0 },
    })
    renderAt(url, { role: 'viewer' })
    expect(await screen.findByRole('heading', { level: 2, name: pageHeading })).toBeVisible()
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
      'webshop',
    ])
  })

  it('names every navigation region differently', async () => {
    renderAt('/projects/12/known-issues', { role: 'admin' })
    await screen.findByRole('navigation', { name: 'Project sections' })
    const names = screen.getAllByRole('navigation').map((nav) => nav.getAttribute('aria-label'))
    expect(names).toContain('Main')
    expect(names).not.toContain(null)
    expect(new Set(names).size).toBe(names.length)
  })
})

import { afterEach, describe, it, expect, vi } from 'vitest'
import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router'
import { renderWithProviders } from '@/test/render'
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { useAuthStore, type Role } from '@/store/auth'
import { getConfig } from '@/api/system'
import type { ApiResponse, ConfigData } from '@/types/api'
import { AppSidebar } from '../AppSidebar'

vi.mock('@/api/system')

// SidebarProvider's mobile check needs matchMedia, which jsdom lacks.
vi.stubGlobal('matchMedia', () => ({
  matches: false,
  addEventListener() {},
  removeEventListener() {},
}))

// What the heading focus reads from the navigation that a click starts.
function KeepFocusProbe() {
  const { state } = useLocation()
  return <p data-testid="keep-focus">{String(state?.keepFocus === true)}</p>
}

function renderSidebar({
  role,
  mcpEnabled,
  path = '/',
}: {
  role: Role
  mcpEnabled: boolean
  path?: string
}) {
  useAuthStore.setState({ roles: [role] })
  vi.mocked(getConfig).mockResolvedValue({
    data: { mcp_enabled: mcpEnabled } as ConfigData,
    metadata: { message: 'OK' },
  })
  return renderWithProviders(
    <SidebarProvider>
      <SidebarTrigger />
      <AppSidebar />
      <KeepFocusProbe />
    </SidebarProvider>,
    { route: path },
  )
}

describe('AppSidebar', () => {
  const desktopWidth = window.innerWidth

  afterEach(() => {
    window.innerWidth = desktopWidth
  })

  it.each([
    ['viewer', ['Runs', 'Projects']],
    ['editor', ['Runs', 'Projects', 'Webhooks']],
    ['admin', ['Runs', 'Projects', 'Webhooks', 'System Monitor', 'Users']],
  ] as const)('shows a %s exactly these destinations', (role, names) => {
    renderSidebar({ role, mcpEnabled: false })
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(names)
  })

  it('adds Pending Proposals for an admin when MCP is enabled', async () => {
    renderSidebar({ role: 'admin', mcpEnabled: true })
    expect(await screen.findByRole('link', { name: 'Pending Proposals' })).toBeVisible()
  })

  it('leaves out Pending Proposals when the config response has no data', async () => {
    useAuthStore.setState({ roles: ['admin'] })
    vi.mocked(getConfig).mockResolvedValue({
      metadata: { message: 'OK' },
    } as ApiResponse<ConfigData>)
    renderWithProviders(
      <SidebarProvider>
        <AppSidebar />
      </SidebarProvider>,
    )
    await waitFor(() => expect(getConfig).toHaveBeenCalled())
    // Let the query result reach the sidebar.
    await act(() => new Promise((resolve) => setTimeout(resolve)))

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual([
      'Runs',
      'Projects',
      'Webhooks',
      'System Monitor',
      'Users',
    ])
  })

  it('labels only the groups that have items', () => {
    renderSidebar({ role: 'viewer', mcpEnabled: false })
    expect(screen.getByText('Work')).toBeVisible()
    expect(screen.queryByText('Integrations')).toBeNull()
    expect(screen.queryByText('Administration')).toBeNull()
  })

  it.each([
    ['/', 'Runs'],
    ['/runs/7/abc1234', 'Runs'],
    ['/projects', 'Projects'],
    ['/projects/12/analytics', 'Projects'],
    ['/admin', 'System Monitor'],
    ['/admin/proposals', 'Pending Proposals'],
  ])('marks one destination current at %s', async (path, name) => {
    renderSidebar({ role: 'admin', mcpEnabled: true, path })
    await screen.findByRole('link', { name: 'Pending Proposals' })
    const current = screen.getAllByRole('link', { current: 'page' })
    expect(current.map((link) => link.textContent)).toEqual([name])
  })

  it('marks nothing current on Profile', () => {
    renderSidebar({ role: 'admin', mcpEnabled: false, path: '/settings/profile' })
    expect(screen.queryAllByRole('link', { current: 'page' })).toEqual([])
  })

  it('closes the mobile drawer when a destination is chosen', async () => {
    window.innerWidth = 500
    const user = userEvent.setup()
    renderSidebar({ role: 'viewer', mcpEnabled: false })

    await user.click(screen.getByRole('button', { name: /toggle sidebar/i }))
    await user.click(await screen.findByRole('link', { name: 'Projects' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  // The drawer gives focus back to its trigger; on desktop the page heading takes it.
  it.each([
    { mobile: true, keepFocus: 'true' },
    { mobile: false, keepFocus: 'false' },
  ])('sets keepFocus to $keepFocus for a destination chosen on mobile=$mobile', async (c) => {
    if (c.mobile) window.innerWidth = 500
    const user = userEvent.setup()
    renderSidebar({ role: 'viewer', mcpEnabled: false })

    if (c.mobile) await user.click(screen.getByRole('button', { name: /toggle sidebar/i }))
    await user.click(await screen.findByRole('link', { name: 'Projects' }))

    expect(screen.getByTestId('keep-focus')).toHaveTextContent(c.keepFocus)
  })
})

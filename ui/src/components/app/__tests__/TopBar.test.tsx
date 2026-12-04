import { describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/render'
import { SidebarProvider } from '@/components/ui/sidebar'
import { useAuthStore, type Role } from '@/store/auth'
import { TopBar } from '../TopBar'

vi.mock('@/features/search', () => ({
  useSearchCommand: () => ({ setOpen: vi.fn() }),
}))

// SidebarProvider's mobile check needs matchMedia, which jsdom lacks.
vi.stubGlobal('matchMedia', () => ({
  matches: false,
  addEventListener() {},
  removeEventListener() {},
}))

function renderTopBar({ role }: { role: Role }) {
  useAuthStore.setState({ roles: [role], username: 'martin' })
  return renderWithProviders(
    <SidebarProvider>
      <TopBar />
    </SidebarProvider>,
  )
}

describe('TopBar', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('names the product in the top bar', () => {
    renderTopBar({ role: 'viewer' })
    expect(screen.getByRole('link', { name: 'AllureDeck' })).toHaveAttribute('href', '/')
  })

  it.each([
    ['MacIntel', '⌘K'],
    ['Linux x86_64', 'Ctrl K'],
  ])('shows the search shortcut for %s, and the name holds it', (platform, hint) => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform)
    renderTopBar({ role: 'viewer' })
    // WCAG 2.5.3: the name contains the visible text, so speech input can say what it sees.
    expect(screen.getByRole('button', { name: `Search ${hint}` })).toHaveTextContent(hint)
  })

  it('keeps only personal destinations in the account menu', async () => {
    renderTopBar({ role: 'admin' })
    await userEvent.click(screen.getByRole('button', { name: 'User menu' }))
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
      'Profile',
      'API Keys',
      'Sign out',
    ])
  })
})

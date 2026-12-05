import { describe, it, expect, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes, useLocation, type InitialEntry } from 'react-router'
import { renderWithProviders } from '@/test/render'
import { useAuthStore } from '@/store/auth'
import { ProjectLayout } from '../ProjectLayout'

vi.mock('@/api/projects', () => ({
  getProjectIndex: vi.fn().mockResolvedValue({
    data: [
      { project_id: 1, slug: 'parent-project', display_name: 'Parent Project', children: [2] },
      {
        project_id: 2,
        slug: 'child-project',
        display_name: 'Child Project',
        parent_id: 1,
        children: [],
      },
      { project_id: 3, slug: 'solo-project', display_name: 'Solo Project', children: [] },
    ],
    metadata: { message: 'ok' },
  }),
}))

vi.mock('@/features/projects/ProjectSummaryChips', () => ({
  ProjectSummaryChips: ({ projectId }: { projectId: number }) => <p>{`chips for ${projectId}`}</p>,
}))

function PathnameProbe() {
  return <p data-testid="pathname">{useLocation().pathname}</p>
}

const currentPathname = () => screen.getByTestId('pathname').textContent

// The safe return location is checked against the roles, so the viewer role is set.
function renderLayout(location: InitialEntry) {
  useAuthStore.setState({ roles: ['viewer'] })
  return renderWithProviders(
    <>
      <Routes>
        <Route path="/projects/:id" element={<ProjectLayout />}>
          <Route index element={<div data-testid="outlet-content">Outlet content</div>} />
          <Route path="*" element={<div>Sub page</div>} />
        </Route>
      </Routes>
      <PathnameProbe />
    </>,
    { route: location },
  )
}

describe('ProjectLayout', () => {
  it('shows a skeleton until the project resolves, then its title, tabs and outlet', async () => {
    renderLayout('/projects/3')
    expect(screen.getAllByTestId('project-layout-skeleton').length).toBeGreaterThan(0)

    expect(await screen.findByRole('heading', { name: 'Solo Project' })).toBeInTheDocument()
    expect(screen.queryByText(/Part of:/)).not.toBeInTheDocument()
    const tabs = screen.getByRole('navigation', { name: 'Project sections' })
    expect(within(tabs).getByRole('link', { name: 'Trends' })).toHaveAttribute(
      'href',
      '/projects/3/analytics',
    )
    expect(screen.getByTestId('outlet-content')).toBeInTheDocument()
  })

  // The chips describe one project's newest build; a parent has none of its own.
  it('shows the summary chips by numeric id for a project without children, not for a parent', async () => {
    const solo = renderLayout('/projects/solo-project')
    expect(await screen.findByText('chips for 3')).toBeInTheDocument()
    solo.unmount()

    renderLayout('/projects/1')
    expect(await screen.findByRole('heading', { name: 'Parent Project' })).toBeInTheDocument()
    expect(screen.queryByText(/chips for/)).not.toBeInTheDocument()
  })

  it('renders "Part of: <parent>" subtitle for a child project, linking by numeric id', async () => {
    renderLayout('/projects/2')
    expect(await screen.findByText(/Part of:/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'parent-project' })).toHaveAttribute(
      'href',
      '/projects/1',
    )
  })

  it('marks Failures current on Known Issues and shows its local navigation', async () => {
    renderLayout('/projects/3/known-issues')
    const sections = await screen.findByRole('navigation', { name: 'Project sections' })
    expect(within(sections).getByRole('link', { name: 'Failures' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(sections).getAllByRole('link', { current: 'page' })).toHaveLength(1)
    const local = screen.getByRole('navigation', { name: 'Failures' })
    expect(within(local).getByRole('link', { name: 'Known Issues' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('keeps the opening section current on a report', async () => {
    renderLayout({ pathname: '/projects/3/reports/5', state: { returnTo: '/projects/3/defects' } })
    const sections = await screen.findByRole('navigation', { name: 'Project sections' })
    expect(within(sections).getByRole('link', { name: 'Failures' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('takes the section from an opening location given by slug', async () => {
    renderLayout({
      pathname: '/projects/3/reports/5',
      state: { returnTo: '/projects/solo-project/analytics' },
    })
    const sections = await screen.findByRole('navigation', { name: 'Project sections' })
    expect(within(sections).getByRole('link', { name: 'Trends' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('ignores an opening location in another project', async () => {
    renderLayout({ pathname: '/projects/3/reports/5', state: { returnTo: '/projects/2/defects' } })
    const sections = await screen.findByRole('navigation', { name: 'Project sections' })
    expect(within(sections).getByRole('link', { name: 'Overview' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('marks Overview current on a report opened without an origin', async () => {
    renderLayout('/projects/3/reports/5')
    const sections = await screen.findByRole('navigation', { name: 'Project sections' })
    expect(within(sections).getByRole('link', { name: 'Overview' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('shows a parent project only Pipeline Runs, current, with no local navigation', async () => {
    renderLayout('/projects/1')
    const sections = await screen.findByRole('navigation', { name: 'Project sections' })
    expect(within(sections).getAllByRole('link')).toHaveLength(1)
    expect(within(sections).getByRole('link', { name: 'Pipeline Runs' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getAllByRole('navigation')).toHaveLength(1)
  })

  it('changes section through the labelled selector', async () => {
    const user = userEvent.setup()
    renderLayout('/projects/3')
    await user.click(await screen.findByRole('combobox', { name: 'Project section' }))
    await user.click(screen.getByRole('option', { name: 'Trends' }))
    await waitFor(() => expect(currentPathname()).toBe('/projects/3/analytics'))
  })

  it('shows the selector label when the path matches no section', async () => {
    renderLayout('/projects/3/unknown-tab')
    expect(await screen.findByRole('combobox', { name: 'Project section' })).toHaveTextContent(
      'Project section',
    )
  })
})

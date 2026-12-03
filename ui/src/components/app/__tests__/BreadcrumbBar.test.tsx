import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { BreadcrumbBar } from '../BreadcrumbBar'
import type { ProjectEntry } from '@/types/api'

vi.mock('@/lib/resolveProject', () => ({
  useProjectFromParam: vi.fn(),
}))

import { useProjectFromParam } from '@/lib/resolveProject'

const parent: ProjectEntry = { project_id: 10, slug: 'parent-group', display_name: 'Parent Group' }
const child: ProjectEntry = {
  project_id: 20,
  slug: 'child-proj',
  display_name: 'Child Project',
  parent_id: 10,
}
const group: ProjectEntry = { project_id: 10, slug: 'acme', display_name: 'Acme Payments' }

function renderAt(path: string, resolved: Partial<ReturnType<typeof useProjectFromParam>>) {
  vi.mocked(useProjectFromParam).mockReturnValue({
    project: undefined,
    projects: [parent, child],
    isLoading: false,
    error: null,
    refetch: vi.fn(),
    ...resolved,
  })
  return render(
    <MemoryRouter initialEntries={[path]}>
      <BreadcrumbBar />
    </MemoryRouter>,
  )
}

// Trail derivation is covered by routeRegistry.test.ts; this pins the wiring.
describe('BreadcrumbBar', () => {
  it('links every crumb but the current page, from the route and resolved project', () => {
    renderAt('/projects/child-proj/reports/99', { project: child })

    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => [a.textContent, a.getAttribute('href')]),
    ).toEqual([
      ['Projects', '/projects'],
      ['Parent Group', '/projects/10'],
      ['Child Project', '/projects/20'],
    ])
    expect(nav).toHaveTextContent(/Child Project.*Report #99$/)
  })

  // jsdom has no layout, so pin the class: the current crumb is capped at 70% of the trail, and a
  // trail that shrink-wraps its crumbs made that 70% of its own content ("Pro..." on /projects).
  it('lets the trail fill the bar so the current crumb truncates only against the bar width', () => {
    renderAt('/projects/child-proj', { project: child })
    expect(
      within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByRole('list'),
    ).toHaveClass('flex-1')
  })

  it('shows skeleton placeholders while loading', () => {
    renderAt('/projects/30', { isLoading: true })
    expect(screen.getAllByTestId('breadcrumb-skeleton').length).toBeGreaterThan(0)
  })

  it('resolves the project from the decoded slug in the URL', () => {
    renderAt('/projects/caf%C3%A9', {})
    expect(useProjectFromParam).toHaveBeenCalledWith('café')
  })

  // Two children share the slug "web"; the trail must follow parent_id, not the slug.
  it.each([
    { id: 12, parent: 'webshop', parentId: 3 },
    { id: 22, parent: 'bank', parentId: 4 },
  ])(
    'names the parent of child $id and links both crumbs by numeric id',
    ({ id, parent, parentId }) => {
      const shop: ProjectEntry = { project_id: 3, slug: 'webshop', children: [12] }
      const bank: ProjectEntry = { project_id: 4, slug: 'bank', children: [22] }
      const webOfShop: ProjectEntry = { project_id: 12, slug: 'web', parent_id: 3 }
      const webOfBank: ProjectEntry = { project_id: 22, slug: 'web', parent_id: 4 }
      renderAt(`/projects/${id}`, {
        project: id === 12 ? webOfShop : webOfBank,
        projects: [shop, bank, webOfShop, webOfBank],
      })

      const nav = screen.getByRole('navigation', { name: 'Breadcrumb' })
      expect(
        within(nav)
          .getAllByRole('link')
          .map((a) => [a.textContent, a.getAttribute('href')]),
      ).toEqual([
        ['Projects', '/projects'],
        [parent, `/projects/${parentId}`],
        ['web', `/projects/${id}`],
      ])
    },
  )

  it('shows skeleton placeholders on the run page while the group loads', () => {
    renderAt('/runs/10/48213', { isLoading: true })
    expect(screen.getAllByTestId('breadcrumb-skeleton').length).toBeGreaterThan(0)
  })

  it('resolves the run page group from the route and links Runs and the group', () => {
    renderAt('/runs/10/48213', { project: group, projects: [group] })

    expect(useProjectFromParam).toHaveBeenCalledWith('10')
    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' })
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => [a.textContent, a.getAttribute('href')]),
    ).toEqual([
      ['Runs', '/'],
      ['Acme Payments', '/projects/10'],
    ])
    expect(nav).toHaveTextContent(/48213$/)
  })

  it.each(['/', '/projects', '/settings/profile', '/settings/api-keys'])(
    'renders no bar on %s, where the trail has one item',
    (path) => {
      renderAt(path, {})
      expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).toBeNull()
    },
  )

  it('shows the group as plain text and the page as current on a global page', () => {
    renderAt('/settings/users', {})
    expect(screen.queryByRole('link', { name: 'Administration' })).toBeNull()
    expect(screen.getByText('Administration')).toBeVisible()
    expect(screen.getByText('Users')).toHaveAttribute('aria-current', 'page')
  })
})

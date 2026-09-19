import type { ProjectEntry } from '@/types/api'
import {
  ROUTES,
  getActiveDestination,
  getBreadcrumbs,
  getProjectSection,
  getRouteTitle,
  getRouterPath,
  getVisibleRoutes,
  isRouteVisible,
  matchRoute,
  type RouteId,
} from './routeRegistry'

const parentProject: ProjectEntry = {
  project_id: 10,
  slug: 'platform',
  display_name: 'Platform',
  children: [20],
}

const childProject: ProjectEntry = {
  project_id: 20,
  slug: 'api-tests',
  display_name: 'API Tests',
  parent_id: 10,
}

describe('route registry', () => {
  it('matches every authenticated route pattern and dynamic parameter', () => {
    const cases: Array<[string, RouteId, Record<string, string>]> = [
      ['/', 'runs', {}],
      ['/projects', 'projects', {}],
      ['/projects/20', 'projectIndex', { id: '20' }],
      ['/projects/api-tests', 'projectIndex', { id: 'api-tests' }],
      ['/projects/20/analytics', 'projectAnalytics', { id: '20' }],
      ['/projects/20/known-issues', 'projectKnownIssues', { id: '20' }],
      ['/projects/20/defects', 'projectDefects', { id: '20' }],
      ['/projects/20/timeline', 'projectTimeline', { id: '20' }],
      ['/projects/20/attachments', 'projectAttachments', { id: '20' }],
      ['/projects/20/builds/71/defects', 'buildDefects', { id: '20', buildId: '71' }],
      ['/projects/20/compare', 'projectCompare', { id: '20' }],
      ['/projects/20/tests', 'projectTests', { id: '20' }],
      ['/projects/20/reports/abc', 'projectReport', { id: '20', reportId: 'abc' }],
      ['/projects/20/trace/results.zip', 'projectTrace', { id: '20', source: 'results.zip' }],
      ['/admin', 'systemMonitor', {}],
      ['/admin/proposals', 'pendingProposals', {}],
      ['/settings/api-keys', 'apiKeys', {}],
      ['/settings/webhooks', 'webhooks', {}],
      ['/settings/users', 'users', {}],
      ['/settings/profile', 'profile', {}],
      ['/dashboard', 'dashboardRedirect', {}],
    ]

    for (const [pathname, routeId, params] of cases) {
      expect(matchRoute(pathname)).toMatchObject({ route: { id: routeId }, params })
    }
  })

  it('matches Runs only at the exact root and falls back to not-found', () => {
    expect(matchRoute('/').route.id).toBe('runs')
    expect(matchRoute('/unexpected').route.id).toBe('notFound')
    expect(matchRoute('/runs').route.id).toBe('notFound')
  })

  it('contains the complete route metadata contract', () => {
    for (const route of Object.values(ROUTES)) {
      expect(route.id).toEqual(expect.any(String))
      expect(route.pattern).toEqual(expect.any(String))
      expect(route.title).toEqual(expect.any(String))
      expect(route.breadcrumbLabel).toEqual(expect.any(String))
      expect(route.access.minimumRole).toEqual(expect.any(String))
      expect(route.requiresProjectContext).toEqual(expect.any(Boolean))
      expect(route.mobileLabel).toEqual(expect.any(String))
      expect(route.contentFrame).toEqual(expect.any(String))
      expect(route).toHaveProperty('breadcrumbParent')
      expect(route).toHaveProperty('sidebarGroup')
      expect(route).toHaveProperty('sidebarLabel')
      expect(route).toHaveProperty('activeDestination')
      expect(route).toHaveProperty('projectSection')
    }
  })

  it('filters sidebar destinations for viewer, editor, admin, and MCP capability', () => {
    const visibleIds = (roles: Array<'admin' | 'editor' | 'viewer'>, mcpEnabled = false) =>
      getVisibleRoutes({ roles, capabilities: { mcpEnabled } })
        .filter((route) => route.sidebarLabel !== null)
        .map((route) => route.id)

    expect(visibleIds(['viewer'])).toEqual(['runs', 'projects'])
    expect(visibleIds(['editor'])).toEqual(['runs', 'projects', 'webhooks'])
    expect(visibleIds(['admin'])).toEqual([
      'runs',
      'projects',
      'webhooks',
      'systemMonitor',
      'users',
    ])
    expect(visibleIds(['admin'], true)).toEqual([
      'runs',
      'projects',
      'webhooks',
      'systemMonitor',
      'pendingProposals',
      'users',
    ])
    expect(
      isRouteVisible(ROUTES.pendingProposals, {
        roles: ['editor'],
        capabilities: { mcpEnabled: true },
      }),
    ).toBe(false)
  })

  it('keeps Projects active throughout project routes without overlapping global destinations', () => {
    const cases: Array<[string, string | null]> = [
      ['/', 'runs'],
      ['/projects', 'projects'],
      ['/projects/20', 'projects'],
      ['/projects/20/known-issues', 'projects'],
      ['/admin', 'systemMonitor'],
      ['/admin/proposals', 'pendingProposals'],
      ['/settings/webhooks', 'webhooks'],
      ['/settings/users', 'users'],
      ['/settings/profile', null],
      ['/settings/api-keys', null],
      ['/unknown', null],
    ]

    for (const [pathname, destination] of cases) {
      expect(getActiveDestination(pathname)).toBe(destination)
    }
  })

  it('builds global breadcrumb groups as non-link nodes', () => {
    expect(getBreadcrumbs('/settings/users')).toEqual([
      { label: 'Administration', current: false },
      { label: 'Users', routeId: 'users', current: true },
    ])
    expect(getBreadcrumbs('/settings/webhooks')).toEqual([
      { label: 'Integrations', current: false },
      { label: 'Webhooks', routeId: 'webhooks', current: true },
    ])
  })

  it('builds project breadcrumbs with resolved names and numeric links', () => {
    expect(
      getBreadcrumbs('/projects/api-tests/known-issues', {
        project: childProject,
        parentProject,
      }),
    ).toEqual([
      { label: 'Projects', href: '/projects', routeId: 'projects', current: false },
      { label: 'Platform', href: '/projects/10', routeId: 'projectIndex', current: false },
      { label: 'API Tests', href: '/projects/20', routeId: 'projectIndex', current: false },
      { label: 'Failures', current: false },
      { label: 'Known Issues', routeId: 'projectKnownIssues', current: true },
    ])
  })

  it('provides the Failures and Trends breadcrumb hierarchies', () => {
    expect(getBreadcrumbs('/projects/20/defects', { project: childProject }).slice(-2)).toEqual([
      { label: 'Failures', current: false },
      { label: 'Defects', routeId: 'projectDefects', current: true },
    ])
    expect(getBreadcrumbs('/projects/20/timeline', { project: childProject }).slice(-2)).toEqual([
      { label: 'Trends', current: false },
      { label: 'Timeline', routeId: 'projectTimeline', current: true },
    ])
  })

  it('selects context-sensitive project index titles', () => {
    expect(getRouteTitle('/')).toBe('Pipeline runs')
    expect(getRouteTitle('/projects/20', { project: childProject })).toBe('Overview')
    expect(getRouteTitle('/projects/10', { project: parentProject })).toBe('Pipeline Runs')
    expect(getRouteTitle('/missing')).toBe('Page not found')
  })

  it('selects project sections with parent context', () => {
    expect(getProjectSection('/projects/20', { project: childProject })).toBe('overview')
    expect(getProjectSection('/projects/10', { project: parentProject })).toBe('pipelineRuns')
    expect(getProjectSection('/projects/20/defects', { project: childProject })).toBe('failures')
    expect(getProjectSection('/projects/20/timeline', { project: childProject })).toBe('trends')
    expect(getProjectSection('/projects/20/attachments', { project: childProject })).toBe(
      'artifacts',
    )
    expect(getProjectSection('/settings/profile')).toBeNull()
  })

  it('marks report and trace routes as full-width content', () => {
    expect(ROUTES.projectReport.contentFrame).toBe('full-width')
    expect(ROUTES.projectTrace.contentFrame).toBe('full-width')
    expect(ROUTES.projectIndex.contentFrame).toBe('inset')
  })

  it('provides the exact relative paths consumed by the router', () => {
    expect(getRouterPath('projects')).toBe('projects')
    expect(getRouterPath('projectIndex')).toBe('projects/:id')
    expect(getRouterPath('projectAnalytics', 'projectIndex')).toBe('analytics')
    expect(getRouterPath('buildDefects', 'projectIndex')).toBe('builds/:buildId/defects')
    expect(getRouterPath('pendingProposals')).toBe('admin/proposals')
    expect(getRouterPath('dashboardRedirect')).toBe('dashboard')
    expect(getRouterPath('notFound')).toBe('*')
  })
})

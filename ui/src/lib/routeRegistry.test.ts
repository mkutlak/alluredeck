import type { ProjectEntry } from '@/types/api'
import {
  ROUTES,
  getAccountRoutes,
  getActiveDestination,
  getBreadcrumbs,
  getProjectSection,
  getRouteTitle,
  getRouterPath,
  getSectionRoutes,
  getSidebarGroups,
  getVisibleRoutes,
  isParentProject,
  isRouteVisible,
  matchRoute,
  projectRoutePath,
  runLabel,
  type ProjectRouteContext,
  type ProjectSection,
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

const standalone: ProjectEntry = { project_id: 30, slug: 'standalone', display_name: 'Standalone' }

// Crumbs as "label -> href" (with href) or "label" (without).
const trail = (pathname: string, context: ProjectRouteContext = {}) =>
  getBreadcrumbs(pathname, context).map((c) => (c.href ? `${c.label} -> ${c.href}` : c.label))

describe('route registry', () => {
  it('matches every authenticated route pattern and dynamic parameter', () => {
    const cases: Array<[string, RouteId, Record<string, string>]> = [
      ['/', 'runs', {}],
      ['/runs/7/abc1234def5678', 'run', { groupId: '7', runKey: 'abc1234def5678' }],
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
    expect(matchRoute('/runs/7').route.id).toBe('notFound')
  })

  it('contains the complete route metadata contract', () => {
    for (const route of Object.values(ROUTES)) {
      expect(route.id).toEqual(expect.any(String))
      expect(route.pattern).toEqual(expect.any(String))
      expect(route.title).toEqual(expect.any(String))
      expect(route.breadcrumbLabel).toEqual(expect.any(String))
      expect(route.access.minimumRole).toEqual(expect.any(String))
      expect(route.requiresProjectContext).toEqual(expect.any(Boolean))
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

  it('groups sidebar destinations in fixed order and leaves out empty groups', () => {
    const grouped = (roles: Array<'admin' | 'editor' | 'viewer'>, mcpEnabled = false) =>
      getSidebarGroups({ roles, capabilities: { mcpEnabled } }).map((group) => [
        group.id,
        group.label,
        group.items.map((item) => item.id),
      ])

    expect(grouped(['viewer'])).toEqual([['work', 'Work', ['runs', 'projects']]])
    expect(grouped(['editor'])).toEqual([
      ['work', 'Work', ['runs', 'projects']],
      ['integrations', 'Integrations', ['webhooks']],
    ])
    expect(grouped(['admin'], true)).toEqual([
      ['work', 'Work', ['runs', 'projects']],
      ['integrations', 'Integrations', ['webhooks']],
      ['administration', 'Administration', ['systemMonitor', 'pendingProposals', 'users']],
    ])
  })

  it('keeps Projects active throughout project routes without overlapping global destinations', () => {
    const cases: Array<[string, string | null]> = [
      ['/', 'runs'],
      ['/runs/7/abc1234def5678', 'runs'],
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
      {
        label: 'Platform',
        href: '/projects/10',
        routeId: 'projectIndex',
        icon: 'folder',
        current: false,
      },
      {
        label: 'API Tests',
        href: '/projects/20',
        routeId: 'projectIndex',
        icon: 'file',
        current: false,
      },
      { label: 'Failures', href: '/projects/20/defects', current: false },
      { label: 'Known Issues', routeId: 'projectKnownIssues', current: true },
    ])
  })

  it('provides the Failures and Trends breadcrumb hierarchies', () => {
    expect(getBreadcrumbs('/projects/20/defects', { project: childProject }).slice(-2)).toEqual([
      { label: 'Failures', href: '/projects/20/defects', current: false },
      { label: 'Defects', routeId: 'projectDefects', current: true },
    ])
    expect(getBreadcrumbs('/projects/20/timeline', { project: childProject }).slice(-2)).toEqual([
      { label: 'Trends', href: '/projects/20/analytics', current: false },
      { label: 'Timeline', routeId: 'projectTimeline', current: true },
    ])
  })

  it.each<[string, string, ProjectRouteContext, string[]]>([
    ['one item on the runs feed', '/', {}, ['Runs']],
    ['one item on the projects list', '/projects', {}, ['Projects']],
    ['one item on an unknown path', '/nope', {}, ['Page not found']],
    ['one item on Profile', '/settings/profile', {}, ['Profile']],
    ['one item on API Keys', '/settings/api-keys', {}, ['API Keys']],
    ['the Administration group on /admin', '/admin', {}, ['Administration', 'System Monitor']],
    [
      'the Administration group on /admin/proposals',
      '/admin/proposals',
      {},
      ['Administration', 'Pending Proposals'],
    ],
    [
      'the Integrations group on /settings/webhooks',
      '/settings/webhooks',
      {},
      ['Integrations', 'Webhooks'],
    ],
    [
      'the project linked, then the Overview page',
      '/projects/30',
      { project: standalone },
      ['Projects -> /projects', 'Standalone -> /projects/30', 'Overview'],
    ],
    [
      'the parent linked by numeric id',
      '/projects/20',
      { project: childProject, parentProject },
      [
        'Projects -> /projects',
        'Platform -> /projects/10',
        'API Tests -> /projects/20',
        'Overview',
      ],
    ],
    [
      'Trends linked to analytics before the Analytics tab',
      '/projects/30/analytics',
      { project: standalone },
      [
        'Projects -> /projects',
        'Standalone -> /projects/30',
        'Trends -> /projects/30/analytics',
        'Analytics',
      ],
    ],
    // Routes match case-insensitively, so /Projects/30/analytics is the same page.
    [
      'the same trail when the path differs in case',
      '/Projects/30/analytics',
      { project: standalone },
      [
        'Projects -> /projects',
        'Standalone -> /projects/30',
        'Trends -> /projects/30/analytics',
        'Analytics',
      ],
    ],
    [
      'the report number as the current page under reports/',
      '/projects/30/reports/42',
      { project: standalone },
      ['Projects -> /projects', 'Standalone -> /projects/30', 'Report #42'],
    ],
    [
      'Artifacts linked to attachments, then the source under trace/ (numeric id for a slug param)',
      '/projects/standalone/trace/my-trace.zip',
      { project: standalone },
      [
        'Projects -> /projects',
        'Standalone -> /projects/30',
        'Artifacts -> /projects/30/attachments',
        'my-trace.zip',
      ],
    ],
    [
      '"Build Comparison" on compare',
      '/projects/30/compare',
      { project: standalone },
      ['Projects -> /projects', 'Standalone -> /projects/30', 'Build Comparison'],
    ],
    // A slug route param must still link by the numeric project_id.
    [
      'numeric project_id links for a slug param',
      '/projects/api-tests/reports/99',
      { project: childProject, parentProject },
      [
        'Projects -> /projects',
        'Platform -> /projects/10',
        'API Tests -> /projects/20',
        'Report #99',
      ],
    ],
  ])('builds %s', (_, pathname, context, expected) => {
    expect(trail(pathname, context)).toEqual(expected)
  })

  it('decodes a percent-encoded trace source and run key for display', () => {
    expect(trail('/projects/30/trace/my%20trace.zip', { project: standalone })).toContain(
      'my trace.zip',
    )
    expect(trail('/runs/7/gh%2Frun%207')).toContain('gh/run 7')
  })

  it('decodes route params like useParams and keeps a malformed escape as written', () => {
    expect(matchRoute('/projects/caf%C3%A9').params.id).toBe('café')
    expect(matchRoute('/projects/bad%E0%A4%A').params.id).toBe('bad%E0%A4%A')
  })

  it('matches a percent-encoded path the way the router does', () => {
    expect(matchRoute('/%61dmin').route.id).toBe('systemMonitor')
    expect(matchRoute('/admin/%70roposals').route.id).toBe('pendingProposals')
    expect(matchRoute('/settings/%77ebhooks').route.id).toBe('webhooks')
  })

  it('does not throw on a malformed escape in the path', () => {
    expect(() => matchRoute('/%E0%A4%A')).not.toThrow()
    expect(matchRoute('/%E0%A4%A').route.id).toBe('notFound')
  })

  it('decodes a param once', () => {
    expect(matchRoute('/projects/a%20b').params.id).toBe('a b')
    expect(matchRoute('/projects/a%2520b').params.id).toBe('a%20b')
  })

  it('names an unresolved project by its decoded slug and links by the encoded one', () => {
    expect(trail('/projects/caf%C3%A9/defects')).toEqual([
      'Projects -> /projects',
      'café',
      'Failures -> /projects/caf%C3%A9/defects',
      'Defects',
    ])
  })

  it('marks parents as folders, leaf projects as files, and links the virtual section', () => {
    const parent = { project_id: 3, slug: 'webshop', children: [12] } as ProjectEntry
    const child = { project_id: 12, slug: 'webshop-web', parent_id: 3 } as ProjectEntry
    const crumbs = getBreadcrumbs('/projects/12/known-issues', {
      project: child,
      parentProject: parent,
    })
    expect(crumbs.map((c) => [c.label, c.href, c.icon])).toEqual([
      ['Projects', '/projects', undefined],
      ['webshop', '/projects/3', 'folder'],
      ['webshop-web', '/projects/12', 'file'],
      ['Failures', '/projects/12/defects', undefined],
      ['Known Issues', undefined, undefined],
    ])
  })

  it('links Trends to analytics and Artifacts to attachments', () => {
    const leaf = { project_id: 12, slug: 'web' } as ProjectEntry
    expect(getBreadcrumbs('/projects/12/timeline', { project: leaf })[2]).toMatchObject({
      label: 'Trends',
      href: '/projects/12/analytics',
    })
    expect(getBreadcrumbs('/projects/12/trace/x', { project: leaf })[2]).toMatchObject({
      label: 'Artifacts',
      href: '/projects/12/attachments',
    })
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

  it.each([
    ['/projects/12/builds/5/defects', 'failures'],
    ['/projects/12/trace/x', 'artifacts'],
    ['/projects/12/compare', 'overview'],
    ['/projects/12/tests', 'overview'],
  ])('maps %s to the %s section', (path, section) => {
    expect(getProjectSection(path)).toBe(section)
  })

  it('marks report and trace routes as full-width content', () => {
    expect(ROUTES.projectReport.contentFrame).toBe('full-width')
    expect(ROUTES.projectTrace.contentFrame).toBe('full-width')
    expect(ROUTES.projectIndex.contentFrame).toBe('inset')
  })

  it('provides the exact relative paths consumed by the router', () => {
    expect(getRouterPath('projects')).toBe('projects')
    expect(getRouterPath('run')).toBe('runs/:groupId/:runKey')
    expect(getRouterPath('projectIndex')).toBe('projects/:id')
    expect(getRouterPath('projectAnalytics', 'projectIndex')).toBe('analytics')
    expect(getRouterPath('buildDefects', 'projectIndex')).toBe('builds/:buildId/defects')
    expect(getRouterPath('pendingProposals')).toBe('admin/proposals')
    expect(getRouterPath('dashboardRedirect')).toBe('dashboard')
    expect(getRouterPath('notFound')).toBe('*')
  })

  it('titles the run page and gives it no sidebar entry', () => {
    expect(ROUTES.run.sidebarLabel).toBeNull()
    expect(getRouteTitle('/runs/7/abc1234def5678')).toBe('Run')
  })

  it('labels the compare and tests routes as their tabs are labelled', () => {
    expect(ROUTES.projectCompare).toMatchObject({
      title: 'Build Comparison',
      breadcrumbLabel: 'Build Comparison',
    })
    expect(ROUTES.projectTests).toMatchObject({ title: 'Tests', breadcrumbLabel: 'Tests' })
  })

  it('matches the run page and keeps Runs active', () => {
    const match = matchRoute('/runs/7/abc1234def5678')
    expect(match.route.id).toBe('run')
    expect(match.params).toEqual({ groupId: '7', runKey: 'abc1234def5678' })
    expect(getActiveDestination('/runs/7/abc1234def5678')).toBe('runs')
    expect(getRouterPath('run')).toBe('runs/:groupId/:runKey')
  })

  it('builds the run trail from the group project', () => {
    const group: ProjectEntry = { project_id: 7, slug: 'webshop', children: [8] }
    expect(getBreadcrumbs('/runs/7/abc1234def5678', { project: group })).toMatchObject([
      { label: 'Runs', href: '/', current: false },
      { label: 'webshop', href: '/projects/7', current: false },
      { label: 'abc1234', current: true },
    ])
  })

  it.each([
    { name: 'a pipeline ID as is', key: '1234567890', crumb: '1234567890' },
    // The key is the commit SHA when there is no pipeline ID; the page shows it short.
    { name: 'a commit SHA short', key: 'a1b2c3d4e5f60718293a', crumb: 'a1b2c3d' },
  ])('reads Runs / group / run, naming $name', ({ key, crumb }) => {
    expect(trail(`/runs/10/${encodeURIComponent(key)}`, { project: parentProject })).toEqual([
      'Runs -> /',
      'Platform -> /projects/10',
      crumb,
    ])
  })

  it('falls back to the group id when the group does not resolve', () => {
    expect(getBreadcrumbs('/runs/7/4711')).toMatchObject([
      { label: 'Runs' },
      { label: '7', href: '/projects/7' },
      { label: '4711', current: true },
    ])
  })

  it('shortens a commit SHA run key and keeps every other key whole', () => {
    expect(runLabel('abc1234def5678')).toBe('abc1234')
    expect(runLabel('0123456789abcdef0123456789abcdef01234567')).toBe('0123456')
    expect(runLabel('123456789012')).toBe('123456789012')
    expect(runLabel('4711')).toBe('4711')
    expect(runLabel('6f1c-4d2a-9b7e')).toBe('6f1c-4d2a-9b7e')
    expect(runLabel('gh/run 7')).toBe('gh/run 7')
  })

  it('lists the pages of a section in navigation order, without contextual pages', () => {
    const ids = (section: ProjectSection) => getSectionRoutes(section).map((r) => r.id)
    expect(ids('overview')).toEqual(['projectIndex'])
    expect(ids('failures')).toEqual(['projectDefects', 'projectKnownIssues'])
    expect(ids('trends')).toEqual(['projectAnalytics', 'projectTimeline'])
    expect(ids('artifacts')).toEqual(['projectAttachments'])
    expect(ids('pipelineRuns')).toEqual(['projectIndex'])
  })

  it('builds a project path from a route', () => {
    expect(projectRoutePath(ROUTES.projectIndex, 12)).toBe('/projects/12')
    expect(projectRoutePath(ROUTES.projectKnownIssues, 12)).toBe('/projects/12/known-issues')
    expect(projectRoutePath(ROUTES.projectDefects, 'web%2Fshop')).toBe(
      '/projects/web%2Fshop/defects',
    )
  })

  it('offers Profile, then API Keys, as the account destinations of every role', () => {
    for (const role of ['viewer', 'editor', 'admin'] as const) {
      expect(getAccountRoutes({ roles: [role] }).map((r) => r.accountLabel)).toEqual([
        'Profile',
        'API Keys',
      ])
    }
  })

  it('tells a parent project from a leaf', () => {
    expect(isParentProject({ children: [12] })).toBe(true)
    expect(isParentProject({ children: [] })).toBe(false)
    expect(isParentProject({})).toBe(false)
    expect(isParentProject(undefined)).toBe(false)
  })
})

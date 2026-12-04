import { matchPath } from 'react-router'
import type { Role } from '@/store/auth'
import type { ProjectEntry } from '@/types/api'

export const ROUTE_IDS = [
  'runs',
  'run',
  'projects',
  'projectIndex',
  'projectDefects',
  'projectKnownIssues',
  'projectAnalytics',
  'projectTimeline',
  'projectAttachments',
  'buildDefects',
  'projectCompare',
  'projectTests',
  'projectReport',
  'projectTrace',
  'webhooks',
  'systemMonitor',
  'pendingProposals',
  'users',
  'profile',
  'apiKeys',
  'dashboardRedirect',
  'notFound',
] as const

export type RouteId = (typeof ROUTE_IDS)[number]
export type SidebarGroup = 'work' | 'integrations' | 'administration'
export type SidebarDestination =
  'runs' | 'projects' | 'webhooks' | 'systemMonitor' | 'pendingProposals' | 'users'
export type RouteCapability = 'mcp'
export type ProjectSection = 'overview' | 'failures' | 'trends' | 'artifacts' | 'pipelineRuns'
export type ContentFrame = 'inset' | 'full-width'
export type BreadcrumbParent = RouteId | 'Administration' | 'Integrations' | null

export interface RouteAccess {
  minimumRole: Role
  capability?: RouteCapability
}

export interface RouteDefinition {
  id: RouteId
  pattern: string
  title: string
  breadcrumbLabel: string
  breadcrumbParent: BreadcrumbParent
  sidebarGroup: SidebarGroup | null
  sidebarLabel: string | null
  activeDestination: SidebarDestination | null
  access: RouteAccess
  requiresProjectContext: boolean
  /** A page opened from another page; it offers a way back and is not a destination of its section. */
  contextual: boolean
  accountLabel: string | null
  projectSection: ProjectSection | null
  contentFrame: ContentFrame
}

export interface RouteMatch {
  route: RouteDefinition
  params: Readonly<Record<string, string | undefined>>
}

export interface RouteVisibilityContext {
  roles: readonly Role[]
  capabilities?: {
    mcpEnabled?: boolean
  }
}

export interface ProjectRouteContext {
  project?: ProjectEntry
  parentProject?: ProjectEntry
}

export interface BreadcrumbDescriptor {
  label: string
  href?: string
  routeId?: RouteId
  icon?: 'folder' | 'file'
  current: boolean
}

const viewerAccess = { minimumRole: 'viewer' } as const
const editorAccess = { minimumRole: 'editor' } as const
const adminAccess = { minimumRole: 'admin' } as const
const mcpAdminAccess = { minimumRole: 'admin', capability: 'mcp' } as const

export const ROUTES = {
  runs: route({
    id: 'runs',
    pattern: '/',
    title: 'Pipeline runs',
    breadcrumbLabel: 'Runs',
    sidebarGroup: 'work',
    sidebarLabel: 'Runs',
    activeDestination: 'runs',
  }),
  run: route({
    id: 'run',
    pattern: '/runs/:groupId/:runKey',
    title: 'Run',
    breadcrumbLabel: 'Run',
    breadcrumbParent: 'runs',
    activeDestination: 'runs',
  }),
  projects: route({
    id: 'projects',
    pattern: '/projects',
    title: 'Projects',
    breadcrumbLabel: 'Projects',
    sidebarGroup: 'work',
    sidebarLabel: 'Projects',
    activeDestination: 'projects',
  }),
  projectIndex: projectRoute({
    id: 'projectIndex',
    pattern: '/projects/:id',
    title: 'Overview',
    breadcrumbLabel: 'Overview',
    breadcrumbParent: 'projects',
    projectSection: 'overview',
  }),
  projectAnalytics: projectRoute({
    id: 'projectAnalytics',
    pattern: '/projects/:id/analytics',
    title: 'Analytics',
    breadcrumbLabel: 'Analytics',
    breadcrumbParent: 'projectIndex',
    projectSection: 'trends',
  }),
  projectKnownIssues: projectRoute({
    id: 'projectKnownIssues',
    pattern: '/projects/:id/known-issues',
    title: 'Known Issues',
    breadcrumbLabel: 'Known Issues',
    breadcrumbParent: 'projectIndex',
    projectSection: 'failures',
  }),
  projectDefects: projectRoute({
    id: 'projectDefects',
    pattern: '/projects/:id/defects',
    title: 'Defects',
    breadcrumbLabel: 'Defects',
    breadcrumbParent: 'projectIndex',
    projectSection: 'failures',
  }),
  projectTimeline: projectRoute({
    id: 'projectTimeline',
    pattern: '/projects/:id/timeline',
    title: 'Timeline',
    breadcrumbLabel: 'Timeline',
    breadcrumbParent: 'projectIndex',
    projectSection: 'trends',
  }),
  projectAttachments: projectRoute({
    id: 'projectAttachments',
    pattern: '/projects/:id/attachments',
    title: 'Attachments',
    breadcrumbLabel: 'Attachments',
    breadcrumbParent: 'projectIndex',
    projectSection: 'artifacts',
  }),
  buildDefects: projectRoute({
    id: 'buildDefects',
    pattern: '/projects/:id/builds/:buildId/defects',
    title: 'Build Defects',
    breadcrumbLabel: 'Build Defects',
    breadcrumbParent: 'projectDefects',
    projectSection: 'failures',
    contextual: true,
  }),
  projectCompare: projectRoute({
    id: 'projectCompare',
    pattern: '/projects/:id/compare',
    title: 'Build Comparison',
    breadcrumbLabel: 'Build Comparison',
    breadcrumbParent: 'projectIndex',
    projectSection: 'overview',
    contextual: true,
  }),
  projectTests: projectRoute({
    id: 'projectTests',
    pattern: '/projects/:id/tests',
    title: 'Tests',
    breadcrumbLabel: 'Tests',
    breadcrumbParent: 'projectIndex',
    projectSection: 'overview',
    contextual: true,
  }),
  projectReport: projectRoute({
    id: 'projectReport',
    pattern: '/projects/:id/reports/:reportId',
    title: 'Report',
    breadcrumbLabel: 'Report',
    breadcrumbParent: 'projectIndex',
    contentFrame: 'full-width',
    contextual: true,
  }),
  projectTrace: projectRoute({
    id: 'projectTrace',
    pattern: '/projects/:id/trace/:source',
    title: 'Trace',
    breadcrumbLabel: 'Trace',
    breadcrumbParent: 'projectIndex',
    projectSection: 'artifacts',
    contentFrame: 'full-width',
    contextual: true,
  }),
  webhooks: route({
    id: 'webhooks',
    pattern: '/settings/webhooks',
    title: 'Webhooks',
    breadcrumbLabel: 'Webhooks',
    breadcrumbParent: 'Integrations',
    sidebarGroup: 'integrations',
    sidebarLabel: 'Webhooks',
    activeDestination: 'webhooks',
    access: editorAccess,
  }),
  systemMonitor: route({
    id: 'systemMonitor',
    pattern: '/admin',
    title: 'System Monitor',
    breadcrumbLabel: 'System Monitor',
    breadcrumbParent: 'Administration',
    sidebarGroup: 'administration',
    sidebarLabel: 'System Monitor',
    activeDestination: 'systemMonitor',
    access: adminAccess,
  }),
  pendingProposals: route({
    id: 'pendingProposals',
    pattern: '/admin/proposals',
    title: 'Pending Proposals',
    breadcrumbLabel: 'Pending Proposals',
    breadcrumbParent: 'Administration',
    sidebarGroup: 'administration',
    sidebarLabel: 'Pending Proposals',
    activeDestination: 'pendingProposals',
    access: mcpAdminAccess,
  }),
  users: route({
    id: 'users',
    pattern: '/settings/users',
    title: 'Users',
    breadcrumbLabel: 'Users',
    breadcrumbParent: 'Administration',
    sidebarGroup: 'administration',
    sidebarLabel: 'Users',
    activeDestination: 'users',
    access: adminAccess,
  }),
  apiKeys: route({
    id: 'apiKeys',
    pattern: '/settings/api-keys',
    title: 'API Keys',
    breadcrumbLabel: 'API Keys',
    accountLabel: 'API Keys',
  }),
  profile: route({
    id: 'profile',
    pattern: '/settings/profile',
    title: 'Profile',
    breadcrumbLabel: 'Profile',
    accountLabel: 'Profile',
  }),
  dashboardRedirect: route({
    id: 'dashboardRedirect',
    pattern: '/dashboard',
    title: 'Projects',
    breadcrumbLabel: 'Projects',
    activeDestination: 'projects',
  }),
  notFound: route({
    id: 'notFound',
    pattern: '*',
    title: 'Page not found',
    breadcrumbLabel: 'Page not found',
  }),
} satisfies Record<RouteId, RouteDefinition>

const matchableRoutes = ROUTE_IDS.filter((id) => id !== 'notFound').map((id) => ROUTES[id])

// The router decodes the path before it matches (react-router's internal decodePath, which is
// not exported): the role gate must see the same route the router renders for /%61dmin.
function decodePath(pathname: string): string {
  try {
    return pathname
      .split('/')
      .map((segment) => decodeURIComponent(segment).replace(/\//g, '%2F'))
      .join('/')
  } catch {
    return pathname
  }
}

export function matchRoute(pathname: string): RouteMatch {
  const decoded = decodePath(pathname)
  for (const routeDefinition of matchableRoutes) {
    const match = matchPath({ path: routeDefinition.pattern, end: true }, decoded)
    if (match) return { route: routeDefinition, params: match.params }
  }

  return { route: ROUTES.notFound, params: {} }
}

export function isRouteVisible(
  routeDefinition: RouteDefinition,
  context: RouteVisibilityContext,
): boolean {
  if (!hasMinimumRole(context.roles, routeDefinition.access.minimumRole)) return false
  if (routeDefinition.access.capability === 'mcp' && !context.capabilities?.mcpEnabled) return false
  return true
}

export function getVisibleRoutes(context: RouteVisibilityContext): RouteDefinition[] {
  return ROUTE_IDS.map((id) => ROUTES[id]).filter((routeDefinition) =>
    isRouteVisible(routeDefinition, context),
  )
}

export const PROJECT_SECTION_LABELS: Record<ProjectSection, string> = {
  overview: 'Overview',
  failures: 'Failures',
  trends: 'Trends',
  artifacts: 'Artifacts',
  pipelineRuns: 'Pipeline Runs',
}

/** The pages of a section in navigation order; the section opens on the first. Contextual pages are left out. */
export function getSectionRoutes(section: ProjectSection): RouteDefinition[] {
  if (section === 'pipelineRuns') return [ROUTES.projectIndex]
  return ROUTE_IDS.map((id) => ROUTES[id]).filter(
    (routeDefinition) => routeDefinition.projectSection === section && !routeDefinition.contextual,
  )
}

/** `projectId` is a numeric id, or an already encoded slug for a project that did not resolve. */
export function projectRoutePath(
  routeDefinition: RouteDefinition,
  projectId: number | string,
): string {
  return routeDefinition.pattern.replace(':id', String(projectId))
}

export function getAccountRoutes(context: RouteVisibilityContext): RouteDefinition[] {
  return getVisibleRoutes(context).filter(
    (routeDefinition) => routeDefinition.accountLabel !== null,
  )
}

const SIDEBAR_GROUPS = [
  { id: 'work', label: 'Work' },
  { id: 'integrations', label: 'Integrations' },
  { id: 'administration', label: 'Administration' },
] as const satisfies readonly { id: SidebarGroup; label: string }[]

export function getSidebarGroups(
  context: RouteVisibilityContext,
): { id: SidebarGroup; label: string; items: RouteDefinition[] }[] {
  const visible = getVisibleRoutes(context)
  return SIDEBAR_GROUPS.map(({ id, label }) => ({
    id,
    label,
    items: visible.filter((routeDefinition) => routeDefinition.sidebarGroup === id),
  })).filter((group) => group.items.length > 0)
}

export function getActiveDestination(pathname: string): SidebarDestination | null {
  return matchRoute(pathname).route.activeDestination
}

export function getRouteTitle(pathname: string, context: ProjectRouteContext = {}): string {
  const matched = matchRoute(pathname)
  if (matched.route.id === 'projectIndex' && isParentProject(context.project)) {
    return PROJECT_SECTION_LABELS.pipelineRuns
  }
  return matched.route.title
}

export function getProjectSection(
  pathname: string,
  context: ProjectRouteContext = {},
): ProjectSection | null {
  const matched = matchRoute(pathname)
  if (matched.route.id === 'projectIndex' && isParentProject(context.project)) {
    return 'pipelineRuns'
  }
  return matched.route.projectSection
}

export function getBreadcrumbs(
  pathname: string,
  context: ProjectRouteContext = {},
): BreadcrumbDescriptor[] {
  const matched = matchRoute(pathname)
  const routeDefinition = matched.route

  if (routeDefinition.requiresProjectContext) {
    return projectBreadcrumbs(matched, context)
  }

  if (routeDefinition.id === 'run') return runBreadcrumbs(matched, context)

  const descriptors: BreadcrumbDescriptor[] = []
  if (
    routeDefinition.breadcrumbParent === 'Administration' ||
    routeDefinition.breadcrumbParent === 'Integrations'
  ) {
    descriptors.push({ label: routeDefinition.breadcrumbParent, current: false })
  }
  descriptors.push({
    label: routeDefinition.breadcrumbLabel,
    routeId: routeDefinition.id,
    current: true,
  })
  return descriptors
}

export function getRouterPath(routeId: RouteId, parentId?: RouteId): string {
  const pattern = ROUTES[routeId].pattern
  if (!parentId) return pattern === '/' ? '/' : pattern.replace(/^\//, '')

  const parentPattern = ROUTES[parentId].pattern
  const prefix = `${parentPattern}/`
  if (!pattern.startsWith(prefix)) {
    throw new Error(`Route ${routeId} is not nested below ${parentId}`)
  }
  return pattern.slice(prefix.length)
}

type RouteOverrides = Partial<
  Omit<RouteDefinition, 'id' | 'pattern' | 'title' | 'breadcrumbLabel'>
> &
  Pick<RouteDefinition, 'id' | 'pattern' | 'title' | 'breadcrumbLabel'>

function route(overrides: RouteOverrides): RouteDefinition {
  return {
    breadcrumbParent: null,
    sidebarGroup: null,
    sidebarLabel: null,
    activeDestination: null,
    access: viewerAccess,
    requiresProjectContext: false,
    contextual: false,
    accountLabel: null,
    projectSection: null,
    contentFrame: 'inset',
    ...overrides,
  }
}

function projectRoute(overrides: RouteOverrides): RouteDefinition {
  return route({
    activeDestination: 'projects',
    requiresProjectContext: true,
    ...overrides,
  })
}

export function hasMinimumRole(roles: readonly Role[], minimumRole: Role): boolean {
  const roleRank: Record<Role, number> = { viewer: 0, editor: 1, admin: 2 }
  return roles.some((role) => roleRank[role] >= roleRank[minimumRole])
}

// A run key is the pipeline ID, else the commit SHA; the page shows a SHA as its
// first 7 characters. Hex with a letter, 12+ long, is a SHA: pipeline IDs are numbers
// or carry dashes (UUIDs), and a 40-character SHA without a letter is about 1 in 10^8.
export function runLabel(runKey: string): string {
  return /^[0-9a-f]{12,}$/i.test(runKey) && /[a-f]/i.test(runKey) ? runKey.slice(0, 7) : runKey
}

export function isParentProject(project: Pick<ProjectEntry, 'children'> | undefined): boolean {
  return (project?.children?.length ?? 0) > 0
}

function projectBreadcrumbs(
  matched: RouteMatch,
  context: ProjectRouteContext,
): BreadcrumbDescriptor[] {
  const descriptors: BreadcrumbDescriptor[] = [
    { label: 'Projects', href: '/projects', routeId: 'projects', current: false },
  ]

  if (context.parentProject) {
    descriptors.push(projectDescriptor(context.parentProject, false))
  }

  const project = context.project
  const projectLabel = project ? projectName(project) : (matched.params.id ?? 'Project')
  const isIndex = matched.route.id === 'projectIndex'
  if (isIndex) {
    if (project) descriptors.push(projectDescriptor(project, false))
    else descriptors.push({ label: projectLabel, current: false })
    descriptors.push({
      label: getRouteTitle(projectRoutePath(matched.route, matched.params.id ?? ''), context),
      routeId: 'projectIndex',
      current: true,
    })
    return descriptors
  }

  if (project) descriptors.push(projectDescriptor(project, false))
  else descriptors.push({ label: projectLabel, current: false })

  const section = matched.route.projectSection
  if (
    section &&
    section !== 'overview' &&
    PROJECT_SECTION_LABELS[section] !== matched.route.breadcrumbLabel
  ) {
    const projectId = project?.project_id ?? encodeURIComponent(matched.params.id ?? '')
    descriptors.push({
      label: PROJECT_SECTION_LABELS[section],
      href: projectRoutePath(getSectionRoutes(section)[0] ?? ROUTES.projectIndex, projectId),
      current: false,
    })
  }
  descriptors.push({
    label: currentLabel(matched),
    routeId: matched.route.id,
    current: true,
  })
  return descriptors
}

// The report and trace pages name what they show; other routes use their fixed label.
function currentLabel({ route: routeDefinition, params }: RouteMatch): string {
  if (routeDefinition.id === 'projectReport' && params.reportId) return `Report #${params.reportId}`
  if (routeDefinition.id === 'projectTrace' && params.source) return params.source
  return routeDefinition.breadcrumbLabel
}

function runBreadcrumbs(matched: RouteMatch, context: ProjectRouteContext): BreadcrumbDescriptor[] {
  const groupId = matched.params.groupId ?? ''
  return [
    { label: ROUTES.runs.breadcrumbLabel, href: '/', routeId: 'runs', current: false },
    context.project
      ? projectDescriptor(context.project, false)
      : {
          label: groupId,
          href: `/projects/${encodeURIComponent(groupId)}`,
          routeId: 'projectIndex',
          current: false,
        },
    { label: runLabel(matched.params.runKey ?? ''), routeId: 'run', current: true },
  ]
}

function projectDescriptor(project: ProjectEntry, current: boolean): BreadcrumbDescriptor {
  return {
    label: projectName(project),
    href: `/projects/${project.project_id}`,
    routeId: 'projectIndex',
    icon: isParentProject(project) ? 'folder' : 'file',
    current,
  }
}

function projectName(project: ProjectEntry): string {
  return project.display_name || project.slug
}

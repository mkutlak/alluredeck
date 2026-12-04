import {
  PROJECT_SECTION_LABELS,
  ROUTES,
  getSectionRoutes,
  isParentProject,
  projectRoutePath,
  type ProjectSection,
  type RouteId,
} from '@/lib/routeRegistry'
import type { ProjectEntry } from '@/types/api'

export interface NavItem {
  to: string
  label: string
  end: boolean
  'data-testid': string
}

export interface SectionItem {
  section: ProjectSection
  to: string
  label: string
  'data-testid': string
}

const SECTION_TEST_IDS: Record<ProjectSection, string> = {
  overview: 'sidebar-nav-overview',
  failures: 'sidebar-nav-failures',
  trends: 'sidebar-nav-trends',
  artifacts: 'sidebar-nav-attachments',
  pipelineRuns: 'sidebar-nav-overview',
}

const ROUTE_TEST_IDS: Partial<Record<RouteId, string>> = {
  projectDefects: 'sidebar-nav-defects',
  projectKnownIssues: 'sidebar-nav-known-issues',
  projectAnalytics: 'sidebar-nav-analytics',
  projectTimeline: 'sidebar-nav-timeline',
}

const LEAF_SECTIONS: readonly ProjectSection[] = ['overview', 'failures', 'trends', 'artifacts']

/**
 * The sections of a project's pages. A parent is a pure roll-up (IA redesign spec,
 * 2026-07-02): its only view is Pipeline Runs. A leaf or child gets four sections.
 */
export function projectSectionItems(project: ProjectEntry | undefined): SectionItem[] {
  if (!project) return []

  const sections: readonly ProjectSection[] = isParentProject(project)
    ? ['pipelineRuns']
    : LEAF_SECTIONS
  return sections.map((section) => ({
    section,
    to: projectRoutePath(getSectionRoutes(section)[0] ?? ROUTES.projectIndex, project.project_id),
    label: PROJECT_SECTION_LABELS[section],
    'data-testid': SECTION_TEST_IDS[section],
  }))
}

/** The pages inside a section that has more than one: Failures and Trends. */
export function projectLocalItems(
  project: ProjectEntry | undefined,
  section: ProjectSection | null,
): NavItem[] {
  if (!project || isParentProject(project) || !section) return []

  const routes = getSectionRoutes(section)
  if (routes.length < 2) return []
  return routes.map((route) => ({
    to: projectRoutePath(route, project.project_id),
    label: route.title,
    end: false,
    'data-testid': ROUTE_TEST_IDS[route.id] ?? '',
  }))
}

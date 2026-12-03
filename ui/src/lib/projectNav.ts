import type { ProjectSection } from '@/lib/routeRegistry'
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

const isParent = (project: ProjectEntry) => (project.children?.length ?? 0) > 0

/**
 * The sections of a project's pages. A parent is a pure roll-up (IA redesign spec,
 * 2026-07-02): its only view is Pipeline Runs. A leaf or child gets four sections.
 */
export function projectSectionItems(project: ProjectEntry | undefined): SectionItem[] {
  if (!project) return []

  const base = `/projects/${project.project_id}`
  if (isParent(project)) {
    return [
      {
        section: 'pipelineRuns',
        to: base,
        label: 'Pipeline Runs',
        'data-testid': 'sidebar-nav-overview',
      },
    ]
  }

  return [
    { section: 'overview', to: base, label: 'Overview', 'data-testid': 'sidebar-nav-overview' },
    {
      section: 'failures',
      to: `${base}/defects`,
      label: 'Failures',
      'data-testid': 'sidebar-nav-failures',
    },
    {
      section: 'trends',
      to: `${base}/analytics`,
      label: 'Trends',
      'data-testid': 'sidebar-nav-trends',
    },
    {
      section: 'artifacts',
      to: `${base}/attachments`,
      label: 'Artifacts',
      'data-testid': 'sidebar-nav-attachments',
    },
  ]
}

const LOCAL_ITEMS: Partial<
  Record<ProjectSection, { label: string; path: string; testId: string }[]>
> = {
  failures: [
    { label: 'Defects', path: '/defects', testId: 'sidebar-nav-defects' },
    { label: 'Known Issues', path: '/known-issues', testId: 'sidebar-nav-known-issues' },
  ],
  trends: [
    { label: 'Analytics', path: '/analytics', testId: 'sidebar-nav-analytics' },
    { label: 'Timeline', path: '/timeline', testId: 'sidebar-nav-timeline' },
  ],
}

/** The pages inside a section that has more than one: Failures and Trends. */
export function projectLocalItems(
  project: ProjectEntry | undefined,
  section: ProjectSection | null,
): NavItem[] {
  if (!project || isParent(project) || !section) return []

  return (LOCAL_ITEMS[section] ?? []).map(({ label, path, testId }) => ({
    to: `/projects/${project.project_id}${path}`,
    label,
    end: false,
    'data-testid': testId,
  }))
}

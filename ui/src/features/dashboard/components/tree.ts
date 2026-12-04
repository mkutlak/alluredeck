import type { DashboardProjectEntry } from '@/types/api'
import { compareRows } from './sort'
import type { SortDir, SortField } from './sort'

const matches = (p: DashboardProjectEntry, q: string) =>
  p.slug.toLowerCase().includes(q) || (p.display_name ?? '').toLowerCase().includes(q)

/**
 * Parents first, then standalone projects, each sorted by the given field. A search keeps a
 * matching parent with all its children, or a parent with only its matching children (and lists
 * it in `forcedOpen` so those children show).
 */
export function buildProjectTree(
  projects: readonly DashboardProjectEntry[],
  search: string,
  sortField: SortField,
  sortDir: SortDir,
): { rows: DashboardProjectEntry[]; forcedOpen: ReadonlySet<number> } {
  const q = search.toLowerCase()
  const forcedOpen = new Set<number>()
  const parents: DashboardProjectEntry[] = []
  const standalone: DashboardProjectEntry[] = []

  for (const p of projects) {
    if (p.is_group || p.children?.length) {
      if (!q || matches(p, q)) {
        parents.push(p)
        continue
      }
      const hits = (p.children ?? []).filter((c) => matches(c, q))
      if (hits.length > 0) {
        parents.push({ ...p, children: hits })
        forcedOpen.add(p.project_id)
      }
    } else if (!q || matches(p, q)) {
      standalone.push(p)
    }
  }

  const bySort = (a: DashboardProjectEntry, b: DashboardProjectEntry) =>
    compareRows(a, b, sortField, sortDir)
  return { rows: [...parents.sort(bySort), ...standalone.sort(bySort)], forcedOpen }
}

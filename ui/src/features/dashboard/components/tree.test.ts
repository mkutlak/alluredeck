import { describe, it, expect } from 'vitest'
import type { DashboardProjectEntry } from '@/types/api'
import { buildProjectTree } from './tree'

const entry = (
  project_id: number,
  slug: string,
  children?: DashboardProjectEntry[],
): DashboardProjectEntry => ({
  project_id,
  slug,
  created_at: '2025-01-01T00:00:00Z',
  latest_build: null,
  sparkline: [],
  ...(children ? { is_group: true, children } : {}),
})

const projects = [
  entry(1, 'shop', [entry(2, 'api'), entry(3, 'mobile')]),
  entry(4, 'bank', [entry(5, 'api')]),
  entry(6, 'alpha'),
]

describe('buildProjectTree', () => {
  it('puts parents before standalone projects', () => {
    expect(buildProjectTree(projects, '', 'name', 'asc').rows.map((r) => r.slug)).toEqual([
      'bank',
      'shop',
      'alpha',
    ])
  })

  it('keeps the parent of a matching child, opens it, and hides the other children', () => {
    const tree = buildProjectTree(projects, 'MOBILE', 'name', 'asc')
    expect(tree.rows.map((r) => r.slug)).toEqual(['shop'])
    expect(tree.rows[0]?.children?.map((c) => c.slug)).toEqual(['mobile'])
    expect([...tree.forcedOpen]).toEqual([1])
  })

  it('keeps all children of a matching parent without opening it', () => {
    const tree = buildProjectTree(projects, 'bank', 'name', 'asc')
    expect(tree.rows[0]?.children?.map((c) => c.slug)).toEqual(['api'])
    expect(tree.forcedOpen.size).toBe(0)
  })

  it('shows both parents when two children share a name', () => {
    const tree = buildProjectTree(projects, 'api', 'name', 'asc')
    expect(tree.rows.map((r) => r.slug)).toEqual(['bank', 'shop'])
    expect([...tree.forcedOpen].sort()).toEqual([1, 4])
  })

  it('returns no rows for a search without a match', () => {
    expect(buildProjectTree(projects, 'zzz', 'name', 'asc').rows).toEqual([])
  })
})

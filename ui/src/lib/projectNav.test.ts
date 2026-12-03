import { describe, it, expect } from 'vitest'
import { projectLocalItems, projectSectionItems } from './projectNav'
import type { ProjectEntry } from '@/types/api'

const project = (overrides: Partial<ProjectEntry>): ProjectEntry => ({
  project_id: 42,
  slug: 'my-project',
  children: [],
  ...overrides,
})

const leaf = project({ project_id: 12 })
const parent = project({ project_id: 3, children: [4, 5] })

describe('projectSectionItems', () => {
  it('gives a leaf project four sections, linked by numeric project id', () => {
    expect(projectSectionItems(leaf).map((i) => [i.section, i.label, i.to])).toEqual([
      ['overview', 'Overview', '/projects/12'],
      ['failures', 'Failures', '/projects/12/defects'],
      ['trends', 'Trends', '/projects/12/analytics'],
      ['artifacts', 'Artifacts', '/projects/12/attachments'],
    ])
  })

  it('gives a parent project only Pipeline Runs', () => {
    expect(projectSectionItems(parent).map((i) => [i.section, i.label, i.to])).toEqual([
      ['pipelineRuns', 'Pipeline Runs', '/projects/3'],
    ])
  })

  it('returns an empty array when project is undefined', () => {
    expect(projectSectionItems(undefined)).toEqual([])
  })
})

describe('projectLocalItems', () => {
  it('offers local navigation inside Failures and Trends only', () => {
    expect(projectLocalItems(leaf, 'failures').map((i) => [i.label, i.to])).toEqual([
      ['Defects', '/projects/12/defects'],
      ['Known Issues', '/projects/12/known-issues'],
    ])
    expect(projectLocalItems(leaf, 'trends').map((i) => [i.label, i.to])).toEqual([
      ['Analytics', '/projects/12/analytics'],
      ['Timeline', '/projects/12/timeline'],
    ])
    expect(projectLocalItems(leaf, 'overview')).toEqual([])
    expect(projectLocalItems(leaf, 'artifacts')).toEqual([])
    expect(projectLocalItems(leaf, null)).toEqual([])
  })

  it('offers nothing for a parent project or an undefined one', () => {
    expect(projectLocalItems(parent, 'failures')).toEqual([])
    expect(projectLocalItems(undefined, 'failures')).toEqual([])
  })
})

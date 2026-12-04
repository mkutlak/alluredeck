import React from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { DndProjectProvider } from '@/features/projects/components/DndProjectProvider'
import { NoGroupDropZone } from '@/features/projects/components/NoGroupDropZone'
import type { DndProject } from '@/features/projects/hooks/useProjectDnd'
import type { DashboardProjectEntry } from '@/types/api'
import { DashboardProjectRow } from './DashboardProjectRow'
import { SortableHeader } from './DashboardSortControls'
import type { SortField } from './sort'

interface DashboardTableProps {
  rows: DashboardProjectEntry[]
  dndProjects: DndProject[]
  isAdmin: boolean
  reorganizing: boolean
  search: string
  onSort: (field: SortField) => void
  allProjects?: readonly DashboardProjectEntry[]
  expandedGroups: ReadonlySet<number>
  /** Parents opened by the search; they stay open however `expandedGroups` is toggled. */
  forcedOpen: ReadonlySet<number>
  onToggleExpand: (projectId: number) => void
}

export function DashboardTable({
  rows,
  dndProjects,
  isAdmin,
  reorganizing,
  search,
  onSort,
  allProjects,
  expandedGroups,
  forcedOpen,
  onToggleExpand,
}: DashboardTableProps) {
  return (
    <DndProjectProvider projects={dndProjects} enabled={isAdmin && reorganizing}>
      <NoGroupDropZone />
      <Table>
        <TableHeader>
          <TableRow>
            <SortableHeader field="name" label="Name" onSort={onSort} />
            <SortableHeader field="type" label="Type" onSort={onSort} />
            <SortableHeader field="pass_rate" label="Pass Rate" onSort={onSort} />
            {isAdmin && <TableHead className="w-10" />}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={isAdmin ? 4 : 3}
                className="text-muted-foreground py-8 text-center"
              >
                {search ? `No projects match "${search}"` : 'No projects found.'}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((project) => {
              const isExpanded =
                !!project.is_group &&
                (expandedGroups.has(project.project_id) || forcedOpen.has(project.project_id))
              const children = isExpanded ? (project.children ?? []) : []

              return (
                <React.Fragment key={project.project_id}>
                  <DashboardProjectRow
                    project={project}
                    isAdmin={isAdmin}
                    allProjects={allProjects}
                    showChevron={!!project.is_group}
                    isExpanded={isExpanded}
                    forced={forcedOpen.has(project.project_id)}
                    onToggleExpand={() => onToggleExpand(project.project_id)}
                  />
                  {children.map((child) => (
                    <DashboardProjectRow
                      key={child.project_id}
                      project={child}
                      isAdmin={isAdmin}
                      allProjects={allProjects}
                      isChild
                    />
                  ))}
                </React.Fragment>
              )
            })
          )}
        </TableBody>
      </Table>
    </DndProjectProvider>
  )
}

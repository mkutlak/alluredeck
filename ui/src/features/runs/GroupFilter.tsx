import { useState } from 'react'
import { ChevronDown, Layers } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'

import { projectIndexOptions } from '@/lib/queries'
import { isParentProject } from '@/lib/routeRegistry'
import { formatProjectLabel } from '@/lib/projectLabel'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useFeedParams } from './useFeedParams'

export function GroupFilter() {
  const [open, setOpen] = useState(false)
  const { groupIds, setGroupIds } = useFeedParams()

  const { data } = useQuery(projectIndexOptions())
  const projects = data?.data ?? []
  const groups = projects.filter(isParentProject)

  const toggle = (id: number) => {
    setGroupIds(groupIds.includes(id) ? groupIds.filter((g) => g !== id) : [...groupIds, id])
  }

  const label =
    groupIds.length === 0
      ? 'All groups'
      : `${groupIds.length} group${groupIds.length === 1 ? '' : 's'} selected`

  if (groups.length === 0) return null

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="gap-1.5"
          // The name holds the visible label (WCAG 2.5.3).
          aria-label={`Filter by group: ${label}`}
        >
          <Layers size={14} />
          {label}
          <ChevronDown size={14} />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 p-2">
        <div className="space-y-1">
          {groupIds.length > 0 && (
            // A reset inside the filter, so there is no extra control on the page.
            <button
              type="button"
              onClick={() => {
                setGroupIds([])
                // The row removes itself; close so focus returns to the trigger.
                setOpen(false)
              }}
              className="text-fact hover:bg-accent w-full rounded-md px-2 py-1.5 text-left text-sm"
            >
              Clear selection
            </button>
          )}
          {groups.map((g) => {
            const checkboxId = `group-filter-${g.project_id}`
            return (
              <label
                key={g.project_id}
                htmlFor={checkboxId}
                className="hover:bg-accent flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm"
              >
                <Checkbox
                  id={checkboxId}
                  checked={groupIds.includes(g.project_id)}
                  onCheckedChange={() => toggle(g.project_id)}
                />
                {formatProjectLabel(g, projects)}
              </label>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

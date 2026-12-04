import {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
  createContext,
  useContext,
} from 'react'
import { useNavigate } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import { Folder, FileText, FlaskConical, GitBranch } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { useDebounce } from '@/hooks/useDebounce'
import { search } from '@/api/search'
import { queryKeys } from '@/lib/query-keys'
import { projectIndexOptions } from '@/lib/queries'
import { formatProjectLabel } from '@/lib/projectLabel'
import { isParentProject } from '@/lib/routeRegistry'

type SearchCommandContextValue = {
  open: boolean
  setOpen: (open: boolean) => void
}

const SearchCommandContext = createContext<SearchCommandContextValue>({
  open: false,
  setOpen: () => {
    throw new Error('useSearchCommand must be used within SearchCommand')
  },
})

// eslint-disable-next-line react-refresh/only-export-components -- hook intentionally co-located with its companion component
export function useSearchCommand() {
  return useContext(SearchCommandContext)
}

// The highlighted item sits on the canvas with a focus ring, not on the shared accent fill:
// text-fact is 3.5:1 (day) and 4.1:1 (night) on accent, 5.6:1 and 7.4:1 on the canvas.
const ITEM_CLASS =
  'data-[selected=true]:bg-background data-[selected=true]:ring-ring data-[selected=true]:ring-2 data-[selected=true]:ring-inset'

export function SearchCommand({ children }: { children?: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const navigate = useNavigate()

  const debouncedQuery = useDebounce(query, 300)

  const { data, isFetching } = useQuery({
    queryKey: queryKeys.search(debouncedQuery),
    queryFn: () => search({ q: debouncedQuery }),
    enabled: debouncedQuery.length >= 2,
    staleTime: 10_000,
  })

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault()
      setOpen((prev) => !prev)
    }
  }, [])

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  // The palette has no DialogTrigger, so Radix has no element to give focus back to and
  // focus would drop to the page. Layout effects run before Radix moves focus into the dialog.
  const openerRef = useRef<HTMLElement | null>(null)
  useLayoutEffect(() => {
    if (open) {
      openerRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null
    }
  }, [open])

  const handleSelect = (path: string) => {
    setOpen(false)
    setQuery('')
    // The new page's heading takes focus; the opener must not take it back.
    openerRef.current = null
    void navigate(path)
  }

  const handleOpenChange = (value: boolean) => {
    setOpen(value)
    if (!value) setQuery('')
  }

  const { data: projectIndex } = useQuery(projectIndexOptions())

  const groupIds = new Set<number>(
    (projectIndex?.data ?? []).filter(isParentProject).map((p) => p.project_id),
  )

  const projects = data?.data.projects ?? []
  const tests = data?.data.tests ?? []
  const runs = data?.data.runs ?? []
  const branches = data?.data.branches ?? []
  const hasQuery = debouncedQuery.length >= 2
  const hasResults =
    projects.length > 0 || tests.length > 0 || runs.length > 0 || branches.length > 0

  return (
    <SearchCommandContext.Provider value={{ open, setOpen }}>
      {children}
      <CommandDialog
        open={open}
        onOpenChange={handleOpenChange}
        shouldFilter={false}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          openerRef.current?.focus()
        }}
      >
        <CommandInput
          placeholder="Search projects, tests, runs and branches..."
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          {isFetching && hasQuery && <CommandEmpty>Searching...</CommandEmpty>}

          {!isFetching && hasQuery && !hasResults && <CommandEmpty>No results found.</CommandEmpty>}

          {!hasQuery && <CommandEmpty>Type at least 2 characters to search.</CommandEmpty>}

          {projects.length > 0 && (
            <CommandGroup heading="Projects">
              {projects.map((p) => (
                <CommandItem
                  key={p.project_id}
                  value={`project-${p.slug}`}
                  className={ITEM_CLASS}
                  onSelect={() => handleSelect(`/projects/${p.project_id}`)}
                >
                  {groupIds.has(p.project_id) ? (
                    <Folder
                      className="text-muted-foreground size-4 shrink-0"
                      data-testid="icon-folder"
                    />
                  ) : (
                    <FileText
                      className="text-muted-foreground size-4 shrink-0"
                      data-testid="icon-file-text"
                    />
                  )}
                  <span>{p.slug}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {projects.length > 0 && tests.length > 0 && <CommandSeparator />}

          {tests.length > 0 && (
            <CommandGroup heading="Tests">
              {tests.map((t, i) => (
                <CommandItem
                  key={`${t.project_id}-${t.test_name}-${i}`}
                  value={`test-${t.slug}-${t.test_name}-${i}`}
                  className={ITEM_CLASS}
                  onSelect={() => handleSelect(`/projects/${t.project_id}`)}
                >
                  <FlaskConical className="text-muted-foreground size-4 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <span className="block truncate">{t.test_name}</span>
                    <span className="text-fact block truncate text-xs">{t.slug}</span>
                  </div>
                  <Badge variant="outline" className="ml-auto shrink-0 text-xs">
                    {t.status}
                  </Badge>
                </CommandItem>
              ))}
            </CommandGroup>
          )}

          {runs.length > 0 && (
            <CommandGroup heading="Runs">
              {runs.map((r) => {
                // Named as the feed names it; the slug until the project index has loaded.
                const group = projectIndex?.data.find((p) => p.project_id === r.group_project_id)
                return (
                  <CommandItem
                    key={`${r.group_project_id}-${r.pipeline_id}`}
                    value={`run-${r.group_project_id}-${r.pipeline_id}`}
                    className={ITEM_CLASS}
                    onSelect={() =>
                      handleSelect(
                        `/runs/${r.group_project_id}/${encodeURIComponent(r.pipeline_id)}`,
                      )
                    }
                  >
                    <div className="min-w-0 flex-1">
                      <span className="block truncate font-mono">{r.pipeline_id}</span>
                      <span className="text-fact block truncate text-xs">
                        {r.branch || 'no branch'} ·{' '}
                        {group ? formatProjectLabel(group, projectIndex?.data) : r.group_slug}
                      </span>
                    </div>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          )}

          {branches.length > 0 && (
            <CommandGroup heading="Branches">
              {branches.map((b) => (
                <CommandItem
                  key={b.name}
                  value={`branch-${b.name}`}
                  className={ITEM_CLASS}
                  onSelect={() =>
                    handleSelect(`/?${new URLSearchParams({ branch: b.name }).toString()}`)
                  }
                >
                  <GitBranch className="text-muted-foreground size-4 shrink-0" />
                  <span className="truncate">{b.name}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </SearchCommandContext.Provider>
  )
}

'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useMemo, useSyncExternalStore, type MouseEvent } from 'react'

import { useDateFormat } from '@/components/public/preferences'
import { PlayerAvatar } from '@/components/public/player-avatar'
import {
  readCompletionSort,
  readCompletionSortDirection,
  writeCompletionSort,
  type CompletionSort,
  type CompletionSortDirection,
  type CompletionView,
} from '@/features/completions/view'
import { toURLSearchParams, withSearchParams, type RouteSearchParams } from '@/features/levels/navigation'
import { getPlayerProfileViewParams, playerProfileSource } from '@/features/players/navigation'
import { formatDateWithShortMonth, type DateFormat } from '@/lib/date-formats'

type CompletionRow = {
  key: string
  entity: { name: string; href: string; avatarUrl?: string | null }
  rank?: number
  times: number
  completedAt: Date | null
  videoUrl: string | null
  editId?: string
}

const sortOptions: { sort: CompletionSort; label: string }[] = [
  { sort: 'rank', label: 'Rank' },
  { sort: 'alphabetical', label: 'Name' },
  { sort: 'date', label: 'Date' },
]
const collator = new Intl.Collator('en', { sensitivity: 'base' })

function defaultDirection(view: CompletionView, sort: CompletionSort): CompletionSortDirection {
  return view === 'player' && sort === 'date' ? 'descending' : 'ascending'
}

function subscribeToStoredSort(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener('completion-sort-change', onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener('completion-sort-change', onChange)
  }
}

function noStoredSort() {
  return null
}

function readStoredSort(view: CompletionView, value: string | null): { sort: CompletionSort; direction: CompletionSortDirection } | undefined {
  // Older preferences list several columns. The first valid entry is the active one.
  for (const entry of value?.split(',') ?? []) {
    const [key, direction] = entry.split(':')
    const sort = readCompletionSort(view, key)
    if (sort && (direction === 'ascending' || direction === 'descending')) {
      return { sort, direction }
    }
  }
}

function EntityLink({ row, showRank = false }: { row: CompletionRow; showRank?: boolean }) {
  const { entity, times } = row
  return (
    <Link className="completion-entity-link" href={entity.href}>
      {showRank && row.rank !== undefined && (
        <span className="completion-rank">
          <span className="sr-only">Rank </span>{row.rank}
        </span>
      )}
      {entity.avatarUrl !== undefined && (
        <PlayerAvatar name={entity.name} url={entity.avatarUrl} />
      )}
      <span>
        <span className="entity-link-name wrap-anywhere">{entity.name}</span>
        {times >= 2 && <span className="completion-repeat"> ×{times}</span>}
      </span>
    </Link>
  )
}

function CompletionDate({ date, format }: { date: Date | null; format: DateFormat }) {
  return date === null ? <span className="completion-missing"><span aria-hidden="true">—</span><span className="sr-only">Date Unknown</span></span> : (
    <time dateTime={date.toISOString().slice(0, 10)}>{formatDateWithShortMonth(date, format)}</time>
  )
}

function VideoLink({ row }: { row: CompletionRow }) {
  return row.videoUrl ? (
    <a href={row.videoUrl} target="_blank" rel="noreferrer" className="completion-video-link" aria-label={`Watch YouTube Video for ${row.entity.name}`}>
      YouTube <span aria-hidden="true">↗︎</span>
    </a>
  ) : (
    <span className="completion-missing"><span aria-hidden="true">—</span><span className="sr-only">No Video</span></span>
  )
}

function EditLink({ row, query }: { row: CompletionRow; query: string }) {
  return row.editId && (
    <Link
      href={`/admin/completions/${encodeURIComponent(row.editId)}/edit?${query}`}
      className="admin-edit-link"
      aria-label={`Edit Completion for ${row.entity.name}`}
      prefetch={false}
    >
      Edit Completion
    </Link>
  )
}

export function CompletionRecords({
  view,
  path,
  searchParams,
  rows,
  emptyMessage,
  showEdit = false,
}: {
  view: CompletionView
  path: string
  searchParams: RouteSearchParams
  rows: CompletionRow[]
  emptyMessage: string
  showEdit?: boolean
}) {
  const router = useRouter()
  const dateFormat = useDateFormat()
  const showRank = view === 'player'
  const storageKey = `${view}-completion-sort`
  const storedValue = useSyncExternalStore(subscribeToStoredSort, () => {
    try {
      return window.localStorage.getItem(storageKey) ??
        (view === 'player' ? window.sessionStorage.getItem(storageKey) : null)
    } catch {
      return null
    }
  }, noStoredSort)
  const requestedSort = readCompletionSort(view, searchParams.sort)
  const stored = requestedSort ? undefined : readStoredSort(view, storedValue)
  const sort = requestedSort ?? stored?.sort ?? (showRank ? 'rank' : 'date')
  const direction = (requestedSort ? readCompletionSortDirection(searchParams.dir) : stored?.direction)
    ?? defaultDirection(view, sort)
  const sortedRows = useMemo(() => {
    const order = direction === 'ascending' ? 1 : -1
    return [...rows].sort((left, right) => {
      const leftRank = left.rank ?? 0
      const rightRank = right.rank ?? 0
      const nameOrder = collator.compare(left.entity.name, right.entity.name)

      if (sort === 'date') {
        if (!left.completedAt && right.completedAt) return 1
        if (left.completedAt && !right.completedAt) return -1
        if (left.completedAt && right.completedAt) {
          const dateOrder = order * (left.completedAt.getTime() - right.completedAt.getTime())
          if (dateOrder !== 0) return dateOrder
        }
      }

      if (sort === 'alphabetical' && nameOrder !== 0) return order * nameOrder
      const rankOrder = (sort === 'rank' ? order : 1) * (leftRank - rightRank)
      return rankOrder || nameOrder || left.key.localeCompare(right.key)
    })
  }, [rows, sort, direction])

  const editParams = getPlayerProfileViewParams(searchParams)
  editParams.set('from', playerProfileSource)
  writeCompletionSort(editParams, sort, direction)
  const editQuery = editParams.toString()

  function handleRowClick(event: MouseEvent<HTMLElement>) {
    if (event.defaultPrevented || event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const target = event.target
    if (!(target instanceof Element) || target.closest('a, button, [data-completion-missing]') || window.getSelection()?.toString()) return
    const href = target.closest<HTMLElement>('[data-completion-href]')?.dataset.completionHref
    if (href) router.push(href)
  }

  return (
    <section className="completion-records-section" onClick={handleRowClick}>
      <div className="completion-records-heading">
        <h2 className="completion-records-title">{showRank ? 'Completed Levels' : 'Completion Records'}</h2>
        {rows.length > 1 && (
          <nav className="sort-controls" aria-label="Sort Completions">
            <span>Sort by</span>
            {sortOptions.filter((option) => showRank || option.sort !== 'rank').map((option) => {
              const active = option.sort === sort
              const nextDirection = active
                ? direction === 'ascending' ? 'descending' : 'ascending'
                : defaultDirection(view, option.sort)
              const sortAction = nextDirection === 'ascending' ? 'Sort Ascending' : 'Sort Descending'
              const params = toURLSearchParams(searchParams)
              writeCompletionSort(params, option.sort, nextDirection)

              return (
                <Link
                  key={option.sort}
                  className={`sort-button ${active ? 'sort-button-active' : 'sort-button-inactive'}`}
                  href={withSearchParams(path, params)}
                  scroll={false}
                  prefetch={false}
                  aria-current={active ? 'true' : undefined}
                  aria-label={active ? `${option.label}, ${direction}. ${sortAction}` : `Sort by ${option.label}`}
                  onNavigate={() => {
                    try {
                      window.localStorage.setItem(storageKey, `${option.sort}:${nextDirection}`)
                      window.dispatchEvent(new Event('completion-sort-change'))
                    } catch {
                      // The URL still carries the selection when storage is unavailable.
                    }
                  }}
                >
                  {option.label}
                  {active && <span aria-hidden="true">{direction === 'ascending' ? '↓' : '↑'}</span>}
                </Link>
              )
            })}
          </nav>
        )}
      </div>
      {rows.length === 0 ? (
        <div className="empty-state">{emptyMessage}</div>
      ) : (
        <>
          <div className="completion-table-shell">
            <table className="completion-table">
              <thead>
                <tr>
                  {showRank && <th scope="col" className="completion-table-number completion-table-rank" aria-sort={sort === 'rank' ? direction : undefined}>Rank</th>}
                  <th scope="col" aria-sort={sort === 'alphabetical' ? direction : undefined}>{showRank ? 'Level' : 'Player'}</th>
                  <th scope="col" className="completion-table-number" aria-sort={sort === 'date' ? direction : undefined}>Completed</th>
                  <th scope="col" className="completion-table-action">Video</th>
                  {showEdit && <th scope="col" className="completion-table-action">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {sortedRows.map((row) => (
                  <tr key={row.key} className="completion-record-row" data-completion-href={row.entity.href}>
                    {showRank && (
                      <td className="completion-table-number completion-table-rank">
                        <span className="completion-rank">{row.rank}</span>
                      </td>
                    )}
                    <td><EntityLink row={row} /></td>
                    <td className="completion-table-number completion-date" data-completion-missing={row.completedAt === null || undefined}>
                      <CompletionDate date={row.completedAt} format={dateFormat} />
                    </td>
                    <td className="completion-table-action" data-completion-missing={!row.videoUrl || undefined}>
                      <VideoLink row={row} />
                    </td>
                    {showEdit && <td className="completion-table-action"><EditLink row={row} query={editQuery} /></td>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="completion-mobile-list" role="list">
            {sortedRows.map((row) => (
              <li className="completion-record-row completion-mobile-row" data-completion-href={row.entity.href} key={row.key}>
                <EntityLink row={row} showRank={showRank} />
                <div className="completion-mobile-meta">
                  <dl className="completion-mobile-details" data-completion-missing={row.completedAt === null || undefined}>
                    <div>
                      <dt>Completed</dt>
                      <dd className="completion-date"><CompletionDate date={row.completedAt} format={dateFormat} /></dd>
                    </div>
                  </dl>
                  {row.videoUrl && <VideoLink row={row} />}
                </div>
                {row.editId && (
                  <div className="completion-mobile-actions">
                    <EditLink row={row} query={editQuery} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

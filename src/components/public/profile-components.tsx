'use client'

import Link from 'next/link'
import { useMemo, useState, useSyncExternalStore } from 'react'

import { useDateFormat } from '@/components/public/preferences'
import type { LevelType } from '@/features/levels/queries'
import type { LevelCompletionSort } from '@/features/levels/queries'
import type { PlayerCompletionSort } from '@/features/players/queries'
import { formatDateWithShortMonth, type DateFormat } from '@/lib/date-formats'

type PlayerInfoCardsProps = {
  type: 'player'
  completionCount: number
  levelType: LevelType
  hardestLevel: {
    name: string
    slug: string
    rank: number
  } | null
}

type LevelInfoCardsProps = {
  type: 'level'
  description: string | null
  ingameId: number
}

export function ProfileInfoCards(props: PlayerInfoCardsProps | LevelInfoCardsProps) {
  if (props.type === 'player') {
    return (
      <div className="profile-info-cards">
        <InfoCard label={`Total ${props.levelType} completions`}>
          <p className="profile-info-card-number">
            {props.completionCount}
          </p>
        </InfoCard>
        {props.hardestLevel ? (
          <Link
            href={`/levels/${props.hardestLevel.slug}`}
            className="profile-hardest-link"
          >
            <p className="eyebrow">
              Hardest {props.levelType} Level Completed
            </p>
            <p className="profile-hardest-title">
              <span className="profile-hardest-rank">{props.hardestLevel.rank}.</span>{' '}
              {props.hardestLevel.name}
            </p>
          </Link>
        ) : (
          <InfoCard label={`Hardest ${props.levelType} Level Completed`}>
            <p className="profile-hardest-empty">
              No {props.levelType} completions yet
            </p>
          </InfoCard>
        )}
      </div>
    )
  }

  return (
    <div className="level-description-card">
      <div className="level-description-content">
        <p className="eyebrow level-description-label">
          Description
        </p>
        <p className="level-description">
          {props.description || '(No description provided)'}
        </p>
      </div>
      <div className="level-id-card">
        <p className="eyebrow level-id-label">ID</p>
        <p className="level-id-value">{props.ingameId}</p>
      </div>
    </div>
  )
}

function InfoCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="profile-info-card">
      <p className="eyebrow">{label}</p>
      {children}
    </div>
  )
}

export type PlayerCompletion = {
  editHref?: string
  times: number
  completedAt: Date | null
  videoUrl: string | null
  level: {
    id: string
    name: string
    slug: string
    rank: number
    type: string
    videoUrl: string | null
  }
}

export type LevelCompletion = {
  times: number
  completedAt: Date | null
  videoUrl: string | null
  player: {
    name: string
    slug: string
    avatarUrl: string | null
  }
}

type CompletionSort = PlayerCompletionSort | LevelCompletionSort
type SortDirection = 'ascending' | 'descending'

type CompletionSortSelection = {
  sort: CompletionSort
  direction: SortDirection
}

type CompletionSortPreferences = {
  activeSort: CompletionSort
  directions: Partial<Record<CompletionSort, SortDirection>>
}

type CompletionTableProps = { selection?: CompletionSortSelection } & (
  | {
      type: 'player'
      completions: PlayerCompletion[]
      showEdit?: boolean
    }
  | {
      type: 'level'
      completions: LevelCompletion[]
    }
)

export function CompletionTable(props: CompletionTableProps) {
  const dateFormat = useDateFormat()

  return (
    <div className="completion-table-shell">
      <div className="completion-table-scroll">
        {props.type === 'player' ? (
          <table className={props.showEdit ? 'completion-table completion-table-with-edit' : 'completion-table'}>
            {props.showEdit && (
              <colgroup>
                <col className="completion-table-rank-column" />
                <col />
                <col className="completion-table-date-column" />
                <col className="completion-table-video-column" />
                <col className="completion-table-edit-column" />
              </colgroup>
            )}
            <thead className="completion-table-head">
              <tr>
                <th
                  className="completion-table-heading completion-table-heading-rank"
                  aria-sort={props.selection?.sort === 'rank' ? props.selection.direction : undefined}
                >
                  Rank
                </th>
                <th
                  className="completion-table-heading"
                  aria-sort={props.selection?.sort === 'alphabetical' ? props.selection.direction : undefined}
                >
                  Level
                </th>
                <th
                  className="completion-table-heading completion-table-heading-right"
                  aria-sort={props.selection?.sort === 'date' ? props.selection.direction : undefined}
                >
                  Completed
                </th>
                <th className="completion-table-heading completion-table-heading-right">Video</th>
                {props.showEdit && <td />}
              </tr>
            </thead>
            <tbody className="completion-table-body">
              {props.completions.map((completion) => (
                <tr key={completion.level.id} className="completion-table-row">
                  <td className="completion-table-rank">
                    {completion.level.rank}
                  </td>
                  <td className="completion-table-cell">
                    <Link
                      href={`/levels/${completion.level.slug}`}
                      aria-label={`View level ${completion.level.name}`}
                      className="completion-table-level-link"
                    >
                      <span className="completion-table-link-content">
                        <span className="completion-table-level-name">
                          {completion.level.name}
                          {completion.times >= 2 ? ` (x${completion.times})` : ''}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="completion-table-date">
                    <CompletionDate date={completion.completedAt} format={dateFormat} />
                  </td>
                  <td className="completion-table-video">
                    {completion.videoUrl ? (
                      <a
                        href={completion.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="completion-video-link"
                      >
                        YouTube ↗︎
                      </a>
                    ) : (
                      <span className="completion-video-empty">—</span>
                    )}
                  </td>
                  {props.showEdit && (
                    <td className="completion-table-edit">
                      {completion.editHref && (
                        <Link
                          href={completion.editHref}
                          className="admin-edit-link inline-flex"
                          aria-label={`Edit completion for ${completion.level.name}`}
                          prefetch={false}
                        >
                          Edit
                        </Link>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="completion-table">
            <thead className="completion-table-head">
              <tr>
                <th
                  className="completion-table-heading"
                  aria-sort={props.selection?.sort === 'alphabetical' ? props.selection.direction : undefined}
                >
                  Player
                </th>
                <th
                  className="completion-table-heading"
                  aria-sort={props.selection?.sort === 'date' ? props.selection.direction : undefined}
                >
                  Completed
                </th>
                <th className="completion-table-heading completion-table-heading-right">Video</th>
              </tr>
            </thead>
            <tbody className="completion-table-body">
              {props.completions.map((completion) => (
                <tr
                  key={`${completion.player.slug}-${completion.completedAt?.toISOString() ?? 'undated'}`}
                  className="completion-table-row"
                >
                  <td className="completion-table-cell">
                    <Link
                      href={`/players/${completion.player.slug}`}
                      aria-label={`View player ${completion.player.name}`}
                      className="completion-table-player-link"
                    >
                      <span className="completion-table-link-content">
                        <PlayerAvatar
                          name={completion.player.name}
                          avatarUrl={completion.player.avatarUrl}
                        />
                        <span className="completion-table-level-name">
                          {completion.player.name}
                          {completion.times >= 2 ? ` (x${completion.times})` : ''}
                        </span>
                      </span>
                    </Link>
                  </td>
                  <td className="completion-table-date completion-table-date-left">
                    <CompletionDate date={completion.completedAt} format={dateFormat} />
                  </td>
                  <td className="completion-table-video">
                    {completion.videoUrl ? (
                      <a
                        href={completion.videoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="completion-video-link"
                      >
                        YouTube ↗︎
                      </a>
                    ) : (
                      <span className="completion-video-empty">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

type SortControlsProps = {
  sort: CompletionSort
  direction: SortDirection
  options: Array<{ value: CompletionSort; label: string }>
  onChange: (sort: CompletionSort) => void
}

function SortControls({ sort, direction, options, onChange }: SortControlsProps) {
  return (
    <div className="sort-controls">
      <span>Sort by</span>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={sort === option.value}
          onClick={() => onChange(option.value)}
          className={`sort-button ${sort === option.value ? 'sort-button-active' : 'sort-button-inactive'}`}
        >
          {option.label}
          {sort === option.value && (
            <span aria-hidden="true"> {direction === 'ascending' ? '↓' : '↑'}</span>
          )}
        </button>
      ))}
    </div>
  )
}

function defaultSortDirection(type: CompletionTableProps['type'], sort: CompletionSort): SortDirection {
  return type === 'player' && sort === 'date' ? 'descending' : 'ascending'
}

function subscribeToStoredSort(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener('completion-sort-change', onChange)
  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener('completion-sort-change', onChange)
  }
}

function emptyStoredSort() {
  return null
}

function parseStoredSort(value: string | null, type: CompletionTableProps['type']): CompletionSortPreferences | null {
  let activeSort: CompletionSort | undefined
  const directions: CompletionSortPreferences['directions'] = {}

  // The active sort is stored first. Older preferences contain only this entry.
  for (const entry of value?.split(',') ?? []) {
    const [sort, direction] = entry.split(':')

    if (
      (sort === 'alphabetical' || sort === 'date' || (type === 'player' && sort === 'rank')) &&
      (direction === 'ascending' || direction === 'descending')
    ) {
      activeSort ??= sort
      directions[sort] = direction
    }
  }

  return activeSort ? { activeSort, directions } : null
}

export function SortableCompletionRecords(
  props:
    | {
        type: 'player'
        completions: PlayerCompletion[]
        showEdit?: boolean
        initialSort?: PlayerCompletionSort
        emptyMessage: string
      }
    | {
        type: 'level'
        completions: LevelCompletion[]
        initialSort?: LevelCompletionSort
        emptyMessage: string
      },
) {
  const [preferences, setPreferences] = useState<CompletionSortPreferences | null>(null)
  const isPlayer = props.type === 'player'
  const storageKey = isPlayer ? 'player-completion-sort' : 'level-completion-sort'
  const storedSort = useSyncExternalStore(
    subscribeToStoredSort,
    () => {
      try {
        return window.localStorage.getItem(storageKey) ??
          (isPlayer ? window.sessionStorage.getItem(storageKey) : null)
      } catch {
        return null
      }
    },
    emptyStoredSort,
  )
  const cachedPreferences = parseStoredSort(storedSort, props.type)
  const sort = preferences?.activeSort ?? props.initialSort ?? cachedPreferences?.activeSort ?? (isPlayer ? 'rank' : 'date')
  const directions = preferences?.directions ?? cachedPreferences?.directions
  const direction = directions?.[sort] ?? defaultSortDirection(props.type, sort)

  function selectSort(nextSort: CompletionSort) {
    const reversedDirection = direction === 'ascending' ? 'descending' : 'ascending'
    const nextDirection = nextSort === sort
      ? reversedDirection
      : directions?.[nextSort] ?? defaultSortDirection(props.type, nextSort)
    const nextDirections = { ...directions, [nextSort]: nextDirection }

    const nextPreferences = { activeSort: nextSort, directions: nextDirections }
    if (!isPlayer || props.initialSort) {
      setPreferences(nextPreferences)
    }

    try {
      const otherDirections = Object.entries(nextDirections)
        .filter(([category]) => category !== nextSort)
        .map(([category, direction]) => `${category}:${direction}`)
      window.localStorage.setItem(storageKey, [`${nextSort}:${nextDirection}`, ...otherDirections].join(','))
      window.dispatchEvent(new Event('completion-sort-change'))
    } catch {
      setPreferences(nextPreferences)
    }
  }

  const sortedCompletions = useMemo(() => {
    const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: false })
    const order = direction === 'ascending' ? 1 : -1
    const undated = order === 1 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY

    if (props.type === 'player') {
      const completions = [...props.completions]

      if (sort === 'alphabetical') {
        completions.sort((left, right) => (
          order * collator.compare(left.level.name, right.level.name) || left.level.rank - right.level.rank
        ))
      } else if (sort === 'date') {
        completions.sort((left, right) => {
          const leftDate = left.completedAt?.getTime() ?? undated
          const rightDate = right.completedAt?.getTime() ?? undated

          return order * (leftDate - rightDate) || left.level.rank - right.level.rank
        })
      } else {
        completions.sort((left, right) => (
          order * (left.level.rank - right.level.rank) || collator.compare(left.level.name, right.level.name)
        ))
      }
      return completions
    }

    const completions = [...props.completions]

    if (sort === 'alphabetical') {
      completions.sort((left, right) => order * collator.compare(left.player.name, right.player.name))
    } else {
      completions.sort((left, right) => {
        const leftDate = left.completedAt?.getTime() ?? undated
        const rightDate = right.completedAt?.getTime() ?? undated

        return order * (leftDate - rightDate) || collator.compare(left.player.name, right.player.name)
      })
    }

    return completions
  }, [props.completions, props.type, sort, direction])

  return (
    <section className="completion-records-section">
      <div className="completion-records-heading">
        <h2 className="completion-records-title">
          {isPlayer ? 'Completed Levels' : 'Completion Records'}
        </h2>
        <SortControls
          sort={sort}
          direction={direction}
          onChange={selectSort}
          options={isPlayer
            ? [
                { value: 'rank', label: 'rank' },
                { value: 'alphabetical', label: 'alphabetically' },
                { value: 'date', label: 'date' },
              ]
            : [
                { value: 'alphabetical', label: 'alphabetically' },
                { value: 'date', label: 'date' },
              ]}
        />
      </div>

      {sortedCompletions.length === 0 ? (
        <div className="empty-state">
          {props.emptyMessage}
        </div>
      ) : props.type === 'player' ? (
        <CompletionTable
          type="player"
          completions={sortedCompletions as PlayerCompletion[]}
          showEdit={props.showEdit}
          selection={{ sort, direction }}
        />
      ) : (
        <CompletionTable
          type="level"
          completions={sortedCompletions as LevelCompletion[]}
          selection={{ sort, direction }}
        />
      )}
    </section>
  )
}

function PlayerAvatar({ name, avatarUrl }: { name: string; avatarUrl: string | null }) {
  return (
    <span
      className="profile-table-avatar"
      style={avatarUrl ? { backgroundImage: `url(${avatarUrl})` } : undefined}
      role="img"
      aria-label={`${name}'s avatar`}
    >
      {!avatarUrl && name.slice(0, 1).toUpperCase()}
    </span>
  )
}

function CompletionDate({ date, format }: { date: Date | null; format: DateFormat }) {
  if (!date) {
    return <span className="completion-video-empty">—</span>
  }

  return <time dateTime={date.toISOString().slice(0, 10)}>{formatDateWithShortMonth(date, format)}</time>
}

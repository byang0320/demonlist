'use client'

import { useEffect, useId, useMemo, useOptimistic, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

import { SearchDropdown } from '@/components/admin/SearchDropdown'
import { ProcessingLabel } from '@/components/processing-label'
import { useDateFormat } from '@/components/public/preferences'
import { getAdminCompletionsPath, readCompletionListFilters, type CompletionListFilters } from '@/features/completions/navigation'

type LevelOption = {
  id: string
  name: string
  publishedBy: string
}

type PlayerOption = {
  id: string
  name: string
}

export default function CompletionFilters({
  levels,
  players,
  filters,
}: {
  levels: LevelOption[]
  players: PlayerOption[]
  filters: CompletionListFilters
}) {
  const router = useRouter()
  const dateFormat = useDateFormat()
  const [current, setCurrent] = useOptimistic(filters)
  const [clearing, setClearing] = useOptimistic(false)
  const [isPending, startNavigation] = useTransition()
  const [searchDraft, setSearchDraft] = useState<string | null>(null)
  const [pickerReset, setPickerReset] = useState(0)
  const searchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const searchInput = useRef<HTMLInputElement>(null)
  const id = useId()
  const search = searchDraft ?? current.search

  const levelById = useMemo(() => new Map(levels.map((level) => [level.id, level])), [levels])
  const playerById = useMemo(() => new Map(players.map((player) => [player.id, player])), [players])

  const levelLabel = (id: string) => {
    const level = levelById.get(id)
    return level ? `${level.name} by ${level.publishedBy}` : id ? 'Unavailable Level' : ''
  }
  const playerLabel = (id: string) => playerById.get(id)?.name ?? (id ? 'Unavailable Player' : '')

  useEffect(() => {
    function restoreFilters() {
      clearTimeout(searchTimer.current)
      setSearchDraft(null)
      setPickerReset((previous) => previous + 1)
    }

    window.addEventListener('popstate', restoreFilters)
    return () => {
      window.removeEventListener('popstate', restoreFilters)
      clearTimeout(searchTimer.current)
    }
  }, [])

  function commitFilters(next: CompletionListFilters, clearingFilters = false) {
    clearTimeout(searchTimer.current)
    const normalized = readCompletionListFilters(next)
    const href = getAdminCompletionsPath(normalized)
    if (href === getAdminCompletionsPath(current)) return

    startNavigation(() => {
      setCurrent(normalized)
      if (clearingFilters) setClearing(true)
      router.push(href, { scroll: false })
    })
  }

  function updateSearch(value: string) {
    setSearchDraft(value)
    clearTimeout(searchTimer.current)
    searchTimer.current = setTimeout(() => commitFilters({ ...current, search: value }), 300)
  }

  function clearFilters() {
    setSearchDraft(null)
    setPickerReset((previous) => previous + 1)
    commitFilters({ search: '', levelId: '', playerId: '' }, true)
    searchInput.current?.focus({ preventScroll: true })
  }

  return (
    <section className="admin-completion-filters" aria-label="Completion Filters" aria-busy={isPending || undefined}>
      <label className="admin-completion-search form-label">
        Search
        <input
          ref={searchInput}
          autoComplete="off"
          className="form-input"
          type="search"
          value={search}
          onChange={(event) => updateSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault()
              commitFilters({ ...current, search })
            }
          }}
          placeholder={`Player, level, publisher, or ${dateFormat}`}
        />
      </label>
      <SearchDropdown
        key={`level-${pickerReset}`}
        field={{ id: `${id}-level` }}
        label="Level"
        name="levelId"
        options={levels}
        value={current.levelId}
        onSelect={(levelId) => commitFilters({ ...current, levelId, search })}
        renderOption={(level) => <><span className="form-option-name">{level.name}</span><span className="form-option-detail">by {level.publishedBy}</span></>}
        getLabel={levelLabel}
        keepSelectionWhileSearching
      />
      <SearchDropdown
        key={`player-${pickerReset}`}
        field={{ id: `${id}-player` }}
        label="Player"
        name="playerId"
        options={players}
        value={current.playerId}
        onSelect={(playerId) => commitFilters({ ...current, playerId, search })}
        renderOption={(player) => player.name}
        getLabel={playerLabel}
        keepSelectionWhileSearching
      />
      <button
        type="button"
        onClick={clearFilters}
        disabled={clearing || (!search && !current.search && !current.levelId && !current.playerId)}
        className="admin-action-link admin-clear-filters"
      >
        {clearing ? <ProcessingLabel>Clearing</ProcessingLabel> : 'Clear Filters'}
      </button>
    </section>
  )
}

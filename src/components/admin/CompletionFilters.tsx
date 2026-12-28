'use client'

import { useId, useMemo, useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'

import { SearchDropdown } from '@/components/admin/SearchDropdown'
import { useDateFormat } from '@/components/public/preferences'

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
  selectedLevelId = '',
  selectedPlayerId = '',
  selectedSearch = '',
}: {
  levels: LevelOption[]
  players: PlayerOption[]
  selectedLevelId?: string
  selectedPlayerId?: string
  selectedSearch?: string
}) {
  const router = useRouter()
  const pathname = usePathname()
  const dateFormat = useDateFormat()
  const [levelId, setLevelId] = useState(selectedLevelId)
  const [playerId, setPlayerId] = useState(selectedPlayerId)
  const [search, setSearch] = useState(selectedSearch)
  const [pickerReset, setPickerReset] = useState(0)
  const id = useId()

  const levelById = useMemo(() => new Map(levels.map((level) => [level.id, level])), [levels])
  const playerById = useMemo(() => new Map(players.map((player) => [player.id, player])), [players])

  const levelLabel = (id: string) => {
    const level = levelById.get(id)
    return level ? `${level.name} by ${level.publishedBy}` : ''
  }
  const playerLabel = (id: string) => playerById.get(id)?.name ?? ''

  function updateFilters(nextLevelId: string, nextPlayerId: string) {
    const params = new URLSearchParams()
    if (nextLevelId) params.set('levelId', nextLevelId)
    if (nextPlayerId) params.set('playerId', nextPlayerId)
    const query = params.toString()
    router.replace(`${pathname}${query ? `?${query}` : ''}`, { scroll: false })
  }

  function updateSearch(nextSearch: string) {
    setSearch(nextSearch)
    setLevelId('')
    setPlayerId('')
    setPickerReset((current) => current + 1)

    const params = new URLSearchParams()
    if (nextSearch.trim()) params.set('search', nextSearch)
    const query = params.toString()
    router.replace(`${pathname}${query ? `?${query}` : ''}`, { scroll: false })
  }

  function clearFilters() {
    setLevelId('')
    setPlayerId('')
    setSearch('')
    setPickerReset((current) => current + 1)
    router.replace(pathname, { scroll: false })
  }

  return (
    <section className="admin-filter-panel">
      <div className="admin-filter-header">
        <h2 className="form-section-title">Filter completions</h2>
        {(search || levelId || playerId) && (
          <button
            type="button"
            onClick={clearFilters}
            className="admin-clear-filters"
          >
            Clear filters
          </button>
        )}
      </div>
      <label className="admin-completion-search">
        Search all completions
        <input
          autoComplete="off"
          className="form-input"
          type="search"
          value={search}
          onChange={(event) => updateSearch(event.target.value)}
          placeholder={`Player, level, publisher, or ${dateFormat}`}
        />
      </label>
      <div className="admin-filter-or" aria-hidden="true">- or -</div>
      <div className="form-grid">
        <SearchDropdown
          key={`level-${pickerReset}`}
          field={{ id: `${id}-level` }}
          label="Level"
          name="levelId"
          options={levels}
          value={levelId}
          onSelect={(id) => {
            setLevelId(id)
            setSearch('')
            updateFilters(id, playerId)
          }}
          renderOption={(level) => <><span className="form-option-name">{level.name}</span><span className="form-option-detail">by {level.publishedBy}</span></>}
          getLabel={levelLabel}
        />
        <SearchDropdown
          key={`player-${pickerReset}`}
          field={{ id: `${id}-player` }}
          label="Player"
          name="playerId"
          options={players}
          value={playerId}
          onSelect={(id) => {
            setPlayerId(id)
            setSearch('')
            updateFilters(levelId, id)
          }}
          renderOption={(player) => player.name}
          getLabel={playerLabel}
        />
      </div>
    </section>
  )
}

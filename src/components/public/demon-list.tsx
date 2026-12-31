import Link from 'next/link'
import type { ReactNode } from 'react'

import { AdminRankedLevels } from '@/components/admin/AdminRankedLevels'
import { DemonListCard } from '@/components/public/demon-list-card'
import { LevelModeNavigation } from '@/components/public/level-mode-navigation'
import { LevelPlaceholder } from '@/components/public/level-thumbnail'
import { getLevelMode, type RouteSearchParams } from '@/features/levels/navigation'
import { countRankedLevels, getLevelNameCounts, listRankedLevels, type LevelType, type RankedLevel } from '@/features/levels/queries'

const listRules: Record<LevelType, ReactNode> = {
  Classic: (
    <>
      All levels on the Classic Demonlist were rated <strong>Extreme Demon</strong> at the time they were placed.
    </>
  ),
  Platformer: (
    <>
      All levels on the Platformer Demonlist were rated either <strong>Extreme Demon</strong> or{' '}
      <strong>Insane Demon</strong> at the time they were placed.
    </>
  ),
}

export async function DemonList({ searchParams }: { searchParams: RouteSearchParams }) {
  const mode = getLevelMode(searchParams.type)
  const otherMode = mode === 'Classic' ? 'Platformer' : 'Classic'
  const [levels, otherCount] = await Promise.all([
    listRankedLevels(mode),
    countRankedLevels(otherMode),
  ])
  const counts = { Classic: 0, Platformer: 0 }
  counts[mode] = levels.length
  counts[otherMode] = otherCount

  return (
    <main className="public-page">
      <div className="content-width">
        <h1 className="demonlist-title public-demonlist-title">Demonlist</h1>
        <div className="demonlist-toggle-wrapper">
          <LevelModeNavigation path="/demonlist" searchParams={searchParams} mode={mode} counts={counts} />
          <p className="demonlist-description" aria-live="polite">{listRules[mode]}</p>
        </div>
        {levels.length > 0 ? (
          <ol className="level-list" aria-label={`${mode} ranked demon levels`} role="list">
            {levels.map((level, index) => (
              <DemonListCard key={level.id} level={level} eagerThumbnail={index < 3} />
            ))}
          </ol>
        ) : (
          <p className="empty-state">No ranked {mode} levels yet.</p>
        )}
      </div>
    </main>
  )
}

export async function AdminDemonList({ searchParams }: { searchParams: RouteSearchParams }) {
  const mode = getLevelMode(searchParams.type)
  const [classicLevels, platformerLevels, nameCounts] = await Promise.all([
    listRankedLevels('Classic'),
    listRankedLevels('Platformer'),
    getLevelNameCounts(),
  ])

  const listPanel = (type: LevelType, levels: RankedLevel[]) => (
    <section aria-label={`${type} Demonlist`}>
      {levels.length === 0 ? (
        <div className="level-list-empty">
          <div className="level-list-empty-icon">
            <LevelPlaceholder className="level-placeholder-small" />
          </div>
          <h2 className="level-list-empty-title">No Ranked Levels Yet</h2>
          <p className="level-list-empty-description">The list will appear here once levels have been added.</p>
        </div>
      ) : (
        <AdminRankedLevels
          type={type}
          levels={levels.map(({ id, name, slug, rank, publishedBy, _count }) => ({
            id, name, slug, rank, publishedBy, canDelete: _count.completions === 0,
          }))}
          nameCounts={nameCounts}
        />
      )}
    </section>
  )

  return (
    <main className="admin-page">
      <div className="admin-page-content">
        <header className="admin-page-header-split">
          <h1 className="admin-page-title" tabIndex={-1}>Manage Levels</h1>
          <Link href="/admin/levels/new" className="admin-create-link">Add Level</Link>
        </header>
        <div className="demonlist-toggle-wrapper">
          <LevelModeNavigation
            path="/admin/demonlist"
            searchParams={searchParams}
            mode={mode}
            counts={{ Classic: classicLevels.length, Platformer: platformerLevels.length }}
          />
          <p className="demonlist-description" aria-live="polite">{listRules[mode]}</p>
        </div>
        <div hidden={mode !== 'Classic'}>{listPanel('Classic', classicLevels)}</div>
        <div hidden={mode !== 'Platformer'}>{listPanel('Platformer', platformerLevels)}</div>
      </div>
    </main>
  )
}

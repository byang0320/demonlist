import Link from 'next/link'
import type { ReactNode } from 'react'

import { AdminRankedLevels } from '@/components/admin/AdminRankedLevels'
import { LevelModeNavigation } from '@/components/public/level-mode-navigation'
import { LevelPlaceholder, LevelThumbnail } from '@/components/public/level-thumbnail'
import { getLevelMode, type RouteSearchParams } from '@/features/levels/navigation'
import { listRankedLevels, type LevelType, type RankedLevel } from '@/features/levels/queries'
import { getLevelThumbnailUrl } from '@/lib/level-thumbnails'

function LevelCardDetails({ level }: { level: RankedLevel }) {
  return (
    <>
      <span className="level-card-rank">
        {level.rank}
      </span>
      <span className="level-card-details">
        {(level.demoted || level.unrated) && (
          <span className="level-card-badges">
            {level.demoted && (
              <span className="level-card-badge">
                Demoted
              </span>
            )}
            {level.unrated && (
              <span className="level-card-badge">
                Unrated
              </span>
            )}
          </span>
        )}
        <span className="level-card-name entity-link-name">
          {level.name}
        </span>
        <span className="level-card-publisher">
          by {level.publishedBy}
        </span>
        <span className="level-card-completions">
          {level._count.completions}{' '}
          {level._count.completions === 1 ? 'victor' : 'victors'}
        </span>
      </span>
      <span
        className="level-card-thumbnail level-thumbnail-frame"
        aria-hidden="true"
      >
        <LevelThumbnail
          levelId={level.ingameId}
        />
      </span>
    </>
  )
}

function ThumbnailPreloads({ levels }: { levels: RankedLevel[] }) {
  return (
    <>
      {levels.slice(0, 10).map((level) => (
        <link
          key={level.id}
          rel="preload"
          as="image"
          href={getLevelThumbnailUrl(level.ingameId)}
          fetchPriority="high"
        />
      ))}
    </>
  )
}

function LevelCard({ level }: { level: RankedLevel }) {
  return (
    <li>
      <Link
        className="level-card level-card-public"
        href={`/levels/${level.slug}`}
        aria-label={`Rank ${level.rank}: ${level.name}`}
      >
        <LevelCardDetails level={level} />
      </Link>
    </li>
  )
}

export async function DemonList({
  searchParams,
  admin = false,
}: {
  searchParams: RouteSearchParams
  admin?: boolean
}) {
  const mode = getLevelMode(searchParams.type)
  const [classicLevels, platformerLevels] = await Promise.all([
    listRankedLevels('Classic'),
    listRankedLevels('Platformer'),
  ])

  const listPanel = (type: LevelType, levels: RankedLevel[]): ReactNode => (
    <section aria-label={`${type} demonlist`}>
      {levels.length === 0 ? (
        <div className="level-list-empty">
          <div className="level-list-empty-icon">
            <LevelPlaceholder className="level-placeholder-small" />
          </div>
          <h2 className="level-list-empty-title">No ranked levels yet</h2>
          <p className="level-list-empty-description">The list will appear here once levels have been added.</p>
        </div>
      ) : admin ? (
        <AdminRankedLevels
          type={type}
          levels={levels.map(({ id, name, slug, rank, publishedBy }) => ({ id, name, slug, rank, publishedBy }))}
        />
      ) : (
        <ol className="level-list" aria-label={`${type} ranked demon levels`}>
          {levels.map((level) => <LevelCard key={level.id} level={level} />)}
        </ol>
      )}
    </section>
  )

  return (
    <main className="public-page">
      {!admin && (
        <>
          <ThumbnailPreloads levels={classicLevels} />
          <ThumbnailPreloads levels={platformerLevels} />
        </>
      )}
      <div className="content-width">
        <Link
          href={admin ? '/admin' : '/'}
          className="back-link"
        >
          <span aria-hidden="true">←</span> {admin ? 'Back to Admin Panel' : 'Back Home'}
        </Link>
        <header className="demonlist-header">
          <div>
            <h1 className="demonlist-title">{admin ? "Manage Levels" : "Stream VC Demonlist"}</h1>
          </div>
          {admin && (
            <Link
              href="/admin/levels/new"
              className="create-level-link"
            >
              + Create New Level
            </Link>
          )}
        </header>
        <div className="demonlist-toggle-wrapper">
          <LevelModeNavigation
            path={admin ? '/admin/demonlist' : '/demonlist'}
            searchParams={searchParams}
            mode={mode}
            counts={{ Classic: classicLevels.length, Platformer: platformerLevels.length }}
          />
          <p className="demonlist-description" aria-live="polite">
            {mode === 'Platformer'
              ? 'All levels on the Platformer Demonlist were rated either Extreme Demon or Insane Demon at the time they were placed.'
              : 'All levels on the Classic Demonlist were rated Extreme Demon at the time they were placed.'}
          </p>
        </div>
        <div hidden={mode !== 'Classic'}>{listPanel('Classic', classicLevels)}</div>
        <div hidden={mode !== 'Platformer'}>{listPanel('Platformer', platformerLevels)}</div>
      </div>
    </main>
  )
}

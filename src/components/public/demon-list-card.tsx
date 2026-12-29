import Link from 'next/link'

import { LevelThumbnail } from '@/components/public/level-thumbnail'
import type { RankedLevel } from '@/features/levels/queries'

function LevelCardDetails({ level, eagerThumbnail }: { level: RankedLevel; eagerThumbnail: boolean }) {
  return (
    <>
      <span className="level-card-rank">
        <span className="sr-only">Rank </span>{level.rank}
      </span>
      <span className="level-card-details">
        {(level.demoted || level.unrated) && (
          <span className="level-card-badges">
            {level.demoted && (
              <span className="level-status-badge level-status-badge-demoted">
                Demoted
              </span>
            )}
            {level.unrated && (
              <span className="level-status-badge level-status-badge-unrated">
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
          {level._count.completions === 1 ? 'player' : 'players'}
        </span>
      </span>
      <span
        className="level-card-thumbnail level-thumbnail-frame"
        aria-hidden="true"
      >
        <LevelThumbnail
          key={level.ingameId}
          levelId={level.ingameId}
          loading={eagerThumbnail ? 'eager' : 'lazy'}
        />
      </span>
    </>
  )
}

export function DemonListCard({ level, eagerThumbnail }: { level: RankedLevel; eagerThumbnail: boolean }) {
  return (
    <li>
      <Link className="level-card level-card-public" href={`/levels/${encodeURIComponent(level.slug)}`}>
        <LevelCardDetails level={level} eagerThumbnail={eagerThumbnail} />
      </Link>
    </li>
  )
}

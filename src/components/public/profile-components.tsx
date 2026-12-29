import Link from 'next/link'

import type { LevelType } from '@/features/levels/queries'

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
        <InfoCard label={`Total ${props.levelType} Completions`}>
          <p className="profile-info-value">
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
            <p className="profile-info-value profile-hardest-title">
              <span className="profile-hardest-rank">
                <span className="sr-only">Rank </span>{props.hardestLevel.rank}.
              </span>
              <span className="entity-link-name wrap-anywhere">{props.hardestLevel.name}</span>
            </p>
          </Link>
        ) : (
          <InfoCard label={`Hardest ${props.levelType} Level Completed`}>
            <p className="profile-hardest-empty">
              <span aria-hidden="true">—</span>
              <span className="sr-only">Unavailable</span>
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

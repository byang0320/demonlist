import Link from 'next/link'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { CompletionRecords } from '@/components/public/completion-records'
import { ProfileInfoCards } from '@/components/public/profile-components'
import { LevelThumbnail } from '@/components/public/level-thumbnail'
import type { RouteSearchParams } from '@/features/levels/navigation'
import { getLevelBySlugWithPlayers } from '@/features/levels/queries'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const level = await getLevelBySlugWithPlayers(slug)

  return {
    title: level?.name ?? 'Level Profile',
    description: level
      ? `View ${level.name} and its Geometry Dash completion records.`
      : 'View a Geometry Dash level profile and its completion records.',
  }
}

export const dynamic = 'force-dynamic'

export default async function LevelProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<RouteSearchParams>
}) {
  const { slug } = await params
  const level = await getLevelBySlugWithPlayers(slug)

  if (!level) {
    notFound()
  }

  const { createdBy, verifiedBy } = level
  let creatorCredit = ''
  if (createdBy && createdBy === verifiedBy) {
    creatorCredit = `Created and verified by ${createdBy}`
  } else if (createdBy) {
    creatorCredit = `Created by ${createdBy}${verifiedBy ? `, verified by ${verifiedBy}` : ''}`
  } else if (verifiedBy) {
    creatorCredit = `Verified by ${verifiedBy}`
  }

  const thumbnail = (
    <div
      className="profile-thumbnail level-thumbnail-frame"
      aria-hidden="true"
    >
      <LevelThumbnail
        levelId={level.ingameId}
      />
    </div>
  )

  return (
    <main className="public-page">
      <div className="content-width">
        <Link
          href={level.type === "Classic" ? "/demonlist" : "/demonlist?type=platformer"}
          className="back-link"
        >
          <span aria-hidden="true">←</span> Back to {level.type === "Classic" ? "Demonlist" : "Platformer Demonlist"}
        </Link>

        <header className="profile-header">
          <div className="level-profile-header-content">
            <div className="level-profile-main">
              <div className="level-profile-rank">
                {level.rank}
              </div>

              <div className="profile-copy">
                <div className="level-profile-meta">
                  <span className="level-profile-type">{level.type}</span>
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
                </div>
                <h1 className="profile-title">
                  {level.videoUrl ? (
                    <a
                      href={level.videoUrl}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${level.name} verification video`}
                      className="text-inherit no-underline"
                    >
                      {level.name}
                    </a>
                  ) : level.name}
                </h1>
                <p className="level-profile-publisher">
                  Published by {level.publishedBy}
                </p>
                {creatorCredit && <p className="level-profile-creator">{creatorCredit}</p>}
              </div>
            </div>

            {level.videoUrl ? (
              <a
                href={level.videoUrl}
                target="_blank"
                rel="noreferrer"
                className="level-profile-video-link"
                aria-label={`Watch the verification video for ${level.name}`}
              >
                {thumbnail}
              </a>
            ) : (
              <div className="level-profile-video-container">{thumbnail}</div>
            )}
          </div>

          <ProfileInfoCards
            type="level"
            description={level.description}
            ingameId={level.ingameId}
          />
        </header>

        <CompletionRecords
          view="level"
          path={`/levels/${encodeURIComponent(slug)}`}
          searchParams={await searchParams}
          rows={level.completions.map(({ player, times, completedAt, videoUrl }) => ({
            key: player.slug,
            entity: { name: player.name, href: `/players/${encodeURIComponent(player.slug)}`, avatarUrl: player.avatarUrl },
            times,
            completedAt,
            videoUrl,
          }))}
          emptyMessage="No completion records have been added yet. Check back very soon..."
        />
      </div>
    </main>
  )
}

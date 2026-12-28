import Link from 'next/link'
import { notFound } from 'next/navigation'

import { getPlayerBySlugWithLevels } from '@/features/players/queries'
import { CompletionRecords } from '@/components/public/completion-records'
import { PlayerAvatar } from '@/components/public/player-avatar'
import { LevelModeNavigation } from '@/components/public/level-mode-navigation'
import { ProfileInfoCards } from '@/components/public/profile-components'
import { getLevelMode, type RouteSearchParams } from '@/features/levels/navigation'
import { countries } from '@/lib/countries'

function PlayerFlags({ countryCodes }: { countryCodes: string[] }) {
  return (
    <div className="profile-country-flags" aria-label="Selected countries">
      {countryCodes.map((code) => {
        const normalizedCode = code.toUpperCase()
        const country = countries.find((item) => item.code === normalizedCode)

        if (!country) {
          return null
        }

        return (
          <span
            key={country.code}
            className="profile-country-flag"
            style={{ backgroundImage: `url(https://flagcdn.com/w80/${country.code.toLowerCase()}.png)` }}
            role="img"
            aria-label={country.name}
            title={country.name}
          />
        )
      })}
    </div>
  )
}

export async function PlayerProfile({
  slug,
  searchParams,
  isAdmin = false,
}: {
  slug: string
  searchParams: RouteSearchParams
  isAdmin?: boolean
}) {
  const levelType = getLevelMode(searchParams.type)
  const profilePath = `/${isAdmin ? 'admin/' : ''}players/${encodeURIComponent(slug)}`
  const player = await getPlayerBySlugWithLevels(slug, 'rank')

  if (!player) {
    notFound()
  }

  const completions = player.completions.filter((completion) => completion.level.type === levelType)
  const hardestLevel = completions.reduce<typeof completions[number] | null>(
    (hardest, completion) => {
      if (!hardest || completion.level.rank < hardest.level.rank) {
        return completion
      }

      return hardest
    },
    null,
  )
  const countryCodes = [player.country1, player.country2].filter(
    (country): country is string => Boolean(country),
  )

  return (
    <main className="public-page">
      <div className="content-width">
        <Link
          href={isAdmin ? '/admin/players' : '/'}
          className="back-link"
        >
          <span aria-hidden="true">←</span> {isAdmin ? 'Back to Player Management' : 'Back Home'}
        </Link>

        <header className="profile-header">
          <div className={isAdmin ? 'player-profile-header-content player-profile-header-admin' : 'player-profile-header-content'}>
            <PlayerAvatar name={player.name} url={player.avatarUrl} size="profile" />
            <div className="profile-copy">
              <h1 className="profile-title">
                {player.name}
              </h1>
              <p className="profile-bio">
                {player.bio || `No biography has been added for ${player.name} yet.`}
              </p>
              {(countryCodes.length > 0 || player.youtubeUrl || player.twitchUrl || player.discordHandle || player.twitterUrl) && (
                <div className="profile-links">
                  {countryCodes.length > 0 && <PlayerFlags countryCodes={countryCodes} />}
                  {player.discordHandle && (
                    <span className="profile-link-muted">
                      Discord: {player.discordHandle}
                    </span>
                  )}
                  {player.youtubeUrl && (
                    <a href={player.youtubeUrl} target="_blank" rel="noreferrer" className="profile-link">
                      YouTube ↗︎
                    </a>
                  )}
                  {player.twitchUrl && (
                    <a href={player.twitchUrl} target="_blank" rel="noreferrer" className="profile-link">
                      Twitch ↗︎
                    </a>
                  )}
                  {player.twitterUrl && (
                    <a href={player.twitterUrl} target="_blank" rel="noreferrer" className="profile-link">
                      Twitter ↗︎
                    </a>
                  )}
                </div>
              )}
            </div>
            {isAdmin && (
              <Link
                href={`/admin/players/${player.slug}/edit`}
                className="admin-edit-link player-profile-edit-link"
                aria-label={`Edit profile for ${player.name}`}
              >
                Edit
              </Link>
            )}
          </div>
        </header>

        <div className="player-completion-summary">
          <div className="completion-toggle-section">
            <LevelModeNavigation
              path={profilePath}
              searchParams={searchParams}
              mode={levelType}
              counts={{
                Classic: player.completions.filter((completion) => completion.level.type === 'Classic').length,
                Platformer: player.completions.filter((completion) => completion.level.type === 'Platformer').length,
              }}
            />
          </div>

          <ProfileInfoCards
            type="player"
            completionCount={completions.length}
            levelType={levelType}
            hardestLevel={hardestLevel ? {
              name: hardestLevel.level.name,
              slug: hardestLevel.level.slug,
              rank: hardestLevel.level.rank,
            } : null}
          />
        </div>

        <CompletionRecords
          view="player"
          path={profilePath}
          searchParams={searchParams}
          rows={completions.map(({ id, level, times, completedAt, videoUrl }) => ({
            key: level.id,
            entity: { name: level.name, href: `/levels/${encodeURIComponent(level.slug)}` },
            rank: level.rank,
            times,
            completedAt,
            videoUrl,
            editId: isAdmin ? id : undefined,
          }))}
          showEdit={isAdmin}
          emptyMessage={`${player.name} has no ${levelType} completion records yet.`}
        />
      </div>
    </main>
  )
}

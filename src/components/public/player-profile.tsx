import Link from 'next/link'
import { notFound } from 'next/navigation'

import { getPlayerBySlugWithLevels } from '@/features/players/queries'
import { CompletionRecords } from '@/components/public/completion-records'
import { PlayerAvatar } from '@/components/public/player-avatar'
import { LevelModeNavigation } from '@/components/public/level-mode-navigation'
import { ProfileInfoCards } from '@/components/public/profile-components'
import { getLevelMode, type RouteSearchParams } from '@/features/levels/navigation'
import { getAdminPlayerEditPath } from '@/features/players/navigation'
import { countries } from '@/lib/countries'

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
  const countryCodes = new Set([player.country1?.toUpperCase(), player.country2?.toUpperCase()])
  const playerCountries = [...countryCodes].flatMap((code) => {
    const country = countries.find((item) => item.code === code)
    return country ? [country] : []
  })
  const socialLinks = [
    { label: 'YouTube', url: player.youtubeUrl?.trim() },
    { label: 'Twitch', url: player.twitchUrl?.trim() },
    { label: 'Twitter', url: player.twitterUrl?.trim() },
  ].filter(({ url }) => Boolean(url))
  const discordHandle = player.discordHandle?.trim()

  return (
    <main className="public-page">
      <div className="content-width">
        <Link
          href={isAdmin ? '/admin/players' : '/#players'}
          className="back-link"
        >
          <span aria-hidden="true">←</span> Back to Players
        </Link>

        <header className="profile-header">
          <div className={isAdmin ? 'player-profile-header-content player-profile-header-admin' : 'player-profile-header-content'}>
            <PlayerAvatar name={player.name} url={player.avatarUrl} size="profile" />
            <div className="profile-copy">
              <h1 className="profile-title">{player.name}</h1>
              {player.bio?.trim() && <p className="profile-bio">{player.bio}</p>}
              {(playerCountries.length > 0 || discordHandle || socialLinks.length > 0) && (
                <div className="profile-links">
                  {playerCountries.length > 0 && (
                    <div className="profile-country-flags" role="group" aria-label="Selected countries">
                      {playerCountries.map((country) => (
                        <span
                          key={country.code}
                          className="profile-country-flag"
                          style={{ backgroundImage: `url(https://flagcdn.com/w80/${country.code.toLowerCase()}.png)` }}
                          role="img"
                          aria-label={country.name}
                          title={country.name}
                        />
                      ))}
                    </div>
                  )}
                  {discordHandle && <span className="profile-link-muted">Discord: {discordHandle}</span>}
                  {socialLinks.map(({ label, url }) => (
                    <a key={label} href={url} target="_blank" rel="noreferrer" className="profile-link gap-1">
                      {label}<span aria-hidden="true">↗︎</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
            {isAdmin && (
              <Link
                href={getAdminPlayerEditPath(player.slug, searchParams)}
                className="admin-edit-link player-profile-edit-link"
                aria-label={`Edit profile for ${player.name}`}
              >
                Edit profile
              </Link>
            )}
          </div>
        </header>

        <div className="player-completion-summary">
          <LevelModeNavigation
            path={profilePath}
            searchParams={searchParams}
            mode={levelType}
            counts={{
              Classic: player.completions.filter((completion) => completion.level.type === 'Classic').length,
              Platformer: player.completions.filter((completion) => completion.level.type === 'Platformer').length,
            }}
          />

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
          emptyMessage={`No ${levelType} completions yet.`}
        />
      </div>
    </main>
  )
}

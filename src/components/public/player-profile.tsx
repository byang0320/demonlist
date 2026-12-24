import Link from 'next/link'
import { notFound } from 'next/navigation'

import {
  getPlayerBySlugWithLevels,
  type PlayerCompletionSort,
} from '@/features/players/queries'
import { PlayerCompletionToggle } from '@/components/public/player-completion-toggle'
import { ProfileInfoCards, SortableCompletionRecords } from '@/components/public/profile-components'
import type { LevelType } from '@/features/levels/queries'
import { getPlayerProfileViewParams, playerProfileSource } from '@/features/players/navigation'
import { countries } from '@/lib/countries'

function PlayerAvatar({
  name,
  avatarUrl,
  size = 'large',
}: {
  name: string
  avatarUrl: string | null
  size?: 'large' | 'small'
}) {
  return (
    <span
      className={`profile-avatar ${size === 'large' ? 'profile-avatar-large' : 'profile-avatar-small'}`}
      style={avatarUrl ? { backgroundImage: `url(${avatarUrl})` } : undefined}
      role="img"
      aria-label={`${name}'s avatar`}
    >
      {!avatarUrl && name.slice(0, 1).toUpperCase()}
    </span>
  )
}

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
  searchParams: Record<string, string | string[] | undefined>
  isAdmin?: boolean
}) {
  const requestedSort = searchParams.sort
  const sort: PlayerCompletionSort | undefined = requestedSort === 'date' || requestedSort === 'rank'
    ? requestedSort
    : requestedSort === 'alphabetically' || requestedSort === 'alphabetical'
      ? 'alphabetical'
      : undefined
  const levelType: LevelType = searchParams.type === 'platformer' ? 'Platformer' : 'Classic'
  const player = await getPlayerBySlugWithLevels(slug, sort ?? 'rank')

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
  const editParams = getPlayerProfileViewParams(searchParams)
  editParams.set('from', playerProfileSource)
  const editQuery = editParams.toString()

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
            <PlayerAvatar name={player.name} avatarUrl={player.avatarUrl} />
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
          <PlayerCompletionToggle
            initialType={levelType}
            classicCount={player.completions.filter((completion) => completion.level.type === 'Classic').length}
            platformerCount={player.completions.filter((completion) => completion.level.type === 'Platformer').length}
            sort={sort}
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

        <SortableCompletionRecords
          type="player"
          completions={completions.map(({ id, ...completion }) => ({
            ...completion,
            editHref: isAdmin ? `/admin/completions/${id}/edit?${editQuery}` : undefined,
          }))}
          showEdit={isAdmin}
          initialSort={sort}
          emptyMessage={`${player.name} has no ${levelType} completion records yet.`}
        />
      </div>
    </main>
  )
}

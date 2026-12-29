import Link from 'next/link'

import { PlayerAvatar } from '@/components/public/player-avatar'

import { LevelListSummary } from '@/components/public/level-list-summary'
import { getHomePageData } from '@/features/home/queries'

export const metadata = {
  title: 'Home',
  description: 'Welcome to the Stream VC Demonlist!',
}

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const { stats, players } = await getHomePageData()

  return (
    <main className="home-page">
      <div className="content-width">
        <h1 className="home-title">Stream VC Demonlist</h1>

        <section className="home-stats" aria-label="Demonlist Statistics">
          <LevelListSummary title="Classic Demonlist" href="/demonlist" stats={stats.classic} />
          <LevelListSummary title="Platformer Demonlist" href="/demonlist?type=platformer" stats={stats.platformer} />
        </section>

        <section id="players" className="home-profiles-section">
          <h2 className="home-section-title">Our Players</h2>
          {players.length > 0 ? (
            <div className="home-player-grid">
              {players.map((player) => (
                <Link
                  key={player.slug}
                  href={`/players/${player.slug}`}
                  className="home-player-card"
                >
                  <PlayerAvatar name={player.name} url={player.avatarUrl} />
                  <span className="player-card-copy">
                    <span className="player-card-name entity-link-name">
                      {player.name}
                    </span>
                    <span className="player-card-count">
                      {player._count.completions}{' '}
                      {player._count.completions === 1 ? 'completion' : 'completions'}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <p className="home-empty-message">No Stream VC players yet. Strange...</p>
          )}
        </section>
      </div>
    </main>
  )
}

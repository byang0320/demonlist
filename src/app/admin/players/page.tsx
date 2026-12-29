import Link from 'next/link'

import { PlayerAvatar } from '@/components/public/player-avatar'

import { listPlayersForAdmin } from '@/features/players/queries'

export const metadata = { title: 'Players' }

export const dynamic = 'force-dynamic'

export default async function AdminPlayersPage() {
  const players = await listPlayersForAdmin()

  return (
    <main className="admin-page">
      <div className="admin-page-content">
        <header className="admin-page-header-split">
          <h1 className="admin-page-title">Manage Players</h1>
          <Link
            href="/admin/players/new"
            className="admin-create-link"
          >
            Add player
          </Link>
        </header>

        {players.length > 0 ? (
          <ul className="admin-player-list" role="list">
            {players.map((player) => (
              <li
                key={player.slug}
                className="admin-player-row"
              >
                <Link
                  href={`/admin/players/${player.slug}`}
                  className="admin-player-link"
                >
                  <PlayerAvatar name={player.name} url={player.avatarUrl} />
                  <span className="admin-player-copy">
                    <span className="admin-player-name entity-link-name">
                      {player.name}
                    </span>
                    <span className="admin-player-count">
                      {player._count.completions}{' '}
                      {player._count.completions === 1 ? 'completion' : 'completions'}
                    </span>
                  </span>
                </Link>
                <Link
                  href={`/admin/players/${player.slug}/edit`}
                  className="admin-edit-link"
                  aria-label={`Edit ${player.name}`}
                >
                  Edit
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty-state">
            No Stream VC players yet.
          </p>
        )}
      </div>
    </main>
  )
}

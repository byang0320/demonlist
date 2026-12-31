import Link from 'next/link'

import { deletePlayerAction } from '@/app/admin/players/actions'
import DeleteRecordButton from '@/components/admin/DeleteRecordButton'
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
          <h1 className="admin-page-title" tabIndex={-1}>Manage Players</h1>
          <Link
            href="/admin/players/new"
            className="admin-create-link"
          >
            Add Player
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
                <div className="admin-row-actions">
                  {player._count.completions === 0 && (
                    <DeleteRecordButton
                      recordId={player.id}
                      recordType="Player"
                      label={`Delete ${player.name}`}
                      deleteAction={deletePlayerAction}
                    >
                      <strong>{player.name}</strong>
                    </DeleteRecordButton>
                  )}
                  <Link
                    href={`/admin/players/${player.slug}/edit`}
                    className="admin-edit-link"
                    aria-label={`Edit ${player.name}`}
                  >
                    Edit
                  </Link>
                </div>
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

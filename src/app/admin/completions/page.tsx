import Link from 'next/link'

import { deleteCompletionAction } from '@/app/admin/completions/actions'
import CompletionFilters from '@/components/admin/CompletionFilters'
import DeleteRecordButton from '@/components/admin/DeleteRecordButton'
import { getAdminCompletionEditPath, readCompletionListFilters } from '@/features/completions/navigation'
import { getCompletionFormOptions, listCompletionsForAdmin } from '@/features/completions/queries'
import { formatDate } from '@/lib/date-formats'
import { getDateFormat } from '@/lib/site-preferences'

export const metadata = { title: 'Completions' }

export const dynamic = 'force-dynamic'

export default async function AdminCompletionsPage({
  searchParams,
}: PageProps<'/admin/completions'>) {
  const [requestedParams, dateFormat] = await Promise.all([searchParams, getDateFormat()])
  const filters = readCompletionListFilters(requestedParams)
  const hasFilters = Boolean(filters.search || filters.levelId || filters.playerId)
  const [{ levels, players }, completions] = await Promise.all([
    getCompletionFormOptions(),
    listCompletionsForAdmin({ ...filters, dateFormat }),
  ])

  return (
    <main className="admin-page">
      <div className="admin-page-content">
        <header className="admin-page-header-split">
          <h1 id="admin-completions-heading" className="admin-page-title" tabIndex={-1}>Manage Completions</h1>
          <Link
            href="/admin/completions/new"
            className="admin-create-link"
          >
            Add Completion
          </Link>
        </header>

        <CompletionFilters levels={levels} players={players} filters={filters} />

        {completions.length > 0 ? (
          <>
            <div className="admin-record-header" aria-hidden="true">
              <div className="admin-record-columns">
                <span>Player</span>
                <span>Level</span>
                <span>Completed</span>
              </div>
            </div>
            <ul className="admin-record-list" role="list" aria-label="Completion Records">
              {completions.map(({ id, player, level, completedAt }) => {
                const date = completedAt ? formatDate(completedAt, dateFormat) : null

                return (
                  <li key={id} className="admin-record-row">
                    <Link
                      href={getAdminCompletionEditPath(id, filters)}
                      className="admin-record-columns admin-record-link"
                      aria-label={`Edit ${player.name}'s Completion of ${level.name} by ${level.publishedBy}${date ? ` on ${date}` : ''}`}
                      draggable={false}
                      prefetch={false}
                    >
                      <span className="admin-record-player entity-link-name">{player.name}</span>
                      <span className="admin-record-level">
                        <span className="admin-record-name entity-link-name">{level.name}</span>
                        <span className="admin-record-publisher">by {level.publishedBy}</span>
                      </span>
                      <span className="admin-record-date">
                        {completedAt ? <time dateTime={completedAt.toISOString().slice(0, 10)}>{date}</time> : '—'}
                      </span>
                    </Link>
                    <DeleteRecordButton
                      recordId={id}
                      recordType="Completion"
                      label={`Delete ${player.name}'s completion of ${level.name}`}
                      deleteAction={deleteCompletionAction}
                    >
                      <strong>{level.name}</strong> completed by <strong>{player.name}</strong>
                    </DeleteRecordButton>
                  </li>
                )
              })}
            </ul>
          </>
        ) : (
          <p className="empty-state" role="status">
            {hasFilters ? 'No completions match your filters.' : 'No completion records yet.'}
          </p>
        )}
      </div>
    </main>
  )
}

import Link from 'next/link'

import AdminNotes from '@/components/admin/AdminNotes'
import { getAdminNotes } from '@/features/admin/queries'

export const metadata = { title: 'Admin Dashboard' }

export const dynamic = 'force-dynamic'

const dashboardTasks = [
  {
    id: 'levels',
    title: 'Levels',
    manageHref: '/admin/demonlist',
    manageLabel: 'Manage levels',
    addHref: '/admin/levels/new',
    addLabel: 'Add level',
  },
  {
    id: 'players',
    title: 'Players',
    manageHref: '/admin/players',
    manageLabel: 'Manage players',
    addHref: '/admin/players/new',
    addLabel: 'Add player',
  },
  {
    id: 'completions',
    title: 'Completions',
    description: 'Before you create a record, make sure that both the level you beat and your player profile have already been created. Refer to the buttons above.',
    manageHref: '/admin/completions',
    manageLabel: 'Manage completions',
    addHref: '/admin/completions/new',
    addLabel: 'Add completion',
  },
]

export default async function AdminDashboardPage() {
  const notes = await getAdminNotes()

  return (
    <main className="admin-page">
      <div className="admin-page-content">
        <header className="admin-page-header">
          <h1 className="admin-page-title">Admin Dashboard</h1>
        </header>

        <div className="admin-task-list">
          {dashboardTasks.map((task) => (
            <section key={task.id} className="admin-task-row" aria-labelledby={`${task.id}-heading`}>
              <div>
                <h2 id={`${task.id}-heading`} className="admin-task-title">{task.title}</h2>
                {task.description && <p className="admin-task-description">{task.description}</p>}
              </div>
              <div className="admin-task-actions">
                <Link href={task.manageHref} className="admin-action-link">{task.manageLabel}</Link>
                <Link
                  href={task.addHref}
                  className={task.id === 'completions' ? 'admin-action-link-primary' : 'admin-action-link'}
                >
                  {task.addLabel}
                </Link>
              </div>
            </section>
          ))}
        </div>

        <section className="admin-notes-section" aria-labelledby="admin-notes-heading">
          <h2 id="admin-notes-heading" className="admin-task-title">Admin Notes</h2>
          <AdminNotes initialNotes={notes} />
        </section>
      </div>
    </main>
  )
}

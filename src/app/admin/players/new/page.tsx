import Link from 'next/link'

import PlayerForm from '@/components/admin/PlayerForm'

export const metadata = { title: 'Add player' }

export default function NewPlayerPage() {
  return (
    <main className="admin-page">
      <div className="admin-form-content">
        <Link href="/admin/players" className="back-link">
          <span aria-hidden="true">←</span> Back to Player Management
        </Link>
        <header>
          <h1 className="admin-page-title">Add player</h1>
        </header>
        <PlayerForm />
      </div>
    </main>
  )
}

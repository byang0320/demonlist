import Link from 'next/link'

import PlayerForm from '@/components/admin/PlayerForm'
import { RequiredFieldsHint } from '@/components/required-fields'

export const metadata = { title: 'Add Player' }

export default function NewPlayerPage() {
  return (
    <main className="admin-page">
      <div className="admin-form-content">
        <Link href="/admin/players" className="back-link">
          <span aria-hidden="true">←</span> Back to Player Management
        </Link>
        <header>
          <h1 className="admin-page-title">Add Player</h1>
          <RequiredFieldsHint />
        </header>
        <PlayerForm />
      </div>
    </main>
  )
}

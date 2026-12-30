import Link from 'next/link'

import { createCompletionAction } from '@/app/admin/completions/new/actions'
import CompletionForm from '@/components/admin/CompletionForm'
import { RequiredFieldsHint } from '@/components/required-fields'
import { getCompletionFormOptions } from '@/features/completions/queries'
import { getDateFormat } from '@/lib/site-preferences'

export const metadata = { title: 'Add Completion' }

export const dynamic = 'force-dynamic'

export default async function NewCompletionPage() {
  const [{ levels, players }, dateFormat] = await Promise.all([getCompletionFormOptions(), getDateFormat()])

  return (
    <main className="admin-page">
      <div className="admin-form-content">
        <Link href="/admin/completions" className="back-link">
          <span aria-hidden="true">←</span> Back to Completion Management
        </Link>
        <header>
          <h1 className="admin-page-title">Add Completion</h1>
          <RequiredFieldsHint />
        </header>
        <CompletionForm
          action={createCompletionAction.bind(null, dateFormat)}
          dateFormat={dateFormat}
          levels={levels}
          players={players}
        />
      </div>
    </main>
  )
}

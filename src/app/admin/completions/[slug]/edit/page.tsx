import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'

import CompletionForm from '@/components/admin/CompletionForm'
import { updateCompletionAction } from '@/app/admin/completions/[slug]/edit/actions'
import { getCompletionForAdmin, getCompletionFormOptions } from '@/features/completions/queries'
import { getDateFormat } from '@/lib/date-preference'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const completion = await getCompletionForAdmin(slug)

  return {
    title: completion
      ? `Editing ${completion.player.name} Completion`
      : 'Editing Completion',
  }
}

export const dynamic = 'force-dynamic'

export default async function EditCompletionPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [completion, options, dateFormat] = await Promise.all([
    getCompletionForAdmin(slug),
    getCompletionFormOptions(),
    getDateFormat(),
  ])

  if (!completion) {
    notFound()
  }

  const updateAction = updateCompletionAction.bind(null, completion.id, dateFormat)

  return (
    <main className="admin-page">
      <div className="admin-form-content">
        <Link href="/admin/completions" className="back-link">
          <span aria-hidden="true">←</span> Back to Completion Management
        </Link>
        <header>
          <h1 className="admin-page-title">Edit Completion</h1>
        </header>
        <CompletionForm
          action={updateAction}
          dateFormat={dateFormat}
          levels={options.levels}
          players={options.players}
          initialValues={{
            levelId: completion.levelId,
            playerId: completion.playerId,
            levelLabel: `${completion.level.name} by ${completion.level.publishedBy}`,
            playerLabel: completion.player.name,
            times: String(completion.times),
            completedAt: completion.completedAt,
            videoUrl: completion.videoUrl ?? '',
            notes: completion.notes ?? '',
          }}
          submitLabel="Save"
          readOnlySelections
        />
      </div>
    </main>
  )
}

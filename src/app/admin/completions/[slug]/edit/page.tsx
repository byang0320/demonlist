import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'

import CompletionForm from '@/components/admin/CompletionForm'
import { RequiredFieldsHint } from '@/components/required-fields'
import { updateCompletionAction } from '@/app/admin/completions/[slug]/edit/actions'
import { getAdminCompletionsPath, readCompletionListFilters } from '@/features/completions/navigation'
import { getCompletionForAdmin } from '@/features/completions/queries'
import { getAdminPlayerProfilePath, getPlayerProfileViewParams, playerProfileSource } from '@/features/players/navigation'
import { getDateFormat } from '@/lib/site-preferences'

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
  searchParams,
}: PageProps<'/admin/completions/[slug]/edit'>) {
  const { slug } = await params
  const [completion, dateFormat] = await Promise.all([
    getCompletionForAdmin(slug),
    getDateFormat(),
  ])

  if (!completion) {
    notFound()
  }

  const requestedParams = await searchParams
  const listFilters = readCompletionListFilters(requestedParams)
  const fromPlayerProfile = requestedParams.from === playerProfileSource
  const profileQuery = fromPlayerProfile ? getPlayerProfileViewParams(requestedParams).toString() : null
  const backHref = profileQuery === null
    ? getAdminCompletionsPath(listFilters)
    : getAdminPlayerProfilePath(completion.player.slug, profileQuery)
  const updateAction = updateCompletionAction.bind(null, completion.id, dateFormat, profileQuery, listFilters)

  return (
    <main className="admin-page">
      <div className="admin-form-content">
        <Link href={backHref} className="back-link">
          <span aria-hidden="true">←</span> {fromPlayerProfile ? 'Back to Player Profile' : 'Back to Completion Management'}
        </Link>
        <header>
          <h1 className="admin-page-title">Edit Completion</h1>
          <RequiredFieldsHint />
        </header>
        <CompletionForm
          action={updateAction}
          dateFormat={dateFormat}
          levels={[]}
          players={[]}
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
          submitLabel="Save Completion"
          pendingLabel="Saving Completion"
          readOnlySelections
        />
      </div>
    </main>
  )
}

import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'

import PlayerForm, { type PlayerFormValues } from '@/components/admin/PlayerForm'
import { RequiredFieldsHint } from '@/components/required-fields'
import { updatePlayerAction } from '@/app/admin/players/[slug]/edit/actions'
import { getAdminPlayerProfilePath, getPlayerProfileViewParams, playerProfileSource } from '@/features/players/navigation'
import { getPlayerForAdminBySlug } from '@/features/players/queries'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const player = await getPlayerForAdminBySlug(slug)

  return { title: player?.name ? `Editing ${player.name}` : 'Editing Player' }
}

export default async function EditPlayerPage({
  params,
  searchParams,
}: PageProps<'/admin/players/[slug]/edit'>) {
  const { slug } = await params
  const player = await getPlayerForAdminBySlug(slug)

  if (!player) {
    notFound()
  }

  const requestedParams = await searchParams
  const profileQuery = requestedParams.from === playerProfileSource
    ? getPlayerProfileViewParams(requestedParams).toString()
    : null
  const backHref = profileQuery === null ? '/admin/players' : getAdminPlayerProfilePath(player.slug, profileQuery)
  const updateAction = updatePlayerAction.bind(null, player.id, profileQuery)
  const initialValues: PlayerFormValues = {
    name: player.name,
    slug: player.slug,
    bio: player.bio,
    avatarUrl: player.avatarUrl,
    youtubeUrl: player.youtubeUrl,
    twitchUrl: player.twitchUrl,
    discordHandle: player.discordHandle,
    twitterUrl: player.twitterUrl,
    country1: player.country1,
    country2: player.country2,
  }

  return (
    <main className="admin-page">
      <div className="admin-form-content">
        <Link href={backHref} className="back-link">
          <span aria-hidden="true">←</span> {profileQuery === null ? 'Back to Player Management' : 'Back to Player Profile'}
        </Link>
        <header>
          <h1 className="admin-page-title-wrapped">
            Edit Player: {player.name}
          </h1>
          <RequiredFieldsHint />
        </header>
        <PlayerForm
          action={updateAction}
          initialValues={initialValues}
          submitLabel="Save Player"
          pendingLabel="Saving Player"
        />
      </div>
    </main>
  )
}

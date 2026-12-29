'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import {
  getPlayerProfileIdentity,
  isPlayerSlugConflict,
  updatePlayer,
} from '@/features/players/actions'
import { getAdminPlayerProfilePath, getPlayerProfileSlug } from '@/features/players/navigation'
import {
  getPlayerFormSubmittedValues,
  playerProfileConflictError,
  playerProfileNameError,
  updatePlayerSchema,
} from '@/features/players/schemas'
import { requireAdmin } from '@/lib/auth'
import type { PlayerActionState } from '@/app/admin/players/new/actions'

export async function updatePlayerAction(
  playerId: string,
  profileQuery: string | null,
  _previousState: PlayerActionState,
  formData: FormData,
): Promise<PlayerActionState> {
  await requireAdmin()

  const values = getPlayerFormSubmittedValues(formData)
  const parsed = updatePlayerSchema.safeParse({
    ...Object.fromEntries(formData.entries()),
    id: playerId,
  })

  if (!parsed.success) {
    return {
      fieldErrors: parsed.error.flatten().fieldErrors,
      values,
    }
  }

  let updatedPlayer: Awaited<ReturnType<typeof updatePlayer>>
  let previousSlug: string

  try {
    const savedPlayer = await getPlayerProfileIdentity(playerId)
    if (!savedPlayer) return { formError: 'This player could not be found.', values }

    const slug = getPlayerProfileSlug(parsed.data.name, savedPlayer)
    if (!slug) return { fieldErrors: { name: [playerProfileNameError] }, values }

    previousSlug = savedPlayer.slug
    updatedPlayer = await updatePlayer({ ...parsed.data, slug })
  } catch (error) {
    if (isPlayerSlugConflict(error)) {
      return { fieldErrors: { name: [playerProfileConflictError] }, values }
    }

    console.error('Unable to update player', error)

    return {
      formError: 'Unable to save the player. Please try again.',
      values,
    }
  }

  revalidatePath('/')
  revalidatePath('/admin/players')
  for (const slug of new Set([previousSlug, updatedPlayer.slug])) {
    revalidatePath(`/players/${encodeURIComponent(slug)}`)
    revalidatePath(getAdminPlayerProfilePath(slug))
  }

  redirect(profileQuery === null ? '/admin/players' : getAdminPlayerProfilePath(updatedPlayer.slug, profileQuery))
}

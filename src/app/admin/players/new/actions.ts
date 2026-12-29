'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { createPlayer, isPlayerSlugConflict } from '@/features/players/actions'
import { getPlayerProfileSlug } from '@/features/players/navigation'
import {
  createPlayerSchema,
  getPlayerFormSubmittedValues,
  playerProfileConflictError,
  playerProfileNameError,
  type PlayerFields,
  type PlayerFormSubmittedValues,
} from '@/features/players/schemas'
import { requireAdmin } from '@/lib/auth'

export type PlayerActionState = {
  fieldErrors?: Partial<Record<keyof PlayerFields, string[]>>
  formError?: string
  values?: PlayerFormSubmittedValues
}

export async function createPlayerAction(
  _previousState: PlayerActionState,
  formData: FormData,
): Promise<PlayerActionState> {
  await requireAdmin()

  const values = getPlayerFormSubmittedValues(formData)
  const parsed = createPlayerSchema.safeParse(Object.fromEntries(formData.entries()))

  if (!parsed.success) {
    return {
      fieldErrors: parsed.error.flatten().fieldErrors,
      values,
    }
  }

  const slug = getPlayerProfileSlug(parsed.data.name)
  if (!slug) return { fieldErrors: { name: [playerProfileNameError] }, values }

  let createdPlayer: Awaited<ReturnType<typeof createPlayer>>

  try {
    createdPlayer = await createPlayer({ ...parsed.data, slug })
  } catch (error) {
    if (isPlayerSlugConflict(error)) {
      return { fieldErrors: { name: [playerProfileConflictError] }, values }
    }

    console.error('Unable to create player', error)

    return {
      formError: 'Unable to create the player. Please try again.',
      values,
    }
  }

  revalidatePath('/')
  revalidatePath('/admin/players')
  revalidatePath(`/players/${createdPlayer.slug}`)

  redirect('/admin/players')
}

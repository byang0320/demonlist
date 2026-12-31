'use server'

import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'

import { deletePlayer } from '@/features/players/actions'
import { getAdminPlayerProfilePath } from '@/features/players/navigation'
import { requireAdmin } from '@/lib/auth'

export async function deletePlayerAction(playerId: string) {
  await requireAdmin()
  if (typeof playerId !== 'string' || !playerId.trim()) return { error: 'Invalid player ID.' }

  let player: Awaited<ReturnType<typeof deletePlayer>>
  try {
    player = await deletePlayer(playerId)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2003', 'P2025'].includes(error.code)) {
      return { error: 'This player is no longer available to delete. Refresh the page to see the current list.' }
    }

    console.error('Unable to delete player', error)
    return { error: 'Unable to delete the player. Please try again.' }
  }

  const adminProfile = getAdminPlayerProfilePath(player.slug)
  revalidatePath('/')
  revalidatePath(`/players/${encodeURIComponent(player.slug)}`)
  revalidatePath('/admin/players')
  revalidatePath(adminProfile)
  revalidatePath(`${adminProfile}/edit`)
  revalidatePath('/admin/completions')
  revalidatePath('/admin/completions/new')

  return { error: null }
}

'use server'

import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'

import { deleteLevel, moveLevel, StaleLevelMoveError } from '@/features/levels/actions'
import { moveLevelSchema, type MoveLevelInput } from '@/features/levels/schemas'
import { requireAdmin } from '@/lib/auth'

export async function deleteLevelAction(levelId: string) {
  await requireAdmin()
  if (typeof levelId !== 'string' || !levelId.trim()) return { error: 'Invalid level ID.' }

  try {
    await deleteLevel(levelId)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2003', 'P2025'].includes(error.code)) {
      return { error: 'This level is no longer available to delete. Refresh the page to see the current list.' }
    }

    console.error('Unable to delete level', error)
    return { error: 'Unable to delete the level. Please try again.' }
  }

  revalidatePath('/')
  revalidatePath('/demonlist')
  revalidatePath('/levels/[slug]', 'page')
  revalidatePath('/players/[slug]', 'page')
  revalidatePath('/admin/demonlist')
  revalidatePath('/admin/levels/new')
  revalidatePath('/admin/levels/[slug]/edit', 'page')
  revalidatePath('/admin/players/[slug]', 'page')
  revalidatePath('/admin/completions')
  revalidatePath('/admin/completions/new')

  return { error: null }
}

export async function moveLevelAction(input: MoveLevelInput): Promise<'saved' | 'stale' | 'error'> {
  const parsed = moveLevelSchema.safeParse(input)

  if (!parsed.success) {
    return 'error'
  }

  try {
    await moveLevel(parsed.data)
  } catch (error) {
    if (
      error instanceof StaleLevelMoveError ||
      (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034')
    ) {
      revalidatePath('/admin/demonlist')
      return 'stale'
    }

    console.error('Unable to reorder level', error)
    return 'error'
  }

  revalidatePath('/admin/demonlist')
  revalidatePath('/demonlist')
  revalidatePath('/')
  revalidatePath('/levels/[slug]', 'page')
  revalidatePath('/admin/levels/[slug]/edit', 'page')
  return 'saved'
}

'use server'

import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'

import { moveLevel, StaleLevelMoveError } from '@/features/levels/actions'
import { moveLevelSchema, type MoveLevelInput } from '@/features/levels/schemas'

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

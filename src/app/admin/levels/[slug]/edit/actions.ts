'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { getLevelSaveFieldErrors, updateLevel } from '@/features/levels/actions'
import { getAdminDemonlistPath } from '@/features/levels/navigation'
import { getLevelFormSubmittedValues, updateLevelSchema } from '@/features/levels/schemas'
import { requireAdmin } from '@/lib/auth'
import type { LevelActionState } from '@/app/admin/levels/new/actions'

export async function updateLevelAction(
  levelId: string,
  _previousState: LevelActionState,
  formData: FormData,
): Promise<LevelActionState> {
  await requireAdmin()

  const values = getLevelFormSubmittedValues(formData)
  const parsed = updateLevelSchema.safeParse({
    ...Object.fromEntries(formData.entries()),
    id: levelId,
  })

  if (!parsed.success) {
    return {
      fieldErrors: parsed.error.flatten().fieldErrors,
      values,
    }
  }

  let updatedLevel: Awaited<ReturnType<typeof updateLevel>>

  try {
    updatedLevel = await updateLevel(parsed.data)
  } catch (error) {
    const fieldErrors = getLevelSaveFieldErrors(error)
    if (fieldErrors) return { fieldErrors, values }

    console.error('Unable to update level', error)
    return {
      formError: 'Unable to save the level. Please try again.',
      values,
    }
  }

  revalidatePath('/')
  revalidatePath('/demonlist')
  revalidatePath(`/levels/${updatedLevel.slug}`)
  if (updatedLevel.previousSlug !== updatedLevel.slug) {
    revalidatePath(`/levels/${updatedLevel.previousSlug}`)
  }
  revalidatePath('/admin/demonlist')

  redirect(getAdminDemonlistPath(parsed.data.type))
}

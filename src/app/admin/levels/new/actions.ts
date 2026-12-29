'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import { createLevel, getLevelSaveFieldErrors } from '@/features/levels/actions'
import { getAdminDemonlistPath } from '@/features/levels/navigation'
import {
  createLevelSchema,
  getLevelFormSubmittedValues,
  type CreateLevelInput,
  type LevelFormSubmittedValues,
} from '@/features/levels/schemas'
import { requireAdmin } from '@/lib/auth'

export type LevelActionState = {
  fieldErrors?: Partial<Record<keyof CreateLevelInput, string[]>>
  formError?: string
  values?: LevelFormSubmittedValues
}

export type CreateLevelActionState = LevelActionState

export async function createLevelAction(
  _previousState: LevelActionState,
  formData: FormData,
): Promise<LevelActionState> {
  await requireAdmin()

  const values = getLevelFormSubmittedValues(formData)
  const parsed = createLevelSchema.safeParse(Object.fromEntries(formData.entries()))

  if (!parsed.success) {
    return {
      fieldErrors: parsed.error.flatten().fieldErrors,
      values,
    }
  }

  try {
    await createLevel(parsed.data)
  } catch (error) {
    const fieldErrors = getLevelSaveFieldErrors(error)
    if (fieldErrors) return { fieldErrors, values }

    console.error('Unable to create level', error)
    return {
      formError: 'Unable to create the level. Please try again.',
      values,
    }
  }

  revalidatePath('/')
  revalidatePath('/demonlist')
  revalidatePath('/admin/demonlist')

  redirect(getAdminDemonlistPath(parsed.data.type))
}

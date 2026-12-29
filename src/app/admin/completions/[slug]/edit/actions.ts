'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import {
  COMPLETION_DUPLICATE_ERROR,
  COMPLETION_REFERENCE_ERROR,
  updateCompletion,
} from '@/features/completions/actions'
import { getAdminCompletionsPath, type CompletionListFilters } from '@/features/completions/navigation'
import {
  getCompletionFormSubmittedValues,
  updateCompletionSchema,
} from '@/features/completions/schemas'
import { getAdminPlayerProfilePath } from '@/features/players/navigation'
import { requireAdmin } from '@/lib/auth'
import type { DateFormat } from '@/lib/date-formats'
import type { CompletionActionState } from '@/app/admin/completions/new/actions'

export async function updateCompletionAction(
  completionId: string,
  dateFormat: DateFormat,
  profileQuery: string | null,
  listFilters: CompletionListFilters,
  _previousState: CompletionActionState,
  formData: FormData,
): Promise<CompletionActionState> {
  await requireAdmin()

  const values = getCompletionFormSubmittedValues(formData)
  const parsed = updateCompletionSchema(dateFormat).safeParse({
    ...Object.fromEntries(formData.entries()),
    id: completionId,
  })

  if (!parsed.success) {
    return {
      fieldErrors: parsed.error.flatten().fieldErrors,
      values,
      dateFormat,
    }
  }

  let updatedCompletion: Awaited<ReturnType<typeof updateCompletion>>

  try {
    updatedCompletion = await updateCompletion(parsed.data)
  } catch (error) {
    console.error('Unable to update completion', error)

    return {
      formError:
        error instanceof Error &&
        [COMPLETION_DUPLICATE_ERROR, COMPLETION_REFERENCE_ERROR, 'Completion not found.'].includes(error.message)
          ? error.message
          : 'Unable to save the completion. Please try again.',
      values,
      dateFormat,
    }
  }

  revalidatePath('/')
  revalidatePath('/admin')
  revalidatePath('/admin/completions')
  revalidatePath(getAdminPlayerProfilePath(updatedCompletion.player.slug))
  revalidatePath('/demonlist')

  redirect(
    profileQuery === null
      ? getAdminCompletionsPath(listFilters)
      : getAdminPlayerProfilePath(updatedCompletion.player.slug, profileQuery),
  )
}

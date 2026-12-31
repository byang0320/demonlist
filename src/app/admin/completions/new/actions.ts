'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'

import {
  COMPLETION_DUPLICATE_ERROR,
  COMPLETION_REFERENCE_ERROR,
  createCompletion,
} from '@/features/completions/actions'
import {
  addCompletionSchema,
  getCompletionFormSubmittedValues,
  type AddCompletionInput,
  type CompletionFormSubmittedValues,
} from '@/features/completions/schemas'
import { requireAdmin } from '@/lib/auth'
import type { DateFormat } from '@/lib/date-formats'

export type CompletionActionState = {
  fieldErrors?: Partial<Record<keyof AddCompletionInput, string[]>>
  formError?: string
  values?: CompletionFormSubmittedValues
  dateFormat?: DateFormat
}

export async function createCompletionAction(
  dateFormat: DateFormat,
  _previousState: CompletionActionState,
  formData: FormData,
): Promise<CompletionActionState> {
  await requireAdmin()

  const values = getCompletionFormSubmittedValues(formData)
  const parsed = addCompletionSchema(dateFormat).safeParse(Object.fromEntries(formData.entries()))

  if (!parsed.success) {
    return {
      fieldErrors: parsed.error.flatten().fieldErrors,
      values,
      dateFormat,
    }
  }

  try {
    await createCompletion(parsed.data)
  } catch (error) {
    console.error('Unable to create completion', error)

    return {
      formError:
        error instanceof Error &&
        [COMPLETION_DUPLICATE_ERROR, COMPLETION_REFERENCE_ERROR].includes(error.message)
          ? error.message
          : 'Unable to create the completion. Please try again.',
      values,
      dateFormat,
    }
  }

  revalidatePath('/')
  revalidatePath('/admin')
  revalidatePath('/admin/completions')
  revalidatePath('/admin/demonlist')
  revalidatePath('/admin/players')
  revalidatePath('/demonlist')

  redirect('/admin/completions')
}

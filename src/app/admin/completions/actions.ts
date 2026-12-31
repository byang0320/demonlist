'use server'

import { revalidatePath } from 'next/cache'

import { deleteCompletion } from '@/features/completions/actions'
import { requireAdmin } from '@/lib/auth'

export async function deleteCompletionAction(completionId: string) {
  await requireAdmin()

  try {
    await deleteCompletion(completionId)
  } catch (error) {
    if (error instanceof Error && error.message === 'Completion not found.') {
      return { error: 'This completion has already been removed. Refresh the page to see the current list.' }
    }

    console.error('Unable to delete completion', error)
    return { error: 'Unable to delete the completion. Please try again.' }
  }

  revalidatePath('/')
  revalidatePath('/admin')
  revalidatePath('/admin/completions')
  revalidatePath('/admin/demonlist')
  revalidatePath('/admin/players')
  revalidatePath('/demonlist')

  return { error: null }
}

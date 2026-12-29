'use client'

import { useId, useRef, useState, useTransition } from 'react'

import { deleteCompletionAction } from '@/app/admin/completions/actions'
import { Dialog, showDialog } from '@/components/dialog'
import { ProcessingLabel } from '@/components/processing-label'

export default function DeleteCompletionButton({
  completionId,
  levelName,
  playerName,
}: {
  completionId: string
  levelName: string
  playerName: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const submitting = useRef(false)
  const id = useId()
  const [error, setError] = useState<string | null>(null)
  const [pending, startDelete] = useTransition()

  function confirmDelete() {
    if (submitting.current) return
    submitting.current = true
    setError(null)
    const row = dialog.current?.closest('.admin-record-row')
    const nearby = (row?.nextElementSibling ?? row?.previousElementSibling)?.querySelector<HTMLAnchorElement>('.admin-record-link')

    startDelete(async () => {
      try {
        const result = await deleteCompletionAction(completionId)
        if (result.error) {
          setError(result.error)
          return
        }

        dialog.current?.close()
        const focusTarget = nearby?.isConnected ? nearby : document.getElementById('admin-completions-heading')
        focusTarget?.focus({ preventScroll: true })
      } catch {
        setError('Unable to delete the completion. Please try again.')
      } finally {
        submitting.current = false
      }
    })
  }

  return (
    <>
      <button
        type="button"
        className="admin-delete-button"
        aria-label={`Delete ${playerName}'s completion of ${levelName}`}
        aria-haspopup="dialog"
        onClick={(event) => {
          setError(null)
          event.currentTarget.focus({ preventScroll: true })
          showDialog(dialog.current)
        }}
      >
        Delete
      </button>

      <Dialog dialogRef={dialog} titleId={`${id}-title`} descriptionId={`${id}-detail`} busy={pending}>
        <h2 id={`${id}-title`} className="admin-confirmation-title">Delete Completion?</h2>
        <p id={`${id}-detail`} className="admin-confirmation-detail">
          <strong>{levelName}</strong> completed by <strong>{playerName}</strong>
        </p>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="confirmation-actions">
          <button
            type="button"
            className="admin-confirmation-cancel"
            data-dialog-initial-focus
            disabled={pending}
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
          <button type="button" className="admin-confirmation-delete" disabled={pending} onClick={confirmDelete}>
            {pending ? <ProcessingLabel>Deleting</ProcessingLabel> : 'Delete Completion'}
          </button>
        </div>
      </Dialog>
    </>
  )
}

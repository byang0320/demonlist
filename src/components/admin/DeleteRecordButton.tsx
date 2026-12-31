'use client'

import { useId, useRef, useState, useTransition, type ReactNode } from 'react'

import { Dialog, showDialog } from '@/components/dialog'
import { ProcessingLabel } from '@/components/processing-label'

export default function DeleteRecordButton({
  recordId,
  recordType,
  label,
  deleteAction,
  children,
}: {
  recordId: string
  recordType: 'Completion' | 'Level' | 'Player'
  label: string
  deleteAction: (id: string) => Promise<{ error: string | null }>
  children: ReactNode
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
    const row = dialog.current?.closest('li')
    const nearby = (row?.nextElementSibling ?? row?.previousElementSibling)?.querySelector<HTMLAnchorElement>('a[href]')
    const heading = dialog.current?.closest('main')?.querySelector('h1')

    startDelete(async () => {
      try {
        const result = await deleteAction(recordId)
        if (result.error) {
          setError(result.error)
          return
        }

        dialog.current?.close()
        const focusTarget = nearby?.isConnected ? nearby : heading
        focusTarget?.focus({ preventScroll: true })
      } catch {
        setError(`Unable to delete the ${recordType.toLowerCase()}. Please try again.`)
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
        aria-label={label}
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
        <h2 id={`${id}-title`} className="admin-confirmation-title">Delete {recordType}?</h2>
        <div id={`${id}-detail`}>
          <p className="admin-confirmation-detail">{children}</p>
          {recordType === 'Level' && (
            <p className="form-hint">Levels currently placed below this rank will move up by one.</p>
          )}
        </div>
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
            {pending ? <ProcessingLabel>Deleting</ProcessingLabel> : `Delete ${recordType}`}
          </button>
        </div>
      </Dialog>
    </>
  )
}

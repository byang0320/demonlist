'use client'

import { useActionState, useEffect, useRef, useState } from 'react'

import { ProcessingLabel } from '@/components/processing-label'
import { saveAdminNotesAction } from '@/features/admin/actions'

type NotesSaveState = {
  savedDraft: string
  failure?: { draft: string; message: string }
}

async function saveDraft(previous: NotesSaveState, formData: FormData): Promise<NotesSaveState> {
  const draft = formData.get('notes')
  if (typeof draft !== 'string' || draft === previous.savedDraft) return previous

  const result = await saveAdminNotesAction({}, formData).catch(() => null)
  if (result?.saved) return { savedDraft: draft }

  return {
    savedDraft: previous.savedDraft,
    failure: { draft, message: result?.error ?? 'Unable to save the notes. Please try again.' },
  }
}

export default function AdminNotes({ initialNotes }: { initialNotes: string }) {
  const [notes, setNotes] = useState(initialNotes)
  const formRef = useRef<HTMLFormElement>(null)
  const submitting = useRef(false)
  const leaveWarningRef = useRef(false)
  const [state, formAction, pending] = useActionState<NotesSaveState, FormData>(
    async (previous, formData) => {
      try {
        return await saveDraft(previous, formData)
      } finally {
        submitting.current = false
      }
    },
    { savedDraft: initialNotes },
  )
  const dirty = notes !== state.savedDraft
  const saveError = state.failure?.draft === notes ? state.failure.message : undefined

  useEffect(() => {
    if (pending || !dirty || saveError) {
      return
    }

    const timeout = window.setTimeout(() => {
      formRef.current?.requestSubmit()
    }, 1500)

    return () => window.clearTimeout(timeout)
  }, [notes, pending, dirty, saveError])

  useEffect(() => {
    leaveWarningRef.current = pending || dirty
  }, [dirty, pending])

  useEffect(() => {
    const warningMessage = 'Your team notes have unsaved changes. Leave this page?'

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!leaveWarningRef.current) {
        return
      }

      event.preventDefault()
      event.returnValue = ''
    }

    const handleNavigationClick = (event: MouseEvent) => {
      if (
        !leaveWarningRef.current
        || event.defaultPrevented
        || event.button !== 0
        || event.metaKey
        || event.ctrlKey
        || event.shiftKey
        || event.altKey
      ) {
        return
      }

      const target = event.target
      if (!(target instanceof Element) || target.closest('[data-site-preferences]')) {
        return
      }

      const link = target.closest('a[href]') as HTMLAnchorElement | null
      const button = target.closest('button') as HTMLButtonElement | null
      const isExternalButton = button && button.form !== formRef.current

      if (
        (!link && !isExternalButton)
        || link?.target
        || link?.hasAttribute('download')
        || link?.getAttribute('href')?.startsWith('#')
      ) {
        return
      }

      if (!window.confirm(warningMessage)) {
        event.preventDefault()
      }
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    document.addEventListener('click', handleNavigationClick, true)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      document.removeEventListener('click', handleNavigationClick, true)
    }
  }, [])

  const statusMessage = pending
    ? <ProcessingLabel>Saving</ProcessingLabel>
    : saveError ?? (dirty ? <ProcessingLabel>Unsaved changes! Please wait</ProcessingLabel> : 'Saved!')
  const statusClassName = pending
    ? 'admin-notes-status-saving'
    : saveError ? 'admin-notes-status-unsaved'
    : dirty ? 'admin-notes-status-dirty' : 'admin-notes-status-saved'

  return (
    <form
      ref={formRef}
      action={formAction}
      className="admin-notes-panel"
      onSubmit={(event) => {
        if (submitting.current || pending || !dirty) {
          event.preventDefault()
          return
        }

        submitting.current = true
      }}
    >
      <textarea
        name="notes"
        className="form-input form-textarea mt-0"
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        aria-label="Team Notes"
      />
      <div className="admin-notes-actions">
        <p
          className={`admin-notes-status ${statusClassName}`}
          role={saveError && !pending ? 'alert' : 'status'}
          aria-live="polite"
        >
          {statusMessage}
        </p>
        {saveError && (
          <button type="submit" className="admin-action-link disabled:opacity-60" disabled={pending}>
            {pending ? <ProcessingLabel>Retrying</ProcessingLabel> : 'Retry'}
          </button>
        )}
      </div>
    </form>
  )
}

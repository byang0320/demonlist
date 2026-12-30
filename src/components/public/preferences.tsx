'use client'

import { createContext, useContext, useId, useRef, useState, useTransition, type FormEvent } from 'react'

import { savePreferences } from '@/app/preferences-actions'
import { Dialog, showDialog } from '@/components/dialog'
import { ProcessingLabel } from '@/components/processing-label'
import { RequiredFieldMark, RequiredFieldsHint } from '@/components/required-fields'
import { SelectDropdown } from '@/components/select-dropdown'
import { backgroundPatterns, defaultBackgroundPattern } from '@/lib/background-patterns'
import { dateFormats, defaultDateFormat, formatDate } from '@/lib/date-formats'
import type { SitePreferences } from '@/lib/site-preferences'

const PreferencesContext = createContext<SitePreferences>({
  dateFormat: defaultDateFormat,
  backgroundPattern: defaultBackgroundPattern,
})
const exampleDate = new Date('2026-01-23T00:00:00Z')
export const PreferencesProvider = PreferencesContext.Provider

export function useDateFormat() {
  return useContext(PreferencesContext).dateFormat
}

export function PreferencesButton() {
  const { dateFormat, backgroundPattern } = useContext(PreferencesContext)
  const id = useId()
  const backgroundId = `${id}-background-pattern`
  const dialog = useRef<HTMLDialogElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const submitting = useRef(false)
  const [error, setError] = useState(false)
  const [pending, startSave] = useTransition()
  const [draftBackground, setDraftBackground] = useState(backgroundPattern)

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return

    submitting.current = true
    setError(false)
    const data = new FormData(event.currentTarget)

    startSave(async () => {
      try {
        if (await savePreferences(data)) dialog.current?.close()
        else setError(true)
      } catch {
        setError(true)
      } finally {
        submitting.current = false
      }
    })
  }

  return (
    <>
      <button type="button" className="site-utility-button" aria-haspopup="dialog" data-site-preferences onClick={(event) => {
        form.current?.reset()
        setDraftBackground(backgroundPattern)
        setError(false)
        event.currentTarget.focus({ preventScroll: true })
        showDialog(dialog.current)
      }}>
        Preferences
      </button>
      <Dialog dialogRef={dialog} className="preferences-dialog" titleId={id} busy={pending} sitePreferences>
        <header className="mb-4">
          <h2 id={id} className="preferences-title">Preferences</h2>
          <RequiredFieldsHint />
        </header>
        <form ref={form} onSubmit={save}>
          <fieldset className="preferences-formats" key={dateFormat} disabled={pending}>
            <legend>Date Format&nbsp;<RequiredFieldMark /></legend>
            {dateFormats.map((format) => (
              <label key={format}>
                <input type="radio" name="dateFormat" value={format} required defaultChecked={format === dateFormat} data-dialog-initial-focus={format === dateFormat || undefined} />
                {formatDate(exampleDate, format)}
              </label>
            ))}
          </fieldset>
          <div className="mt-4">
            <label className="form-label" htmlFor={backgroundId}>Background Pattern&nbsp;<RequiredFieldMark /></label>
            <SelectDropdown
              id={backgroundId}
              name="backgroundPattern"
              label="Background Pattern"
              className="form-input font-normal"
              options={backgroundPatterns}
              placement="below"
              value={draftBackground}
              onChange={setDraftBackground}
              disabled={pending}
              required
            />
          </div>
          {error && <p className="form-error" role="alert">Unable to save your preferences. Please try again.</p>}
          <div className="modal-actions">
            <button type="button" className="preferences-cancel" onClick={() => dialog.current?.close()} disabled={pending}>Cancel</button>
            <button type="submit" className="preferences-save" disabled={pending}>
              {pending ? <ProcessingLabel>Saving</ProcessingLabel> : 'Save'}
            </button>
          </div>
        </form>
      </Dialog>
    </>
  )
}

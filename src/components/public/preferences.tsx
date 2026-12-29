'use client'

import { createContext, useContext, useId, useRef, useState, useTransition, type FormEvent } from 'react'

import { saveDateFormat } from '@/app/preferences-actions'
import { Dialog, showDialog } from '@/components/dialog'
import { ProcessingLabel } from '@/components/processing-label'
import { RequiredFieldMark, RequiredFieldsHint } from '@/components/required-fields'
import { dateFormats, defaultDateFormat, formatDate, type DateFormat } from '@/lib/date-formats'

const DateFormatContext = createContext<DateFormat>(defaultDateFormat)
const exampleDate = new Date('2026-01-23T00:00:00Z')
export const DateFormatProvider = DateFormatContext.Provider

export function useDateFormat() {
  return useContext(DateFormatContext)
}

export function PreferencesButton() {
  const dateFormat = useDateFormat()
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const submitting = useRef(false)
  const [error, setError] = useState(false)
  const [pending, startSave] = useTransition()

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting.current) return

    submitting.current = true
    setError(false)
    const data = new FormData(event.currentTarget)

    startSave(async () => {
      try {
        if (await saveDateFormat(data)) dialog.current?.close()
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
        setError(false)
        event.currentTarget.focus({ preventScroll: true })
        showDialog(dialog.current)
      }}>
        Preferences
      </button>
      <Dialog dialogRef={dialog} className="preferences-dialog" titleId={id} busy={pending} sitePreferences>
        <h2 id={id} className="preferences-title">Preferences</h2>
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
          <RequiredFieldsHint />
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

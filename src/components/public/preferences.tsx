'use client'

import { createContext, useContext, useRef } from 'react'
import { useFormStatus } from 'react-dom'

import { saveDateFormat } from '@/app/preferences-actions'
import { dateFormats, defaultDateFormat, type DateFormat } from '@/lib/date-formats'

const DateFormatContext = createContext<DateFormat>(defaultDateFormat)
export const DateFormatProvider = DateFormatContext.Provider

export function useDateFormat() {
  return useContext(DateFormatContext)
}

function PreferencesActions({ close }: { close: () => void }) {
  const { pending } = useFormStatus()

  return (
    <div className="preferences-actions">
      <button type="button" className="preferences-cancel" onClick={close} disabled={pending}>Cancel</button>
      <button type="submit" className="preferences-save" disabled={pending}>{pending ? 'Saving…' : 'Save'}</button>
    </div>
  )
}

export function PreferencesButton() {
  const dateFormat = useDateFormat()
  const dialog = useRef<HTMLDialogElement>(null)
  const form = useRef<HTMLFormElement>(null)

  return (
    <>
      <button type="button" className="feedback-faint-link" aria-haspopup="dialog" data-site-preferences onClick={() => {
        form.current?.reset()
        dialog.current?.showModal()
      }}>
        Preferences
      </button>
      <dialog className="preferences-dialog" aria-labelledby="preferences-title" data-site-preferences ref={dialog}>
        <h2 id="preferences-title" className="preferences-title">Preferences</h2>
        <form ref={form} action={async (formData) => {
          await saveDateFormat(formData)
          dialog.current?.close()
        }}>
          <fieldset className="preferences-formats" key={dateFormat}>
            <legend>Date format</legend>
            {dateFormats.map((format) => (
              <label key={format}>
                <input type="radio" name="dateFormat" value={format} defaultChecked={format === dateFormat} />
                {format}
              </label>
            ))}
          </fieldset>
          <PreferencesActions close={() => dialog.current?.close()} />
        </form>
      </dialog>
    </>
  )
}

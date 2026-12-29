'use client'

import Link from 'next/link'
import { startTransition, useActionState, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'

import type { CompletionActionState } from '@/app/admin/completions/new/actions'
import { FormErrorSummary, FormField, inputProps } from '@/components/admin/form-fields'
import { SearchDropdown } from '@/components/admin/SearchDropdown'
import { useFormFieldValidation, type FormFieldState } from '@/components/admin/form-validation'
import { Dialog, showDialog } from '@/components/dialog'
import { ProcessingLabel } from '@/components/processing-label'
import { RequiredFieldsHint } from '@/components/required-fields'
import { addDateInputSeparators, formatDate, getAmbiguousDate, invalidDateMessage, parseDate, type DateFormat } from '@/lib/date-formats'

type LevelOption = {
  id: string
  name: string
  publishedBy: string
}

type PlayerOption = {
  id: string
  name: string
}

type CompletionFormAction = (
  previousState: CompletionActionState,
  formData: FormData,
) => Promise<CompletionActionState>

type CompletionFieldName = keyof NonNullable<CompletionActionState['fieldErrors']>

type DateDraft = { value: string; format: DateFormat; confirmed: boolean }
type DateConfirmation = { input: string; date: Date; alternative: Date }

export type CompletionFormValues = {
  levelId: string
  playerId: string
  levelLabel: string
  playerLabel: string
  times: string
  completedAt: Date | null
  videoUrl: string
  notes: string
}

const longDate = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

function CompletionDateField({
  dateFormat,
  draft,
  initialDate,
  submittedDate,
  submittedFormat,
  field,
  onDateChange,
  setError,
}: {
  dateFormat: DateFormat
  draft: DateDraft | null
  initialDate?: Date | null
  submittedDate?: string
  submittedFormat?: DateFormat
  field: FormFieldState
  onDateChange: (value: string, confirmed?: boolean) => void
  setError: (error?: string) => void
}) {
  const hintId = `${field.id}-hint`
  const dateInput = useRef<HTMLInputElement>(null)
  const nextCaret = useRef<number | null>(null)
  const calendar = useRef<HTMLInputElement>(null)
  const original = draft ?? (submittedDate !== undefined && submittedFormat
    ? { value: submittedDate, format: submittedFormat }
    : null)
  const originalDate = original ? parseDate(original.value, original.format) : initialDate
  const value = original && (original.format === dateFormat || originalDate === undefined)
    ? original.value
    : originalDate ? formatDate(originalDate, dateFormat) : ''
  const date = parseDate(value, dateFormat)
  const dateField = date === undefined ? field : { id: field.id }

  useLayoutEffect(() => {
    if (nextCaret.current !== null) {
      dateInput.current?.setSelectionRange(nextCaret.current, nextCaret.current)
      nextCaret.current = null
    }
  })

  function handleDateChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget.value
    const caret = event.currentTarget.selectionStart ?? input.length
    const { inputType, data } = event.nativeEvent as InputEvent

    // When a single-character delete lands on a separator, remove the adjacent digit too.
    if ((inputType === 'deleteContentBackward' || inputType === 'deleteContentForward')
      && value === `${input.slice(0, caret)}/${input.slice(caret)}`) {
      if (inputType === 'deleteContentBackward') {
        const before = input.slice(0, Math.max(0, caret - 1))
        const after = input.slice(caret)
        nextCaret.current = before.length
        onDateChange(after ? `${before}/${after}` : before.replace(/\/+$/, ''))
      } else {
        nextCaret.current = caret
        onDateChange(`${value.slice(0, caret + 1)}${value.slice(caret + 2)}`.replace(/\/+$/, ''))
      }
      return
    }

    if (caret !== input.length) {
      onDateChange(input)
    } else if (inputType?.startsWith('delete')) {
      onDateChange(input.replace(/\/+$/, ''))
    } else if (data === '/' && input.endsWith('//')) {
      onDateChange(input.slice(0, -1))
    } else {
      onDateChange(addDateInputSeparators(input, dateFormat))
    }
  }

  return (
    <FormField field={dateField} label="Original Completion Date">
      <div className="form-date-control">
        <input
          {...inputProps(dateField, 'form-date-input', hintId)}
          ref={dateInput}
          autoComplete="off"
          name="completedAt"
          type="text"
          inputMode="numeric"
          placeholder={dateFormat}
          value={value}
          onChange={handleDateChange}
          onBlur={() => setError(date === undefined ? invalidDateMessage(dateFormat) : undefined)}
        />
        <button type="button" className="form-date-picker" onClick={() => {
          const input = calendar.current
          if (input?.showPicker) input.showPicker()
          else input?.click()
        }}>
          Calendar
        </button>
        <input
          ref={calendar}
          type="date"
          min="0001-01-01"
          max="9999-12-31"
          tabIndex={-1}
          aria-hidden="true"
          className="form-native-calendar"
          value={date?.toISOString().slice(0, 10) ?? ''}
          onChange={(event) => {
            const selected = event.currentTarget.valueAsDate
            onDateChange(selected ? formatDate(selected, dateFormat) : '', true)
          }}
        />
      </div>
      <p id={hintId} className="form-hint">{dateFormat}</p>
    </FormField>
  )
}

export default function CompletionForm({
  levels,
  players,
  action,
  dateFormat,
  initialValues,
  submitLabel = 'Add Completion',
  pendingLabel = 'Adding Completion',
  readOnlySelections = false,
}: {
  levels: LevelOption[]
  players: PlayerOption[]
  action: CompletionFormAction
  dateFormat: DateFormat
  initialValues?: CompletionFormValues
  submitLabel?: string
  pendingLabel?: string
  readOnlySelections?: boolean
}) {
  const [state, formAction, pending] = useActionState(action, {})
  const submittedValues = state.values
  const formRef = useRef<HTMLFormElement>(null)
  const dateDialog = useRef<HTMLDialogElement>(null)
  const dateSubmitting = useRef(false)
  const dateDialogId = useId()
  const [dateDraft, setDateDraft] = useState<DateDraft | null>(null)
  const [dateConfirmation, setDateConfirmation] = useState<DateConfirmation | null>(null)
  const [levelId, setLevelId] = useState(initialValues?.levelId ?? '')
  const [playerId, setPlayerId] = useState(initialValues?.playerId ?? '')
  const { fieldId, getField, setFieldError, validateField } = useFormFieldValidation<CompletionFieldName>(state.fieldErrors)
  const fields = {
    levelId: getField('levelId'),
    playerId: getField('playerId'),
    completedAt: getField('completedAt'),
    times: getField('times'),
    videoUrl: getField('videoUrl'),
    notes: getField('notes'),
  }

  const levelById = useMemo(() => new Map(levels.map((level) => [level.id, level])), [levels])
  const playerById = useMemo(() => new Map(players.map((player) => [player.id, player])), [players])

  const levelLabel = (id: string) => {
    const level = levelById.get(id)
    return level ? `${level.name} by ${level.publishedBy}` : id === initialValues?.levelId ? initialValues.levelLabel : ''
  }
  const playerLabel = (id: string) => playerById.get(id)?.name ?? (id === initialValues?.playerId ? initialValues.playerLabel : '')

  useEffect(() => {
    if (dateConfirmation) showDialog(dateDialog.current)
  }, [dateConfirmation])

  useEffect(() => {
    if (!pending) dateSubmitting.current = false
  }, [pending, state])

  function updateDate(value: string, confirmed = false) {
    setDateDraft({ value, format: dateFormat, confirmed })
    setFieldError('completedAt')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (pending || dateSubmitting.current) {
      event.preventDefault()
      return
    }

    if (dateDraft?.confirmed) return

    const value = new FormData(event.currentTarget).get('completedAt')
    if (typeof value !== 'string') return

    const confirmation = getAmbiguousDate(value, dateFormat)
    if (!confirmation) return

    const initialDate = initialValues?.completedAt
    if (initialDate && formatDate(initialDate, dateFormat) === formatDate(confirmation.date, dateFormat)) return

    event.preventDefault()
    setDateConfirmation({ input: value, ...confirmation })
  }

  function submitConfirmedDate(date: Date) {
    if (!formRef.current || pending || dateSubmitting.current) return

    dateSubmitting.current = true
    const value = formatDate(date, dateFormat)
    const formData = new FormData(formRef.current)
    formData.set('completedAt', value)
    updateDate(value, true)
    dateDialog.current?.close()
    startTransition(() => formAction(formData))
  }

  function editCompletionDate() {
    dateDialog.current?.close()
    document.getElementById(fields.completedAt.id)?.focus()
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      autoComplete="off"
      className="form-layout"
      noValidate
    >
      <FormErrorSummary
        result={state}
        inlineErrorForm={formRef}
        fieldId={(name) => (readOnlySelections && (name === 'levelId' || name === 'playerId')) || !(name in fields)
          ? undefined : fieldId(name)}
      />

      <section className="form-section">
        <div>
          <h2 className="form-section-title">Completion Record</h2>
          <p className="form-intro">
            Did you beat a level? Congratulations! Submit your record here so that it appears on both your profile and the level.
          </p>
          <p className="form-hint-leading">
            Before doing so, make sure that both the level you beat and your player profile have already been created.{' '}
            <Link className="form-hint-link" href="/admin/levels/new" prefetch={false}>Create New Level</Link>{' '}
            <span>(if you are the first person to beat it)</span>{' '}
            <Link className="form-hint-link" href="/admin/players/new" prefetch={false}>Create New Player</Link>{' '}
            <span>(if you have not created your Stream VC profile yet)</span>
          </p>
          <RequiredFieldsHint />
        </div>

        <div className="form-grid">
          <SearchDropdown
            label="Level"
            field={fields.levelId}
            name="levelId"
            options={levels}
            value={levelId}
            onSelect={setLevelId}
            onValidate={(id) => setFieldError('levelId', id ? undefined : 'Level is required')}
            required
            readOnly={readOnlySelections}
            renderOption={(level) => (
              <><span className="form-option-name">{level.name}</span><span className="form-option-detail">by {level.publishedBy}</span></>
            )}
            getLabel={levelLabel}
            emptyAction={<Link className="form-hint-link" href="/admin/levels/new" prefetch={false}>Add Level</Link>}
          />
          <SearchDropdown
            label="Player"
            field={fields.playerId}
            name="playerId"
            options={players}
            value={playerId}
            onSelect={setPlayerId}
            onValidate={(id) => setFieldError('playerId', id ? undefined : 'Player is required')}
            required
            readOnly={readOnlySelections}
            renderOption={(player) => player.name}
            getLabel={playerLabel}
            emptyAction={<Link className="form-hint-link" href="/admin/players/new" prefetch={false}>Add Player</Link>}
          />
        </div>

        <div className="form-grid">
          <CompletionDateField
            dateFormat={dateFormat}
            draft={dateDraft}
            initialDate={initialValues?.completedAt}
            submittedDate={submittedValues?.completedAt}
            submittedFormat={state.dateFormat}
            field={fields.completedAt}
            onDateChange={updateDate}
            setError={(error) => setFieldError('completedAt', error)}
          />
          <FormField key={submittedValues?.times} field={fields.times} label="How many times did you beat this?" required>
            <input
              autoComplete="off"
              {...inputProps(fields.times, undefined, `${fields.times.id}-hint`)}
              name="times"
              type="number"
              min="1"
              step="1"
              required
              defaultValue={submittedValues?.times ?? initialValues?.times ?? '1'}
              onBlur={(event) => validateField('times', event.currentTarget, 'Times')}
            />
            <p id={`${fields.times.id}-hint`} className="form-hint">Enter 1 for a single completion. This box is for people such as Star who have completed Reverie upwards of 100 times.</p>
          </FormField>
        </div>

        <FormField key={`video-${submittedValues?.videoUrl}`} field={fields.videoUrl} label="Video URL">
          <input
            autoComplete="off"
            {...inputProps(fields.videoUrl)}
            name="videoUrl"
            type="url"
            defaultValue={submittedValues?.videoUrl ?? initialValues?.videoUrl ?? ''}
            placeholder="Paste a video link..."
            onBlur={(event) => validateField('videoUrl', event.currentTarget, 'Video URL')}
          />
        </FormField>

        <FormField key={`notes-${submittedValues?.notes}`} field={fields.notes} label="Private Notes">
          <textarea
            autoComplete="off"
            {...inputProps(fields.notes, 'form-textarea-small')}
            name="notes"
            maxLength={2000}
            defaultValue={submittedValues?.notes ?? initialValues?.notes ?? ''}
            placeholder="Leave some notes about this completion that will be only visible to other admins..."
            onBlur={(event) => validateField('notes', event.currentTarget, 'Notes')}
          />
        </FormField>
      </section>

      <div className="form-actions">
        <button
          className="form-submit"
          type="submit"
          disabled={pending}
        >
          {pending ? <ProcessingLabel>{pendingLabel}</ProcessingLabel> : submitLabel}
        </button>
      </div>

      <Dialog
        dialogRef={dateDialog}
        titleId={`${dateDialogId}-title`}
        descriptionId={`${dateDialogId}-description`}
        className="completion-date-dialog"
        busy={pending}
        onClose={() => setDateConfirmation(null)}
      >
        {dateConfirmation && (
          <>
            <h2 id={`${dateDialogId}-title`} className="admin-confirmation-title">Confirm Completion Date</h2>
            <p id={`${dateDialogId}-description`} className="admin-confirmation-detail">
              The original completion date you entered, <strong className="whitespace-pre-wrap">{dateConfirmation.input}</strong>, is ambiguous. Did you mean:{' '}
              <strong>{longDate.format(dateConfirmation.date)}</strong>?
            </p>
            <div className="confirmation-actions">
              <button type="button" className="admin-confirmation-cancel" data-dialog-initial-focus onClick={editCompletionDate}>
                Edit Date
              </button>
              <button type="button" className="admin-confirmation-cancel" onClick={() => submitConfirmedDate(dateConfirmation.alternative)}>
                No, I meant {longDate.format(dateConfirmation.alternative)}
              </button>
              <button type="button" className="admin-confirmation-save" onClick={() => submitConfirmedDate(dateConfirmation.date)}>
                Yes, that&apos;s correct
              </button>
            </div>
          </>
        )}
      </Dialog>
    </form>
  )
}

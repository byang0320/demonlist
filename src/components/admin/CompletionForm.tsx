'use client'

import Link from 'next/link'
import { startTransition, useActionState, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react'

import type { CompletionActionState } from '@/app/admin/completions/new/actions'
import { useFormFieldValidation } from '@/components/admin/form-validation'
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

const inputClassName = 'form-input'
const longDate = new Intl.DateTimeFormat('en-US', {
  month: 'long',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
})

function getInputClassName(hasError: boolean, additionalClassName = '') {
  return [inputClassName, additionalClassName, hasError ? 'form-input-error' : '']
    .filter(Boolean)
    .join(' ')
}

function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) {
    return null
  }

  return <p className="form-error" role="alert">{errors[0]}</p>
}

function CompletionDateField({
  dateFormat,
  draft,
  initialDate,
  submittedDate,
  submittedFormat,
  errors,
  onDateChange,
  setError,
}: {
  dateFormat: DateFormat
  draft: DateDraft | null
  initialDate?: Date | null
  submittedDate?: string
  submittedFormat?: DateFormat
  errors?: string[]
  onDateChange: (value: string, confirmed?: boolean) => void
  setError: (error?: string) => void
}) {
  const id = useId()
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
  const hasError = Boolean(errors?.length) && date === undefined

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
    <div className="form-label">
      <label htmlFor={id}>Original completion date</label>
      <div className="form-date-control">
        <input
          id={id}
          ref={dateInput}
          autoComplete="off"
          className={getInputClassName(hasError, 'form-date-input')}
          name="completedAt"
          type="text"
          inputMode="numeric"
          placeholder={dateFormat}
          aria-describedby={`${id}-hint`}
          aria-invalid={hasError}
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
      <p id={`${id}-hint`} className="form-hint">{dateFormat} (optional)</p>
      <FieldError errors={hasError ? [invalidDateMessage(dateFormat)] : undefined} />
    </div>
  )
}

export function SearchDropdown({
  label,
  name,
  options,
  value,
  search,
  onSearchChange,
  onSelect,
  onFocus,
  onClose,
  onFieldBlur,
  open,
  renderOption,
  renderSelected,
  error,
  readOnly = false,
}: {
  label: string
  name: 'levelId' | 'playerId'
  options: Array<{ id: string }>
  value: string
  search: string
  onSearchChange: (value: string) => void
  onSelect: (id: string) => void
  onFocus: () => void
  onClose: () => void
  onFieldBlur?: () => void
  open: boolean
  renderOption: (option: { id: string }) => React.ReactNode
  renderSelected: (id: string) => string
  error?: string[]
  readOnly?: boolean
}) {
  const containerRef = useRef<HTMLLabelElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        onClose()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    return () => document.removeEventListener('pointerdown', handlePointerDown)
  }, [onClose, open])

  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) {
      return options
    }

    return options
      .filter((option) => renderSelected(option.id).toLowerCase().includes(query))
  }, [options, renderSelected, search])

  const hasError = Boolean(error?.length)

  return (
    <label ref={containerRef} className="form-label form-autocomplete-label">
      {label}
      <input
        autoComplete="off"
        className={getInputClassName(hasError, readOnly ? 'form-input-readonly' : '')}
        name={`${name}Search`}
        value={search}
        onChange={readOnly ? undefined : (event) => onSearchChange(event.target.value)}
        onFocus={readOnly ? undefined : onFocus}
        onBlur={onFieldBlur}
        placeholder={`Search ${label.toLowerCase()}...`}
        readOnly={readOnly}
        role="combobox"
        aria-expanded={readOnly ? undefined : open}
        aria-controls={`${name}-options`}
        aria-invalid={hasError}
      />
      <input type="hidden" name={name} value={value} />
      {value && (
        <p className="form-hint">
          Selected: {renderSelected(value)}
        </p>
      )}
      {!readOnly && open && (
        <div
          id={`${name}-options`}
          className="autocomplete-menu"
          role="listbox"
        >
          {filteredOptions.length > 0 ? filteredOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              role="option"
              aria-selected={option.id === value}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => onSelect(option.id)}
              className="autocomplete-option"
            >
              {renderOption(option)}
            </button>
          )) : (
            <p className="autocomplete-empty">No matches found.</p>
          )}
        </div>
      )}
      <FieldError errors={error} />
    </label>
  )
}

export default function CompletionForm({
  levels,
  players,
  action,
  dateFormat,
  initialValues,
  submitLabel = 'Create Completion',
  readOnlySelections = false,
}: {
  levels: LevelOption[]
  players: PlayerOption[]
  action: CompletionFormAction
  dateFormat: DateFormat
  initialValues?: CompletionFormValues
  submitLabel?: string
  readOnlySelections?: boolean
}) {
  const [state, formAction, pending] = useActionState(action, {})
  const submittedValues = state.values
  const formRef = useRef<HTMLFormElement>(null)
  const dateDialog = useRef<HTMLDialogElement>(null)
  const dateDialogId = useId()
  const [dateDraft, setDateDraft] = useState<DateDraft | null>(null)
  const [dateConfirmation, setDateConfirmation] = useState<DateConfirmation | null>(null)
  const [levelId, setLevelId] = useState(initialValues?.levelId ?? '')
  const [playerId, setPlayerId] = useState(initialValues?.playerId ?? '')
  const [levelSearch, setLevelSearch] = useState(initialValues?.levelLabel ?? '')
  const [playerSearch, setPlayerSearch] = useState(initialValues?.playerLabel ?? '')
  const [levelOpen, setLevelOpen] = useState(false)
  const [playerOpen, setPlayerOpen] = useState(false)
  const { getErrors, setFieldError, validateField } = useFormFieldValidation<CompletionFieldName>(state.fieldErrors)
  const fieldErrors = {
    levelId: getErrors('levelId'),
    playerId: getErrors('playerId'),
    completedAt: getErrors('completedAt'),
    times: getErrors('times'),
    videoUrl: getErrors('videoUrl'),
    notes: getErrors('notes'),
  }

  const levelById = useMemo(() => new Map(levels.map((level) => [level.id, level])), [levels])
  const playerById = useMemo(() => new Map(players.map((player) => [player.id, player])), [players])

  const levelLabel = (id: string) => {
    const level = levelById.get(id)
    return level ? `${level.name} by ${level.publishedBy}` : ''
  }
  const playerLabel = (id: string) => playerById.get(id)?.name ?? ''

  useEffect(() => {
    if (state.formError || Object.keys(state.fieldErrors ?? {}).length > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [state])

  useEffect(() => {
    if (dateConfirmation) dateDialog.current?.showModal()
  }, [dateConfirmation])

  function updateDate(value: string, confirmed = false) {
    setDateDraft({ value, format: dateFormat, confirmed })
    setFieldError('completedAt')
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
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
    if (!formRef.current || pending) return

    const value = formatDate(date, dateFormat)
    const formData = new FormData(formRef.current)
    formData.set('completedAt', value)
    updateDate(value, true)
    dateDialog.current?.close()
    startTransition(() => formAction(formData))
  }

  return (
    <form
      key={submittedValues ? JSON.stringify(submittedValues) : 'initial'}
      ref={formRef}
      action={formAction}
      onSubmit={handleSubmit}
      autoComplete="off"
      className="form-layout"
      noValidate
    >
      {state.formError && (
        <p className="form-error-summary" role="alert">
          {state.formError}
        </p>
      )}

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
        </div>

        <div className="form-grid">
          <SearchDropdown
            label="Level"
            name="levelId"
            options={levels}
            value={levelId}
            search={levelSearch}
            onSearchChange={(value) => {
              setLevelSearch(value)
              setLevelId('')
              setLevelOpen(true)
            }}
            onSelect={(id) => {
              setLevelId(id)
              setLevelSearch(levelLabel(id))
              setLevelOpen(false)
            }}
            onFocus={() => setLevelOpen(true)}
            onClose={() => setLevelOpen(false)}
            onFieldBlur={() => setFieldError('levelId', levelId ? undefined : 'Level is required')}
            open={levelOpen}
            readOnly={readOnlySelections}
            renderOption={(option) => {
              const level = levelById.get(option.id)
              return level ? <><span className="form-option-name">{level.name}</span><span className="form-option-detail">by {level.publishedBy}</span></> : null
            }}
            renderSelected={levelLabel}
            error={fieldErrors.levelId}
          />
          <SearchDropdown
            label="Player"
            name="playerId"
            options={players}
            value={playerId}
            search={playerSearch}
            onSearchChange={(value) => {
              setPlayerSearch(value)
              setPlayerId('')
              setPlayerOpen(true)
            }}
            onSelect={(id) => {
              setPlayerId(id)
              setPlayerSearch(playerLabel(id))
              setPlayerOpen(false)
            }}
            onFocus={() => setPlayerOpen(true)}
            onClose={() => setPlayerOpen(false)}
            onFieldBlur={() => setFieldError('playerId', playerId ? undefined : 'Player is required')}
            open={playerOpen}
            readOnly={readOnlySelections}
            renderOption={(option) => <span>{playerById.get(option.id)?.name}</span>}
            renderSelected={playerLabel}
            error={fieldErrors.playerId}
          />
        </div>

        <div className="form-grid">
          <CompletionDateField
            dateFormat={dateFormat}
            draft={dateDraft}
            initialDate={initialValues?.completedAt}
            submittedDate={submittedValues?.completedAt}
            submittedFormat={state.dateFormat}
            errors={fieldErrors.completedAt}
            onDateChange={updateDate}
            setError={(error) => setFieldError('completedAt', error)}
          />
          <label className="form-label">
            How many times did you beat this?
            <input
              autoComplete="off"
              className={getInputClassName(Boolean(fieldErrors.times?.length))}
              name="times"
              type="number"
              min="1"
              step="1"
              required
              defaultValue={submittedValues?.times ?? initialValues?.times ?? '1'}
              onBlur={(event) => validateField('times', event.currentTarget, 'Times')}
            />
            <p className="form-hint">Enter 1 for a single completion. This box is for people such as Star who have completed Reverie upwards of 100 times.</p>
            <FieldError errors={fieldErrors.times} />
          </label>
        </div>

        <label className="form-label">
          Video URL
          <input
            autoComplete="off"
            className={getInputClassName(Boolean(fieldErrors.videoUrl?.length))}
            name="videoUrl"
            type="url"
            defaultValue={submittedValues?.videoUrl ?? initialValues?.videoUrl ?? ''}
            placeholder="Paste a video link... (optional)"
            onBlur={(event) => validateField('videoUrl', event.currentTarget, 'Video URL')}
          />
          <FieldError errors={fieldErrors.videoUrl} />
        </label>

        <label className="form-label">
          Other notes
          <textarea
            autoComplete="off"
            className={getInputClassName(Boolean(fieldErrors.notes?.length), 'form-textarea-small')}
            name="notes"
            maxLength={2000}
            defaultValue={submittedValues?.notes ?? initialValues?.notes ?? ''}
            placeholder="Leave some notes about this completion that will be only visible to other admins (optional)"
            onBlur={(event) => validateField('notes', event.currentTarget, 'Notes')}
          />
          <FieldError errors={fieldErrors.notes} />
        </label>
      </section>

      <div className="form-actions">
        <button
          className="form-submit"
          type="submit"
          disabled={pending}
        >
          {pending ? `${submitLabel}…` : submitLabel}
        </button>
      </div>

      <dialog
        ref={dateDialog}
        className="admin-confirmation-dialog admin-date-confirmation"
        aria-labelledby={`${dateDialogId}-title`}
        aria-describedby={`${dateDialogId}-description`}
        onClick={(event) => {
          const dialog = event.currentTarget
          if (event.target !== dialog) return

          const { left, right, top, bottom } = dialog.getBoundingClientRect()
          const { clientX, clientY } = event
          if (clientX < left || clientX > right || clientY < top || clientY > bottom) {
            dialog.close()
          }
        }}
        onClose={() => setDateConfirmation(null)}
      >
        {dateConfirmation && (
          <>
            <h2 id={`${dateDialogId}-title`} className="admin-confirmation-title">Hold Up!</h2>
            <p id={`${dateDialogId}-description`} className="admin-confirmation-detail">
              The original completion date you entered, <strong className="whitespace-pre-wrap">{dateConfirmation.input}</strong>, is ambiguous. Did you mean:{' '}
              <strong>{longDate.format(dateConfirmation.date)}</strong>?
            </p>
            <div className="admin-confirmation-actions">
              <button type="button" className="admin-confirmation-cancel" onClick={() => submitConfirmedDate(dateConfirmation.alternative)}>
                No, I meant {longDate.format(dateConfirmation.alternative)}
              </button>
              <button type="button" className="admin-confirmation-save" onClick={() => submitConfirmedDate(dateConfirmation.date)}>
                Yes, that&apos;s correct
              </button>
            </div>
          </>
        )}
      </dialog>
    </form>
  )
}

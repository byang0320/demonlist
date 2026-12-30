'use client'

import { type FormEvent, useActionState, useEffect, useId, useMemo, useRef, useState } from 'react'

import {
  createLevelAction,
  type LevelActionState,
} from '@/app/admin/levels/new/actions'
import { FormErrorSummary, FormField, inputProps } from '@/components/admin/form-fields'
import { useFormFieldValidation } from '@/components/admin/form-validation'
import { Dialog, showDialog } from '@/components/dialog'
import { ProcessingLabel } from '@/components/processing-label'
import { RequiredFieldMark } from '@/components/required-fields'
import { buildChangelogMessage, type LevelNameCounts } from '@/features/levels/changelog'
import { getLevelSlugPreview } from '@/features/levels/navigation'
import type { LevelRankName, LevelType } from '@/features/levels/queries'

const initialState: LevelActionState = {}
const levelTypeOptions = [
  { value: 'Classic', label: 'Classic' },
  { value: 'Platformer', label: 'Platformer' },
] as const

export type LevelFormValues = {
  ingameId: number
  name: string
  slug: string
  rank: number
  type: LevelType
  demoted: boolean
  unrated: boolean
  publishedBy: string
  createdBy: string | null
  verifiedBy: string | null
  description: string | null
  videoUrl: string | null
  status: 'ACTIVE' | 'ARCHIVED'
}

type LevelFormAction = (
  previousState: LevelActionState,
  formData: FormData,
) => Promise<LevelActionState>

type LevelFieldName = keyof NonNullable<LevelActionState['fieldErrors']>

function getLevelDraft(initial?: LevelFormValues, submitted?: LevelActionState['values']) {
  const submittedType = submitted?.type
  return {
    ingameId: submitted?.ingameId ?? initial?.ingameId.toString() ?? '',
    name: submitted?.name ?? initial?.name ?? '',
    type: submittedType === 'Platformer' || submittedType === 'Classic' ? submittedType : initial?.type ?? 'Classic',
    rank: submitted?.rank ?? initial?.rank.toString() ?? '1',
    demoted: submitted?.demoted === undefined ? initial?.demoted ?? false : submitted.demoted === 'true',
    unrated: submitted?.unrated === undefined ? initial?.unrated ?? false : submitted.unrated === 'true',
    publishedBy: submitted?.publishedBy ?? initial?.publishedBy ?? '',
    createdBy: submitted?.createdBy ?? initial?.createdBy ?? '',
    verifiedBy: submitted?.verifiedBy ?? initial?.verifiedBy ?? '',
    description: submitted?.description ?? initial?.description ?? '',
    videoUrl: submitted?.videoUrl ?? initial?.videoUrl ?? '',
  }
}

type LevelDraft = ReturnType<typeof getLevelDraft>

type LevelLookup = {
  error?: string
  name?: string
  description?: string
  author?: string
  platformer?: boolean
  difficulty?: string
  stars?: number
}

export default function LevelForm({
  maxRanks,
  rankedLevels,
  takenSlugs,
  nameCounts,
  action = createLevelAction,
  initialValues,
  submitLabel = 'Add Level',
  pendingLabel = 'Adding Level',
  typeLocked = false,
  allowAutofill = false,
}: {
  maxRanks: Record<LevelType, number>
  rankedLevels: Record<LevelType, LevelRankName[]>
  takenSlugs: readonly string[]
  nameCounts: LevelNameCounts
  action?: LevelFormAction
  initialValues?: LevelFormValues
  submitLabel?: string
  pendingLabel?: string
  typeLocked?: boolean
  allowAutofill?: boolean
}) {
  const [state, formAction, pending] = useActionState(action, initialState)
  const [draft, setDraft] = useState(() => getLevelDraft(initialValues, state.values))
  const [dismissedResult, setDismissedResult] = useState<LevelActionState | null>(null)
  const result = state === dismissedResult ? initialState : state
  const [clipboardResult, setClipboardResult] = useState<{ message: string; status: 'copied' | 'error' } | null>(null)
  const [isCopyConfirmationOpen, setIsCopyConfirmationOpen] = useState(false)
  const [isCopying, setIsCopying] = useState(false)
  const copying = useRef(false)
  const copyDialog = useRef<HTMLDialogElement>(null)
  const copyDialogId = useId()
  const formRef = useRef<HTMLFormElement>(null)
  const changelogTextareaRef = useRef<HTMLTextAreaElement>(null)
  const bypassCopyConfirmationRef = useRef(false)
  const lookupRequest = useRef<AbortController | null>(null)
  const [autofilling, setAutofilling] = useState(false)
  const [autofilled, setAutofilled] = useState(false)
  const [latestAutofillSucceeded, setLatestAutofillSucceeded] = useState(false)
  const [autofillError, setAutofillError] = useState('')
  const maxRank = maxRanks[draft.type]
  const changelogMessage = buildChangelogMessage({
    name: draft.name,
    publishedBy: draft.publishedBy,
    rankValue: draft.rank,
    levels: rankedLevels[draft.type],
    nameCounts,
    originalName: initialValues?.name,
    originalRank: initialValues?.rank,
    levelType: draft.type,
  })
  const copyStatus = clipboardResult?.message === changelogMessage ? clipboardResult.status : 'idle'
  const { fieldId, getField, resetFieldErrors, validateField } = useFormFieldValidation<LevelFieldName>(result.fieldErrors)
  const fields = {
    ingameId: getField('ingameId', autofillError ? [autofillError] : undefined),
    name: getField('name'),
    rank: getField('rank'),
    type: getField('type'),
    publishedBy: getField('publishedBy'),
    createdBy: getField('createdBy'),
    verifiedBy: getField('verifiedBy'),
    description: getField('description'),
    videoUrl: getField('videoUrl'),
  }
  const levelLinkId = `${fields.name.id}-level-link`
  const levelTypeHintId = `${fields.type.id}-hint`
  const levelTypeHint = (
    <p id={levelTypeHintId} className="form-hint">
      {typeLocked
        ? 'You cannot change the level type retroactively. Delete this (by messaging Whisper) and create a new level if you need to change the type.'
        : 'Make sure the correct level type is chosen; it cannot be changed later.'}
    </p>
  )
  const takenSlugSet = useMemo(() => new Set(takenSlugs), [takenSlugs])
  const levelSlug = getLevelSlugPreview(draft.name, draft.publishedBy, takenSlugSet, initialValues)

  function setDraftField<Key extends keyof LevelDraft>(field: Key, value: LevelDraft[Key]) {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  useEffect(() => () => { lookupRequest.current?.abort() }, [])

  useEffect(() => {
    const textarea = changelogTextareaRef.current
    if (!textarea) return

    const sizePreview = () => {
      textarea.style.height = 'auto'
      textarea.style.height = `${textarea.scrollHeight + textarea.offsetHeight - textarea.clientHeight}px`
    }

    sizePreview()
    window.addEventListener('resize', sizePreview)
    return () => window.removeEventListener('resize', sizePreview)
  }, [changelogMessage])

  useEffect(() => {
    if (isCopyConfirmationOpen) showDialog(copyDialog.current)
  }, [isCopyConfirmationOpen])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (pending || lookupRequest.current || copying.current) {
      event.preventDefault()
      return
    }

    if (bypassCopyConfirmationRef.current) {
      bypassCopyConfirmationRef.current = false
      return
    }

    if (
      changelogMessage
      && copyStatus !== 'copied'
      && event.currentTarget.checkValidity()
    ) {
      event.preventDefault()
      setIsCopyConfirmationOpen(true)
    }
  }

  async function copyChangelogMessage() {
    if (!changelogMessage || copying.current) {
      return false
    }

    copying.current = true
    setIsCopying(true)

    try {
      await navigator.clipboard.writeText(changelogMessage)
      setClipboardResult({ message: changelogMessage, status: 'copied' })
      return true
    } catch {
      setClipboardResult({ message: changelogMessage, status: 'error' })
      return false
    } finally {
      copying.current = false
      setIsCopying(false)
    }
  }

  function submitAfterCopyConfirmation() {
    const form = formRef.current

    if (!form || pending) {
      return
    }

    bypassCopyConfirmationRef.current = true
    copyDialog.current?.close()
    setIsCopyConfirmationOpen(false)
    form.requestSubmit()
  }

  function changeLevelId(value: string) {
    const digits = value.replace(/\D/g, '')
    if (digits === draft.ingameId) return

    lookupRequest.current?.abort()
    lookupRequest.current = null
    setAutofilling(false)
    setAutofillError('')
    setLatestAutofillSucceeded(false)
    setDraftField('ingameId', digits)
  }

  async function autofillFromGDLevel() {
    if (pending || copying.current || lookupRequest.current) return

    const id = Number(draft.ingameId)
    if (!Number.isSafeInteger(id) || id < 1) {
      setAutofillError('Enter a valid numeric Geometry Dash level ID.')
      setLatestAutofillSucceeded(false)
      return
    }

    const request = new AbortController()
    lookupRequest.current = request
    setAutofilling(true)
    setAutofillError('')
    setLatestAutofillSucceeded(false)

    try {
      const response = await fetch(`/api/gd-level/${draft.ingameId}`, { signal: request.signal })
      const data = await response.json() as LevelLookup
      const name = data.name
      if (lookupRequest.current !== request) return
      if (!response.ok || !name?.trim()) {
        throw new Error(data.error || 'The level data was not available.')
      }

      const unrated = data.stars === 0
      const demoted = data.stars !== undefined && data.stars > 0 && data.difficulty !== 'Extreme Demon'
      setDraft((current) => {
        const next = autofilled ? getLevelDraft() : current
        return {
          ...next,
          ingameId: current.ingameId,
          name: next.name.trim() ? next.name : name,
          publishedBy: next.publishedBy.trim() ? next.publishedBy : data.author ?? '',
          description: next.description.trim() ? next.description : data.description ?? '',
          type: data.platformer ? 'Platformer' : 'Classic',
          demoted,
          unrated,
        }
      })

      if (autofilled) {
        setDismissedResult(state)
        resetFieldErrors()
      }
      setClipboardResult(null)
      setAutofilled(true)
      setLatestAutofillSucceeded(true)
    } catch (error) {
      if (lookupRequest.current === request) {
        setAutofillError(error instanceof Error ? error.message : 'Unable to autofill this level.')
      }
    } finally {
      if (lookupRequest.current === request) {
        lookupRequest.current = null
        setAutofilling(false)
      }
    }
  }

  function stepRank(delta: number) {
    const nextRank = Math.max(1, Math.min(maxRank, (Number(draft.rank) || 1) + delta))
    setDraftField('rank', String(nextRank))
  }

  return (
    <form
      ref={formRef}
      action={formAction}
      autoComplete="off"
      className="form-layout"
      noValidate
      onSubmit={handleSubmit}
    >
      <FormErrorSummary
        result={result}
        inlineErrorForm={formRef}
        fieldId={(name) => (name === 'type' && typeLocked) || !(name in fields) ? undefined : fieldId(name)}
      />

      <section className="form-section form-section-grid">
        <div className="form-section-full">
          <h2 className="form-section-title">Level Information</h2>
        </div>

        <div className={`form-row ${allowAutofill ? 'form-row-autofill' : ''}`}>
          <FormField field={fields.ingameId} label="Level ID" required>
            <input
              {...inputProps(fields.ingameId)}
              autoComplete="off"
              inputMode="numeric"
              name="ingameId"
              required
              value={draft.ingameId}
              onChange={(event) => changeLevelId(event.target.value)}
              placeholder="e.g. 76159410"
              onBlur={(event) => validateField(
                'ingameId',
                event.currentTarget,
                'Level ID',
                event.currentTarget.value && Number(event.currentTarget.value) <= 0
                  ? 'Level ID must be greater than zero.'
                  : undefined,
              )}
            />
            {allowAutofill && (
              <div role="status">
                {latestAutofillSucceeded ? (
                  <p className="form-success">Level information autofilled. You can edit any field before saving.</p>
                ) : (
                  <span className="sr-only">{autofillError}</span>
                )}
              </div>
            )}
          </FormField>
          {allowAutofill && (
            <button
              type="button"
              onClick={autofillFromGDLevel}
              disabled={autofilling || pending || isCopying}
              className="form-secondary-button"
            >
              {autofilling ? <ProcessingLabel>Autofilling</ProcessingLabel> : latestAutofillSucceeded ? 'Autofilled' : autofilled ? 'Autofill Again' : 'Autofill'}
            </button>
          )}
        </div>

        <FormField field={fields.name} label="Name" required className="form-section-full">
          <input
            autoComplete="off"
            {...inputProps(fields.name, undefined, levelLinkId)}
            name="name"
            onChange={(event) => setDraftField('name', event.target.value)}
            placeholder="e.g. Cosmic Cyclone"
            required
            maxLength={200}
            value={draft.name}
            onBlur={(event) => validateField('name', event.currentTarget, 'Name')}
          />
          <p id={levelLinkId} className="form-hint wrap-anywhere">
            <span className="sr-only">Level Link </span>/levels/{levelSlug || '[level-name-here]'}
          </p>
        </FormField>

        {typeLocked && <input name="type" type="hidden" value={draft.type} />}
        <fieldset className="form-label min-w-0" disabled={typeLocked} aria-describedby={levelTypeHintId}>
          <legend>Level Type{!typeLocked && <>&nbsp;<RequiredFieldMark /></>}</legend>
          <div className={`level-mode-navigation mt-2 grid grid-cols-2 ${fields.type.errors?.length ? 'border-danger' : ''}`}>
            {levelTypeOptions.map(({ value, label }, index) => (
              <label key={value} className="level-mode-link relative">
                <input
                  {...inputProps(fields.type, undefined, levelTypeHintId)}
                  id={index === 0 ? fields.type.id : `${fields.type.id}-${value.toLowerCase()}`}
                  className="sr-only"
                  type="radio"
                  name="type"
                  value={value}
                  checked={draft.type === value}
                  required={!typeLocked}
                  onChange={() => setDraftField('type', value)}
                  onBlur={(event) => validateField('type', event.currentTarget, 'Level type')}
                />
                {label}
              </label>
            ))}
          </div>
          {levelTypeHint}
          {fields.type.errors?.length ? <p id={`${fields.type.id}-error`} className="form-error">{fields.type.errors[0]}</p> : null}
        </fieldset>

        <div className="form-toggle-stack form-toggle-pair">
          <label className="form-toggle-row form-toggle-copy">
            <input autoComplete="off" type="hidden" name="demoted" value="false" />
            <input
              autoComplete="off"
              className="form-checkbox"
              name="demoted"
              type="checkbox"
              value="true"
              checked={draft.demoted}
              onChange={(event) => setDraftField('demoted', event.target.checked)}
            />
            Demoted
          </label>
          <label className="form-toggle-row form-toggle-copy">
            <input autoComplete="off" type="hidden" name="unrated" value="false" />
            <input
              autoComplete="off"
              className="form-checkbox"
              name="unrated"
              type="checkbox"
              value="true"
              checked={draft.unrated}
              onChange={(event) => setDraftField('unrated', event.target.checked)}
            />
            Unrated
          </label>
        </div>
      </section>

      <section className="form-section form-section-grid">
        <div className="form-section-full">
          <h2 className="form-section-title">Metadata</h2>
        </div>

        <FormField field={fields.publishedBy} label="Published by" required className="form-section-full">
          <input
            autoComplete="off"
            {...inputProps(fields.publishedBy)}
            name="publishedBy"
            required
            maxLength={200}
            value={draft.publishedBy}
            onChange={(event) => setDraftField('publishedBy', event.target.value)}
            placeholder="e.g. APTeamOfficial"
            onBlur={(event) => validateField('publishedBy', event.currentTarget, 'Published by')}
          />
        </FormField>

        <FormField field={fields.createdBy} label="Created by">
          <input
            autoComplete="off"
            {...inputProps(fields.createdBy)}
            name="createdBy"
            maxLength={200}
            value={draft.createdBy}
            onChange={(event) => setDraftField('createdBy', event.target.value)}
            placeholder="e.g. Riot and more"
            onBlur={(event) => validateField('createdBy', event.currentTarget, 'Created by')}
          />
        </FormField>

        <FormField field={fields.verifiedBy} label="Verified by">
          <input
            autoComplete="off"
            {...inputProps(fields.verifiedBy)}
            name="verifiedBy"
            maxLength={200}
            value={draft.verifiedBy}
            onChange={(event) => setDraftField('verifiedBy', event.target.value)}
            placeholder="e.g. DoSh7t"
            onBlur={(event) => validateField('verifiedBy', event.currentTarget, 'Verified by')}
          />
        </FormField>

        <FormField field={fields.description} label="In-Game Description" className="form-section-full">
          <textarea
            autoComplete="off"
            {...inputProps(fields.description, 'form-textarea-small')}
            name="description"
            maxLength={5000}
            value={draft.description}
            onChange={(event) => setDraftField('description', event.target.value)}
            placeholder="Copied verbatim from in-game..."
            onBlur={(event) => validateField('description', event.currentTarget, 'Description')}
          />
        </FormField>

        <FormField field={fields.videoUrl} label="Verification Video URL" className="form-section-full">
          <input
            autoComplete="off"
            {...inputProps(fields.videoUrl)}
            name="videoUrl"
            type="url"
            value={draft.videoUrl}
            onChange={(event) => setDraftField('videoUrl', event.target.value)}
            placeholder="Paste a YouTube link..."
            onBlur={(event) => validateField('videoUrl', event.currentTarget, 'Verification video URL')}
          />
        </FormField>
      </section>

      <section className="form-section form-section-grid">
        <div className="form-section-full">
          <h2 className="form-section-title">List Placement</h2>
        </div>

        {initialValues && (
          <dl>
            <dt className="form-label">Current Rank</dt>
            <dd className="mt-2 flex min-h-action items-center text-item font-bold tabular-nums text-accent-bright">
              {initialValues.rank}
            </dd>
          </dl>
        )}

        <FormField field={fields.rank} label="Proposed Rank" required className={initialValues ? undefined : 'form-section-full'}>
          <div className="form-number-control">
            <input
              autoComplete="off"
              {...inputProps(fields.rank, 'form-number-input', `${fields.rank.id}-hint`)}
              name="rank"
              type="number"
              min="1"
              max={maxRank}
              required
              value={draft.rank}
              onChange={(event) => setDraftField('rank', event.target.value)}
              onBlur={(event) => validateField('rank', event.currentTarget, 'Rank')}
            />
            <div className="form-number-stepper">
              <button
                type="button"
                className="form-number-stepper-button"
                aria-label="Decrease Proposed Rank"
                disabled={draft.rank === '1'}
                onClick={() => stepRank(-1)}
              >
                <span className="form-number-stepper-triangle form-number-stepper-triangle-up" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="form-number-stepper-button"
                aria-label="Increase Proposed Rank"
                disabled={draft.rank === String(maxRank)}
                onClick={() => stepRank(1)}
              >
                <span className="form-number-stepper-triangle form-number-stepper-triangle-down" aria-hidden="true" />
              </button>
            </div>
          </div>
          <p id={`${fields.rank.id}-hint`} className="form-hint">
            {typeLocked
              ? 'If changed, the ranks of other levels will be adjusted automatically!'
              : 'Levels currently placed at this rank and below will move down by one.'} This number should be between 1 and {maxRank}
          </p>
        </FormField>

        <div className="form-section-full">
          <span className="form-copyable-label">Copyable Changelog Message</span>
          <div className="form-copyable-controls">
            <textarea
              aria-label="Changelog"
              className="form-copyable-textarea"
              ref={changelogTextareaRef}
              readOnly
              rows={1}
              value={changelogMessage}
            />
            <button
              className="form-copy-button"
              type="button"
              disabled={!changelogMessage || isCopying}
              onClick={copyChangelogMessage}
            >
              {isCopying ? <ProcessingLabel>Copying</ProcessingLabel> : copyStatus === 'copied' ? 'Copied!' : 'Copy to Clipboard'}
            </button>
          </div>
          {copyStatus === 'error' && (
            <p className="form-hint" role="alert">
              Unable to copy the message. Please copy it manually.
            </p>
          )}
        </div>

      </section>

      <div className="form-actions">
        <button
          className="form-submit"
          type="submit"
          disabled={pending || autofilling || isCopying}
        >
          {pending ? <ProcessingLabel>{pendingLabel}</ProcessingLabel> : submitLabel}
        </button>
      </div>

      <Dialog
        dialogRef={copyDialog}
        titleId={`${copyDialogId}-title`}
        descriptionId={`${copyDialogId}-detail`}
        busy={isCopying || pending}
        onClose={() => setIsCopyConfirmationOpen(false)}
      >
        <h2 id={`${copyDialogId}-title`} className="admin-confirmation-title">Copy the Changelog Before Saving?</h2>
        <p id={`${copyDialogId}-detail`} className="admin-confirmation-detail">
          Copy the placement change to share it in Discord.
        </p>
        {copyStatus === 'error' && <p className="form-error" role="alert">Unable to copy the message. Try again or save without copying.</p>}
        <div className="confirmation-actions">
          <button
            type="button"
            className="admin-confirmation-cancel"
            data-dialog-initial-focus
            disabled={isCopying || pending}
            onClick={() => copyDialog.current?.close()}
          >
            Keep Editing
          </button>
          <button
            type="button"
            className="admin-confirmation-cancel"
            disabled={isCopying || pending}
            onClick={submitAfterCopyConfirmation}
          >
            Save Without Copying
          </button>
          <button
            type="button"
            className="admin-confirmation-save"
            disabled={isCopying || pending}
            onClick={async () => {
              if (await copyChangelogMessage()) submitAfterCopyConfirmation()
            }}
          >
            {isCopying ? <ProcessingLabel>Copying</ProcessingLabel> : 'Copy and Save'}
          </button>
        </div>
      </Dialog>
    </form>
  )
}

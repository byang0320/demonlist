'use client' 

import { type FormEvent, useActionState, useEffect, useId, useRef, useState } from 'react'

import {
  createLevelAction,
  type LevelActionState,
} from '@/app/admin/levels/new/actions'
import { FormErrorSummary, FormField, inputProps } from '@/components/admin/form-fields'
import { useFormFieldValidation } from '@/components/admin/form-validation'
import { Dialog, showDialog } from '@/components/dialog'
import { buildChangelogMessage } from '@/features/levels/changelog'
import type { LevelRankName, LevelType } from '@/features/levels/queries'
import { slugify } from '@/lib/slugs'

const initialState: LevelActionState = {}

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

export default function LevelForm({
  maxRanks,
  rankedLevels,
  action = createLevelAction,
  initialValues,
  submitLabel = 'Create',
  typeLocked = false,
  allowAutofill = false,
}: {
  maxRanks: Record<LevelType, number>
  rankedLevels: Record<LevelType, LevelRankName[]>
  action?: LevelFormAction
  initialValues?: LevelFormValues
  submitLabel?: string
  typeLocked?: boolean
  allowAutofill?: boolean
}) {
  const [state, formAction, pending] = useActionState(action, initialState)
  const [type, setType] = useState<LevelType>(initialValues?.type ?? 'Classic')
  const [levelName, setLevelName] = useState(initialValues?.name ?? '')
  const [rankValue, setRankValue] = useState(initialValues?.rank?.toString() ?? '1')
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle')
  const [isCopyConfirmationOpen, setIsCopyConfirmationOpen] = useState(false)
  const [isCopying, setIsCopying] = useState(false)
  const copying = useRef(false)
  const copyDialog = useRef<HTMLDialogElement>(null)
  const copyDialogId = useId()
  const [slugPreview, setSlugPreview] = useState(initialValues?.slug ?? '')
  const maxRank = maxRanks[type]
  const submittedValues = state.values
  const slugInputRef = useRef<HTMLInputElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const changelogTextareaRef = useRef<HTMLTextAreaElement>(null)
  const bypassCopyConfirmationRef = useRef(false)
  const [gdLevelId, setGdLevelId] = useState(initialValues?.ingameId?.toString() ?? '')
  const [autofilling, setAutofilling] = useState(false)
  const [autofilled, setAutofilled] = useState(false)
  const [autofillStatus, setAutofillStatus] = useState<'success' | 'invalid-id' | null>(null)
  const [autofillError, setAutofillError] = useState<{ id: string; message: string } | null>(null)
  const changelogMessage = buildChangelogMessage({
    name: levelName,
    rankValue,
    levels: rankedLevels[type],
    originalRank: initialValues?.rank,
    levelType: type,
  })
  const { fieldId, getField, validateField } = useFormFieldValidation<LevelFieldName>(state.fieldErrors)
  const fields = {
    ingameId: getField('ingameId', autofillError?.id === gdLevelId ? [autofillError.message] : undefined),
    name: getField('name'),
    slug: getField('slug'),
    rank: getField('rank'),
    type: getField('type'),
    publishedBy: getField('publishedBy'),
    createdBy: getField('createdBy'),
    verifiedBy: getField('verifiedBy'),
    description: getField('description'),
    videoUrl: getField('videoUrl'),
  }

  useEffect(() => {
    const textarea = changelogTextareaRef.current

    if (!textarea) {
      return
    }

    textarea.style.height = 'auto'
    textarea.style.height = `${textarea.scrollHeight}px`
  }, [changelogMessage])

  useEffect(() => {
    if (isCopyConfirmationOpen) showDialog(copyDialog.current)
  }, [isCopyConfirmationOpen])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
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
      setCopyStatus('copied')
      return true
    } catch {
      setCopyStatus('error')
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

  async function autofillFromGDLevel() {
    if (!/^\d+$/.test(gdLevelId) || autofilling) {
      setAutofillStatus('invalid-id')
      return
    }

    if (autofilled) {
      const currentLevelId = gdLevelId
      formRef.current?.reset()

      const levelIdField = formRef.current?.elements.namedItem('ingameId')
      if (levelIdField instanceof HTMLInputElement) {
        levelIdField.value = currentLevelId
      }

      setLevelName('')
      setRankValue('1')
      setSlugPreview('')
      setType('Classic')
      setCopyStatus('idle')
      setAutofilled(false)
    }

    setAutofilling(true)
    setAutofillStatus(null)
    setAutofillError(null)

    try {
      const response = await fetch(`/api/gd-level/${gdLevelId}`)
      const data = await response.json() as {
        error?: string
        name?: string
        description?: string
        author?: string
        platformer?: boolean
        difficulty?: string
        stars?: number
      }

      if (!response.ok || !data.name) {
        throw new Error(data.error || 'The level data was not available.')
      }

      const setIfBlank = (name: string, value: string | undefined) => {
        if (!value) {
          return
        }

        const field = formRef.current?.elements.namedItem(name)
        if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
          if (!field.value.trim()) {
            field.value = value
            if (name === 'name') {
              setLevelName(value)
            }
          }
        }
      }

      setIfBlank('name', data.name)
      setIfBlank('publishedBy', data.author)
      setIfBlank('description', data.description)

      const demotedField = formRef.current?.querySelector<HTMLInputElement>('input[type="checkbox"][name="demoted"]')
      const unratedField = formRef.current?.querySelector<HTMLInputElement>('input[type="checkbox"][name="unrated"]')
      const shouldMarkUnrated = data.stars === 0
      const shouldMarkDemoted = !shouldMarkUnrated && data.stars !== undefined && data.stars > 0 && data.difficulty !== 'Extreme Demon'

      if (demotedField) {
        demotedField.checked = shouldMarkDemoted
      }
      if (unratedField) {
        unratedField.checked = shouldMarkUnrated
      }

      const nextType: LevelType = data.platformer ? 'Platformer' : 'Classic'
      const typeField = formRef.current?.elements.namedItem('type')
      if (typeField instanceof HTMLSelectElement) {
        typeField.value = nextType
      }
      setType(nextType)

      const generatedSlug = slugify(data.name)
      if (slugInputRef.current && !slugInputRef.current.value.trim()) {
        slugInputRef.current.value = generatedSlug
        setSlugPreview(generatedSlug)
      }

      setAutofilled(true)
      setAutofillStatus('success')
    } catch (error) {
      setAutofillError({
        id: gdLevelId,
        message: error instanceof Error ? error.message : 'Unable to autofill this level.',
      })
    } finally {
      setAutofilling(false)
    }
  }

  return (
    <form
      ref={formRef}
      key={submittedValues ? JSON.stringify(submittedValues) : 'initial'}
      action={formAction}
      autoComplete="off"
      className="form-layout"
      noValidate
      onSubmit={handleSubmit}
    >
      <FormErrorSummary
        result={state}
        fieldId={(name) => (name === 'type' && typeLocked) || !(name in fields) ? undefined : fieldId(name)}
      />

      <section className="form-section form-section-grid">
        <div className="form-section-full">
          <h2 className="form-section-title">Level Information</h2>
        </div>

        <div className={`form-row ${allowAutofill ? 'form-row-autofill' : ''}`}>
          <FormField field={fields.ingameId} label="Level ID">
            <input
              {...inputProps(fields.ingameId, undefined, allowAutofill ? `${fields.ingameId.id}-hint` : undefined)}
              autoComplete="off"
              inputMode="numeric"
              name="ingameId"
              required
              value={gdLevelId}
              onChange={(event) => {
                setGdLevelId(event.target.value.replace(/\D/g, ''))
                setAutofillStatus(null)
                setAutofillError(null)
              }}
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
                {autofillStatus === 'success' && (
                  <p className="form-success">Level information autofilled. You can edit any field before saving.</p>
                )}
              </div>
            )}
          </FormField>
          {allowAutofill && (
            <button
              type="button"
              onClick={autofillFromGDLevel}
              disabled={autofilling}
              className="form-secondary-button sm:mt-7 sm:self-start"
            >
              {autofilling ? 'Autofilling…' : autofilled ? 'Autofill Again' : 'Autofill'}
            </button>
          )}
          {allowAutofill && (
            <div className="form-section-full">
              <p id={`${fields.ingameId.id}-hint`} className="form-hint-no-margin">
                Enter a Geometry Dash level ID to pull its name, description, publisher, and type from the Geometry Dash servers. You can review and edit the details before saving.
              </p>
              {autofillStatus === 'invalid-id' && (
                <p className="form-hint-leading" aria-live="polite">
                  Enter a valid numeric Geometry Dash level ID.
                </p>
              )}
            </div>
          )}
        </div>

        <FormField field={fields.name} label="Name">
          <input
            autoComplete="off"
            {...inputProps(fields.name)}
            name="name"
            onChange={(event) => {
              setLevelName(event.target.value)
              setCopyStatus('idle')
              const nextSlug = slugify(event.target.value)
              setSlugPreview(nextSlug)
              if (slugInputRef.current) {
                slugInputRef.current.value = nextSlug
              }
            }}
            placeholder="e.g. Cosmic Cyclone"
            required
            maxLength={200}
            value={levelName}
            onBlur={(event) => validateField('name', event.currentTarget, 'Name')}
          />
        </FormField>

        <FormField field={fields.slug} label="Slug">
          <input
            autoComplete="off"
            {...inputProps(fields.slug, undefined, `${fields.slug.id}-hint`)}
            name="slug"
            ref={slugInputRef}
            readOnly
            required
            maxLength={100}
            defaultValue={submittedValues?.slug ?? initialValues?.slug ?? ''}
            placeholder="No need to edit this manually!"
            onBlur={(event) => validateField('slug', event.currentTarget, 'Slug')}
          />
          <p id={`${fields.slug.id}-hint`} className="form-hint">
            This will become the URL: /levels/{submittedValues?.slug ?? (slugPreview || '[slug]')}. If it is already taken, the publisher name will be appended automatically.
          </p>
        </FormField>

        <FormField field={fields.type} label="Level Type">
          <select
            autoComplete="off"
            {...inputProps(fields.type, undefined, `${fields.type.id}-hint`)}
            disabled={typeLocked}
            name="type"
            onChange={(event) => {
              setType(event.target.value as LevelType)
              setCopyStatus('idle')
            }}
            defaultValue={submittedValues?.type ?? type}
            onBlur={(event) => validateField('type', event.currentTarget, 'Level type')}
          >
            <option value="Classic">Classic</option>
            <option value="Platformer">Platformer</option>
          </select>
          {typeLocked && <input autoComplete="off" name="type" type="hidden" value={type} />}
          <p id={`${fields.type.id}-hint`} className="form-hint">
            {typeLocked
              ? 'You cannot change the level type retroactively. Delete this and create a new level if you need to change the type.'
              : 'Make sure the correct level type is chosen; it cannot be changed later.'}
          </p>
        </FormField>

        <div className="form-toggle-stack form-toggle-pair">
          <label className="form-toggle-row form-toggle-copy">
            <input autoComplete="off" type="hidden" name="demoted" value="false" />
            <input autoComplete="off" defaultChecked={submittedValues?.demoted === 'true' || (submittedValues?.demoted === undefined && (initialValues?.demoted ?? false))} className="form-checkbox" name="demoted" type="checkbox" value="true" />
            Demoted
          </label>
          <label className="form-toggle-row form-toggle-copy">
            <input autoComplete="off" type="hidden" name="unrated" value="false" />
            <input autoComplete="off" defaultChecked={submittedValues?.unrated === 'true' || (submittedValues?.unrated === undefined && (initialValues?.unrated ?? false))} className="form-checkbox" name="unrated" type="checkbox" value="true" />
            Unrated
          </label>
        </div>
      </section>

      <section className="form-section form-section-grid">
        <div className="form-section-full">
          <h2 className="form-section-title">Metadata</h2>
        </div>

        <FormField field={fields.publishedBy} label="Published by" className="form-section-full">
          <input autoComplete="off" {...inputProps(fields.publishedBy)} name="publishedBy" required maxLength={200} defaultValue={submittedValues?.publishedBy ?? initialValues?.publishedBy ?? ''} placeholder="e.g. APTeamOfficial" onBlur={(event) => validateField('publishedBy', event.currentTarget, 'Published by')} />
        </FormField>

        <FormField field={fields.createdBy} label="Created by">
          <input autoComplete="off" {...inputProps(fields.createdBy)} name="createdBy" maxLength={200} defaultValue={submittedValues?.createdBy ?? initialValues?.createdBy ?? ''} placeholder="e.g. Riot and more (optional)" onBlur={(event) => validateField('createdBy', event.currentTarget, 'Created by')}/>
        </FormField>

        <FormField field={fields.verifiedBy} label="Verified by">
          <input autoComplete="off" {...inputProps(fields.verifiedBy)} name="verifiedBy" maxLength={200} defaultValue={submittedValues?.verifiedBy ?? initialValues?.verifiedBy ?? ''} placeholder="e.g. DoSh7t (optional)" onBlur={(event) => validateField('verifiedBy', event.currentTarget, 'Verified by')} />
        </FormField>

        <FormField field={fields.description} label="Level Description (copied from in-game)" className="form-section-full">
          <textarea autoComplete="off" {...inputProps(fields.description, 'form-textarea-small')} name="description" maxLength={5000} defaultValue={submittedValues?.description ?? initialValues?.description ?? ''} placeholder="e.g. Sequel to the legendary Sonic Wave by Cyclic. Verified by DoSh7t. Made by APTeam. (v1.3) (optional)" onBlur={(event) => validateField('description', event.currentTarget, 'Description')} />
        </FormField>

        <FormField field={fields.videoUrl} label="Level Verification Video (YouTube link)" className="form-section-full">
          <input autoComplete="off" {...inputProps(fields.videoUrl)} name="videoUrl" type="url" defaultValue={submittedValues?.videoUrl ?? initialValues?.videoUrl ?? ''} placeholder="Paste the official verification video link from YouTube. (optional)" onBlur={(event) => validateField('videoUrl', event.currentTarget, 'Video URL')} />
        </FormField>
      </section>

      <section className="form-section form-section-grid">
        <div className="form-section-full">
          <h2 className="form-section-title">Proposed Rank</h2>
        </div>

        <FormField field={fields.rank} label="Proposed Rank" className="form-section-full">
          <div className="form-number-control">
            <input
              autoComplete="off"
              {...inputProps(fields.rank, 'form-number-input', `${fields.rank.id}-hint`)}
              name="rank"
              type="number"
              min="1"
              max={maxRank}
              required
              value={rankValue}
              onChange={(event) => {
                setRankValue(event.target.value)
                setCopyStatus('idle')
              }}
              placeholder={`Enter a number between 1 and ${maxRank}...`}
              onBlur={(event) => validateField('rank', event.currentTarget, 'Rank')}
            />
            <div className="form-number-stepper">
              <button
                type="button"
                className="form-number-stepper-button"
                aria-label="Decrease proposed rank"
                disabled={rankValue === '1'}
                onClick={() => {
                  const nextRank = Math.max(1, Number(rankValue || 1) - 1)
                  setRankValue(String(nextRank))
                  setCopyStatus('idle')
                }}
              >
                <span className="form-number-stepper-triangle form-number-stepper-triangle-up" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="form-number-stepper-button"
                aria-label="Increase proposed rank"
                disabled={rankValue === String(maxRank)}
                onClick={() => {
                  const nextRank = Math.min(maxRank, Number(rankValue || 1) + 1)
                  setRankValue(String(nextRank))
                  setCopyStatus('idle')
                }}
              >
                <span className="form-number-stepper-triangle form-number-stepper-triangle-down" aria-hidden="true" />
              </button>
            </div>
          </div>
          <p id={`${fields.rank.id}-hint`} className="form-rank-hint">
            {typeLocked
              ? 'If changed, the ranks of other levels will be adjusted automatically!'
              : 'Levels currently placed at this rank and below will move down by one.'} This number should be between 1 and {maxRank}
          </p>
        </FormField>

        <div className="form-copyable-field form-section-full">
          <span className="form-copyable-label">Copyable Changelog Message</span>
          <div className="form-copyable-controls">
            <textarea
              aria-label="Copyable Changelog Message"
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
              {isCopying ? 'Copying…' : copyStatus === 'copied' ? 'Copied!' : 'Copy to Clipboard'}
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
          disabled={pending}
        >
          {pending ? `${submitLabel}…` : submitLabel}
        </button>
      </div>

      <Dialog
        dialogRef={copyDialog}
        titleId={`${copyDialogId}-title`}
        descriptionId={`${copyDialogId}-detail`}
        busy={isCopying || pending}
        onClose={() => setIsCopyConfirmationOpen(false)}
      >
        <h2 id={`${copyDialogId}-title`} className="admin-confirmation-title">Copy the changelog before saving?</h2>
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
            Keep editing
          </button>
          <button
            type="button"
            className="admin-confirmation-cancel"
            disabled={isCopying || pending}
            onClick={submitAfterCopyConfirmation}
          >
            Save without copying
          </button>
          <button
            type="button"
            className="admin-confirmation-save"
            disabled={isCopying || pending}
            onClick={async () => {
              if (await copyChangelogMessage()) submitAfterCopyConfirmation()
            }}
          >
            {isCopying ? 'Copying…' : 'Copy and save'}
          </button>
        </div>
      </Dialog>
    </form>
  )
}

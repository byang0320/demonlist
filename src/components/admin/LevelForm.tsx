'use client' 

import { type FormEvent, useActionState, useEffect, useId, useRef, useState } from 'react'

import {
  createLevelAction,
  type LevelActionState,
} from '@/app/admin/levels/new/actions'
import { useFormFieldValidation } from '@/components/admin/form-validation'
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

const inputClassName = 'form-input'

function getInputClassName(hasError: boolean, additionalClassName = '') {
  return [inputClassName, additionalClassName, hasError ? 'form-input-error' : '']
    .filter(Boolean)
    .join(' ')
}

function FieldError({ errors, id }: { errors?: string[]; id?: string }) {
  if (!errors?.length) {
    return null
  }

  return <p id={id} className="form-error" role="alert">{errors[0]}</p>
}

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
  const levelIdInputId = useId()
  const levelIdErrorId = `${levelIdInputId}-error`
  const changelogMessage = buildChangelogMessage({
    name: levelName,
    rankValue,
    levels: rankedLevels[type],
    originalRank: initialValues?.rank,
    levelType: type,
  })
  const { getErrors, validateField } = useFormFieldValidation<LevelFieldName>(state.fieldErrors)
  const fieldErrors = {
    ingameId: autofillError?.id === gdLevelId ? [autofillError.message] : getErrors('ingameId'),
    name: getErrors('name'),
    slug: getErrors('slug'),
    rank: getErrors('rank'),
    type: getErrors('type'),
    publishedBy: getErrors('publishedBy'),
    createdBy: getErrors('createdBy'),
    verifiedBy: getErrors('verifiedBy'),
    description: getErrors('description'),
    videoUrl: getErrors('videoUrl'),
  }
  const hasLevelIdError = Boolean(fieldErrors.ingameId?.length)

  useEffect(() => {
    if (state.formError || Object.keys(state.fieldErrors ?? {}).length > 0) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [state])

  useEffect(() => {
    const textarea = changelogTextareaRef.current

    if (!textarea) {
      return
    }

    textarea.style.height = 'auto'
    textarea.style.height = `${textarea.scrollHeight}px`
  }, [changelogMessage])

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
    if (!changelogMessage || isCopying) {
      return false
    }

    setIsCopying(true)

    try {
      await navigator.clipboard.writeText(changelogMessage)
      setCopyStatus('copied')
      return true
    } catch {
      setCopyStatus('error')
      return false
    } finally {
      setIsCopying(false)
    }
  }

  function submitAfterCopyConfirmation() {
    const form = formRef.current

    if (!form || pending) {
      return
    }

    bypassCopyConfirmationRef.current = true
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
      {state.formError && (
        <p
          className="form-error-summary"
          role="alert"
        >
          {state.formError}
        </p>
      )}

      <section className="form-section form-section-grid">
        <div className="form-section-full">
          <h2 className="form-section-title">Level Information</h2>
        </div>

        <div className={`form-row ${allowAutofill ? 'form-row-autofill' : ''}`}>
          <div>
            <label className="form-label block" htmlFor={levelIdInputId}>Level ID</label>
            <input
              id={levelIdInputId}
              autoComplete="off"
              aria-describedby={hasLevelIdError ? levelIdErrorId : undefined}
              aria-invalid={hasLevelIdError || undefined}
              className={getInputClassName(hasLevelIdError)}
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
            <FieldError errors={fieldErrors.ingameId} id={levelIdErrorId} />
            {allowAutofill && (
              <div role="status">
                {autofillStatus === 'success' && (
                  <p className="form-success">Level information autofilled. You can edit any field before saving.</p>
                )}
              </div>
            )}
          </div>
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
              <p className="form-hint-no-margin">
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

        <label className="form-label">
          Name
          <input
            autoComplete="off"
            className={getInputClassName(Boolean(fieldErrors.name?.length))}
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
          <FieldError errors={fieldErrors.name} />
        </label>

        <label className="form-label">
          Slug
          <input
            autoComplete="off"
            className={getInputClassName(Boolean(fieldErrors.slug?.length))}
            name="slug"
            ref={slugInputRef}
            readOnly
            required
            maxLength={100}
            defaultValue={submittedValues?.slug ?? initialValues?.slug ?? ''}
            placeholder="No need to edit this manually!"
            onBlur={(event) => validateField('slug', event.currentTarget, 'Slug')}
          />
          <p className="form-hint">
            This will become the URL: /levels/{submittedValues?.slug ?? (slugPreview || '[slug]')}. If it is already taken, the publisher name will be appended automatically.
          </p>
          <FieldError errors={fieldErrors.slug} />
        </label>

        <label className="form-label">
          Level Type
          <select
            autoComplete="off"
            className={getInputClassName(Boolean(fieldErrors.type?.length))}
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
          <p className="form-hint">
            {typeLocked
              ? 'You cannot change the level type retroactively. Delete this and create a new level if you need to change the type.'
              : 'Make sure the correct level type is chosen; it cannot be changed later.'}
          </p>
          <FieldError errors={fieldErrors.type} />
        </label>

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

        <label className="form-label form-section-full">
          Published by
          <input autoComplete="off" className={getInputClassName(Boolean(fieldErrors.publishedBy?.length))} name="publishedBy" required maxLength={200} defaultValue={submittedValues?.publishedBy ?? initialValues?.publishedBy ?? ''} placeholder="e.g. APTeamOfficial" onBlur={(event) => validateField('publishedBy', event.currentTarget, 'Published by')} />
          <FieldError errors={fieldErrors.publishedBy} />
        </label>

        <label className="form-label">
          Created by
          <input autoComplete="off" className={getInputClassName(Boolean(fieldErrors.createdBy?.length))} name="createdBy" maxLength={200} defaultValue={submittedValues?.createdBy ?? initialValues?.createdBy ?? ''} placeholder="e.g. Riot and more (optional)" onBlur={(event) => validateField('createdBy', event.currentTarget, 'Created by')}/>
          <FieldError errors={fieldErrors.createdBy} />
        </label>

        <label className="form-label">
          Verified by
          <input autoComplete="off" className={getInputClassName(Boolean(fieldErrors.verifiedBy?.length))} name="verifiedBy" maxLength={200} defaultValue={submittedValues?.verifiedBy ?? initialValues?.verifiedBy ?? ''} placeholder="e.g. DoSh7t (optional)" onBlur={(event) => validateField('verifiedBy', event.currentTarget, 'Verified by')} />
          <FieldError errors={fieldErrors.verifiedBy} />
        </label>

        <label className="form-label form-section-full">
          Level Description (copied from in-game)
          <textarea autoComplete="off" className={getInputClassName(Boolean(fieldErrors.description?.length), 'form-textarea-small')} name="description" maxLength={5000} defaultValue={submittedValues?.description ?? initialValues?.description ?? ''} placeholder="e.g. Sequel to the legendary Sonic Wave by Cyclic. Verified by DoSh7t. Made by APTeam. (v1.3) (optional)" onBlur={(event) => validateField('description', event.currentTarget, 'Description')} />
          <FieldError errors={fieldErrors.description} />
        </label>

        <label className="form-label form-section-full">
          Level Verification Video (YouTube link)
          <input autoComplete="off" className={getInputClassName(Boolean(fieldErrors.videoUrl?.length))} name="videoUrl" type="url" defaultValue={submittedValues?.videoUrl ?? initialValues?.videoUrl ?? ''} placeholder="Paste the official verification video link from YouTube. (optional)" onBlur={(event) => validateField('videoUrl', event.currentTarget, 'Video URL')} />
          <FieldError errors={fieldErrors.videoUrl} />
        </label>
      </section>

      <section className="form-section form-section-grid">
        <div className="form-section-full">
          <h2 className="form-section-title">Proposed Rank</h2>
        </div>

          <label className="form-label form-section-full">
            Proposed Rank
          <div className="form-number-control">
            <input
              autoComplete="off"
              className={getInputClassName(Boolean(fieldErrors.rank?.length), 'form-number-input')}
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
          <p className="form-rank-hint">
            {typeLocked
              ? 'If changed, the ranks of other levels will be adjusted automatically!'
              : 'Levels currently placed at this rank and below will move down by one.'} This number should be between 1 and {maxRank}
          </p>
          <FieldError errors={fieldErrors.rank} />
        </label>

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

      {isCopyConfirmationOpen ? (
        <div
          className="admin-confirmation-backdrop"
          role="presentation"
          onClick={() => setIsCopyConfirmationOpen(false)}
        >
          <div
            className="admin-confirmation-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="level-copy-confirmation-title"
            aria-describedby="level-copy-confirmation-detail"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="level-copy-confirmation-title" className="admin-confirmation-title">
              Hold Up!
            </h2>
            <p id="level-copy-confirmation-detail" className="admin-confirmation-detail">
              It looks like you changed the placement of this level and didn&apos;t copy the changelog message. Do you want to copy the changelog message to send it in the Discord?
            </p>
            <div className="admin-confirmation-actions">
              <button
                type="button"
                className="admin-confirmation-cancel"
                onClick={submitAfterCopyConfirmation}
              >
                No, just save
              </button>
              <button
                type="button"
                className="admin-confirmation-save"
                disabled={isCopying}
                onClick={async () => {
                  if (await copyChangelogMessage()) {
                    submitAfterCopyConfirmation()
                  }
                }}
              >
                Yes, copy and save
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </form>
  )
}

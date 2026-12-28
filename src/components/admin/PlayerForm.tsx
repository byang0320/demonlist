'use client'

import { useActionState, useRef, useState } from 'react'

import {
  createPlayerAction,
  type PlayerActionState,
} from '@/app/admin/players/new/actions'
import { FormErrorSummary, FormField, inputProps } from '@/components/admin/form-fields'
import { useFormFieldValidation } from '@/components/admin/form-validation'
import { slugify } from '@/lib/slugs'
import { countries } from '@/lib/countries'

export type PlayerFormValues = {
  name: string
  slug: string
  bio: string | null
  avatarUrl: string | null
  youtubeUrl: string | null
  twitchUrl: string | null
  discordHandle: string | null
  twitterUrl: string | null
  country1: string | null
  country2: string | null
}

type PlayerFormAction = (
  previousState: PlayerActionState,
  formData: FormData,
) => Promise<PlayerActionState>

type PlayerFieldName = keyof NonNullable<PlayerActionState['fieldErrors']>

export default function PlayerForm({
  action = createPlayerAction,
  initialValues,
  submitLabel = 'Create',
}: {
  action?: PlayerFormAction
  initialValues?: PlayerFormValues
  submitLabel?: string
}) {
  const [state, formAction, pending] = useActionState(action, {})
  const slugInputRef = useRef<HTMLInputElement>(null)
  const [slugPreview, setSlugPreview] = useState(initialValues?.slug ?? '')
  const [country1, setCountry1] = useState(initialValues?.country1 ?? '')
  const submittedValues = state.values
  const { fieldId, getField, validateField } = useFormFieldValidation<PlayerFieldName>(state.fieldErrors)
  const fields = {
    name: getField('name'),
    slug: getField('slug'),
    bio: getField('bio'),
    avatarUrl: getField('avatarUrl'),
    discordHandle: getField('discordHandle'),
    youtubeUrl: getField('youtubeUrl'),
    twitchUrl: getField('twitchUrl'),
    twitterUrl: getField('twitterUrl'),
    country1: getField('country1'),
    country2: getField('country2'),
  }

  return (
    <form
      key={submittedValues ? JSON.stringify(submittedValues) : 'initial'}
      action={formAction}
      autoComplete="off"
      className="form-layout"
      noValidate
    >
      <FormErrorSummary
        result={state}
        fieldId={(name) => (name === 'country2' && !country1) || !(name in fields) ? undefined : fieldId(name)}
      />

      <section className="form-section form-section-grid">
        <div className="form-section-full">
          <h2 className="form-section-title">Player Information</h2>
        </div>

        <FormField field={fields.name} label="Name">
          <input
            autoComplete="off"
            {...inputProps(fields.name)}
            name="name"
            onChange={(event) => {
              const nextSlug = slugify(event.target.value)
              setSlugPreview(nextSlug)
              if (slugInputRef.current) {
                slugInputRef.current.value = nextSlug
              }
            }}
            onBlur={(event) => validateField('name', event.currentTarget, 'Name')}
            placeholder="e.g. Viprin"
            required
            maxLength={200}
            defaultValue={submittedValues?.name ?? initialValues?.name ?? ''}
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
            This will become your profile URL: /players/{submittedValues?.slug ?? (slugPreview || '[slug]')}
          </p>
        </FormField>

        <FormField field={fields.bio} label="Bio" className="form-section-full">
          <textarea
            autoComplete="off"
            {...inputProps(fields.bio, 'form-textarea')}
            name="bio"
            maxLength={5000}
            defaultValue={submittedValues?.bio ?? initialValues?.bio ?? ''}
            placeholder="Write a short biography for this player (optional)"
            onBlur={(event) => validateField('bio', event.currentTarget, 'Bio')}
          />
        </FormField>

        <FormField field={fields.avatarUrl} label="Avatar URL" className="form-section-full">
          <input
            autoComplete="off"
            {...inputProps(fields.avatarUrl, undefined, `${fields.avatarUrl.id}-hint`)}
            name="avatarUrl"
            type="url"
            defaultValue={submittedValues?.avatarUrl ?? initialValues?.avatarUrl ?? ''}
            placeholder="Paste an image link... (to be changed) (optional)"
            onBlur={(event) => validateField('avatarUrl', event.currentTarget, 'Avatar URL')}
          />
          <p id={`${fields.avatarUrl.id}-hint`} className="form-hint-leading">
            Any image link from the internet will work, but I&apos;ve found that Twitter has the highest quality. To use your Twitter profile picture, navigate to your Twitter profile, right click on the profile picture and click &quot;Copy image address&quot;. In the future, I might add the option to upload your own profile picture here... there just isn&apos;t enough database storage space to currently do that.
          </p>
        </FormField>

        <FormField field={fields.discordHandle} label="Discord username">
          <input
            autoComplete="off"
            {...inputProps(fields.discordHandle)}
            name="discordHandle"
            type="text"
            maxLength={100}
            defaultValue={submittedValues?.discordHandle ?? initialValues?.discordHandle ?? ''}
            placeholder="e.g. player.1234 (optional)"
            onBlur={(event) => validateField('discordHandle', event.currentTarget, 'Discord username')}
          />
        </FormField>

        <FormField field={fields.youtubeUrl} label="YouTube URL">
          <input
            autoComplete="off"
            {...inputProps(fields.youtubeUrl)}
            name="youtubeUrl"
            type="url"
            defaultValue={submittedValues?.youtubeUrl ?? initialValues?.youtubeUrl ?? ''}
            placeholder="Paste a YouTube channel link... (optional)"
            onBlur={(event) => validateField('youtubeUrl', event.currentTarget, 'YouTube URL')}
          />
        </FormField>

        <FormField field={fields.twitchUrl} label="Twitch URL">
          <input
            autoComplete="off"
            {...inputProps(fields.twitchUrl)}
            name="twitchUrl"
            type="url"
            defaultValue={submittedValues?.twitchUrl ?? initialValues?.twitchUrl ?? ''}
            placeholder="Paste a Twitch channel link... (optional)"
            onBlur={(event) => validateField('twitchUrl', event.currentTarget, 'Twitch URL')}
          />
        </FormField>

        <FormField field={fields.twitterUrl} label="Twitter URL">
          <input
            autoComplete="off"
            {...inputProps(fields.twitterUrl)}
            name="twitterUrl"
            type="url"
            defaultValue={submittedValues?.twitterUrl ?? initialValues?.twitterUrl ?? ''}
            placeholder="Paste a Twitter/X profile link... (optional)"
            onBlur={(event) => validateField('twitterUrl', event.currentTarget, 'Twitter URL')}
          />
        </FormField>

        <FormField field={fields.country1} label="Country">
          <select
            autoComplete="off"
            {...inputProps(fields.country1)}
            name="country1"
            onChange={(event) => setCountry1(event.target.value)}
            onBlur={(event) => validateField('country1', event.currentTarget, 'Country')}
            defaultValue={submittedValues?.country1 ?? initialValues?.country1 ?? ''}
          >
            <option value="">Select a country (optional)</option>
            {countries.map((country) => (
              <option key={country.code} value={country.code}>
                {country.name} ({country.code})
              </option>
            ))}
          </select>
        </FormField>

        {country1 && (
          <FormField field={fields.country2} label="Country 2">
            <select
              autoComplete="off"
              {...inputProps(fields.country2)}
              name="country2"
              onBlur={(event) => validateField('country2', event.currentTarget, 'Country 2')}
              defaultValue={submittedValues?.country2 ?? initialValues?.country2 ?? ''}
            >
              <option value="">Select a second country (optional)</option>
              {countries.filter((country) => country.code !== country1).map((country) => (
                <option key={country.code} value={country.code}>
                  {country.name} ({country.code})
                </option>
              ))}
            </select>
          </FormField>
        )}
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
    </form>
  )
}

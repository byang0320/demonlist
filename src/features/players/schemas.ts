import { z } from 'zod'

import { ISO_COUNTRY_CODES } from '@/lib/countries'

const optionalText = (max: number) =>
  z.preprocess(
    (value) => (value === '' ? null : value),
    z.string().trim().max(max).nullable().optional(),
  )

const optionalUrl = z.preprocess(
  (value) => (value === '' ? null : value),
  z.url().nullable().optional(),
)

const optionalCountry = z.preprocess(
  (value) => {
    if (value === '') {
      return null
    }

    return typeof value === 'string' ? value.toUpperCase() : value
  },
  z.enum(ISO_COUNTRY_CODES).nullable().optional(),
)

export const playerProfileNameError = 'Use at least one letter A–Z or a number in the name to create a profile link.'
export const playerProfileConflictError = 'This profile link is already in use. Choose a different name.'

export const playerFieldsSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(200),
  bio: optionalText(5_000),
  avatarUrl: optionalUrl,
  discordHandle: optionalText(100),
  youtubeUrl: optionalUrl,
  twitchUrl: optionalUrl,
  twitterUrl: optionalUrl,
  country1: optionalCountry,
  country2: optionalCountry,
}).superRefine((values, context) => {
  if (values.country2 && !values.country1) {
    context.addIssue({
      code: 'custom',
      path: ['country2'],
      message: 'Choose Country 1 before selecting Country 2',
    })
  }

  if (values.country1 && values.country1 === values.country2) {
    context.addIssue({
      code: 'custom',
      path: ['country2'],
      message: 'Country 2 must be different from Country 1',
    })
  }
})

export const createPlayerSchema = playerFieldsSchema

export const updatePlayerSchema = playerFieldsSchema.extend({
  id: z.string().trim().min(1, 'Player ID is required'),
})

export type PlayerFields = z.infer<typeof playerFieldsSchema>
export type CreatePlayerInput = PlayerFields & { slug: string }
export type UpdatePlayerInput = z.infer<typeof updatePlayerSchema> & { slug: string }

export type PlayerFormSubmittedValues = Partial<Record<keyof PlayerFields, string>>

const playerFormFields: (keyof PlayerFields)[] = [
  'name',
  'bio',
  'avatarUrl',
  'discordHandle',
  'youtubeUrl',
  'twitchUrl',
  'twitterUrl',
  'country1',
  'country2',
]

export function getPlayerFormSubmittedValues(formData: FormData): PlayerFormSubmittedValues {
  return Object.fromEntries(
    playerFormFields.flatMap((field) => {
      const value = formData.get(field)
      return typeof value === 'string' ? [[field, value]] : []
    }),
  ) as PlayerFormSubmittedValues
}

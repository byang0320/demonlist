'use server'

import { cookies } from 'next/headers'

import { isBackgroundPattern } from '@/lib/background-patterns'
import { isDateFormat } from '@/lib/date-formats'
import { backgroundPatternCookie, dateFormatCookie } from '@/lib/site-preferences'

export async function savePreferences(formData: FormData) {
  const dateFormat = formData.get('dateFormat')
  const backgroundPattern = formData.get('backgroundPattern')
  if (!isDateFormat(dateFormat) || !isBackgroundPattern(backgroundPattern)) return false

  const cookieStore = await cookies()
  const options = {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 365 * 24 * 60 * 60,
  } as const
  cookieStore.set(dateFormatCookie, dateFormat, options)
  cookieStore.set(backgroundPatternCookie, backgroundPattern, options)

  return true
}

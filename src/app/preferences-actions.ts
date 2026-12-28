'use server'

import { cookies } from 'next/headers'

import { isDateFormat } from '@/lib/date-formats'
import { dateFormatCookie } from '@/lib/date-preference'

export async function saveDateFormat(formData: FormData) {
  const format = formData.get('dateFormat')
  if (!isDateFormat(format)) return false

  const cookieStore = await cookies()
  cookieStore.set(dateFormatCookie, format, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 365 * 24 * 60 * 60,
  })

  return true
}

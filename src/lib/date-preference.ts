import { cookies } from 'next/headers'

import { defaultDateFormat, isDateFormat } from '@/lib/date-formats'

export const dateFormatCookie = 'date-format'

export async function getDateFormat() {
  const value = (await cookies()).get(dateFormatCookie)?.value
  return isDateFormat(value) ? value : defaultDateFormat
}

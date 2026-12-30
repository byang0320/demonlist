import { cookies } from 'next/headers'

import { defaultBackgroundPattern, isBackgroundPattern, type BackgroundPattern } from '@/lib/background-patterns'
import { defaultDateFormat, isDateFormat, type DateFormat } from '@/lib/date-formats'

export const dateFormatCookie = 'date-format'
export const backgroundPatternCookie = 'background-pattern'

export type SitePreferences = {
  dateFormat: DateFormat
  backgroundPattern: BackgroundPattern
}

export async function getSitePreferences(): Promise<SitePreferences> {
  const cookieStore = await cookies()
  const dateFormat = cookieStore.get(dateFormatCookie)?.value
  const backgroundPattern = cookieStore.get(backgroundPatternCookie)?.value

  return {
    dateFormat: isDateFormat(dateFormat) ? dateFormat : defaultDateFormat,
    backgroundPattern: isBackgroundPattern(backgroundPattern) ? backgroundPattern : defaultBackgroundPattern,
  }
}

export async function getDateFormat() {
  return (await getSitePreferences()).dateFormat
}

const dateParts = {
  'mm/dd/yyyy': ['month', 'day', 'year'],
  'dd/mm/yyyy': ['day', 'month', 'year'],
} as const

export type DateFormat = keyof typeof dateParts
export const dateFormats = Object.keys(dateParts) as DateFormat[]
export const defaultDateFormat: DateFormat = 'mm/dd/yyyy'

const shortMonth = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })

export function isDateFormat(value: unknown): value is DateFormat {
  return typeof value === 'string' && Object.hasOwn(dateParts, value)
}

export function addDateInputSeparators(input: string, format: DateFormat) {
  const segments = input.split('/')
  let remaining = segments.pop() ?? ''
  if (!/^\d+$/.test(remaining)) return input

  for (const part of dateParts[format].slice(segments.length, -1)) {
    const width = part === 'year' ? 4 : 2
    if (remaining.length < width) break

    segments.push(remaining.slice(0, width))
    remaining = remaining.slice(width)
  }

  return [...segments, remaining].join('/')
}

export function formatDate(date: Date, format: DateFormat, padded = true) {
  const values = {
    year: String(date.getUTCFullYear()).padStart(4, '0'),
    month: String(date.getUTCMonth() + 1).padStart(padded ? 2 : 1, '0'),
    day: String(date.getUTCDate()).padStart(padded ? 2 : 1, '0'),
  }

  return dateParts[format].map((part) => values[part]).join('/')
}

export function formatDateWithShortMonth(date: Date, format: DateFormat) {
  const values = {
    year: date.getUTCFullYear(),
    month: shortMonth.format(date),
    day: date.getUTCDate(),
  }

  return dateParts[format].map((part, index) => {
    if (index === 0) return String(values[part])

    const separator = format === 'mm/dd/yyyy' && part === 'year' ? ', ' : ' '
    return `${separator}${values[part]}`
  }).join('')
}

// Undefined is invalid and null represents an omitted date.
export function parseDate(input: string, format: DateFormat): Date | null | undefined {
  const value = input.trim()
  if (!value) return null

  const segments = value.split('/')
  const parts = dateParts[format]
  if (segments.length !== parts.length) return undefined
  if (!parts.every((part, index) => (part === 'year' ? /^\d{4}$/ : /^\d{1,2}$/).test(segments[index]))) {
    return undefined
  }

  const { year, month, day } = Object.fromEntries(parts.map((part, index) => [part, Number(segments[index])]))
  if (year < 1) return undefined

  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? date
    : undefined
}

export function getAmbiguousDate(input: string, format: DateFormat) {
  const date = parseDate(input, format)
  if (!date) return null

  for (const otherFormat of dateFormats) {
    if (otherFormat === format) continue

    const alternative = parseDate(input, otherFormat)
    if (alternative && alternative.getTime() !== date.getTime()) {
      return { date, alternative }
    }
  }

  return null
}

export function invalidDateMessage(format: DateFormat) {
  return `Enter a valid date in ${format} format.`
}

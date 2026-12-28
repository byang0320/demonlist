import type { LevelType } from '@/features/levels/queries'

export type RouteSearchParams = Record<string, string | string[] | undefined>

export function getLevelMode(type: RouteSearchParams['type']): LevelType {
  return type === 'platformer' ? 'Platformer' : 'Classic'
}

export function toURLSearchParams(searchParams: RouteSearchParams) {
  const params = new URLSearchParams()

  for (const [key, values] of Object.entries(searchParams)) {
    for (const value of typeof values === 'string' ? [values] : values ?? []) {
      params.append(key, value)
    }
  }

  return params
}

export function withSearchParams(path: string, params: URLSearchParams) {
  const query = params.toString()
  return query ? `${path}?${query}` : path
}

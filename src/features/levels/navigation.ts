import type { LevelType } from '@/features/levels/queries'
import { slugify } from '@/lib/slugs'

export type RouteSearchParams = Record<string, string | string[] | undefined>

export function getLevelMode(type: RouteSearchParams['type']): LevelType {
  return type === 'platformer' ? 'Platformer' : 'Classic'
}

export function getAdminDemonlistPath(type: LevelType) {
  return type === 'Platformer' ? '/admin/demonlist?type=platformer' : '/admin/demonlist'
}

export function getLevelProfileSlug(name: string, savedLevel?: { name: string; slug: string }) {
  if (savedLevel && name.trim() === savedLevel.name.trim()) return savedLevel.slug

  return slugify(name).replace(/-$/, '')
}

export function getLevelSlugCandidate(baseSlug: string, publishedBy: string, attempt: number) {
  if (attempt === 0) return baseSlug

  const numericSuffix = attempt > 1 ? `-${attempt}` : ''
  const maxLength = 100 - numericSuffix.length
  const publisherSlug = (slugify(publishedBy) || 'publisher').slice(0, maxLength - 2).replace(/-$/, '')
  const nameSlug = baseSlug.slice(0, maxLength - publisherSlug.length - 1).replace(/-$/, '')
  return `${nameSlug}-${publisherSlug}${numericSuffix}`
}

export function getLevelSlugPreview(
  name: string,
  publishedBy: string,
  takenSlugs: ReadonlySet<string>,
  savedLevel?: { name: string; slug: string },
) {
  const baseSlug = getLevelProfileSlug(name, savedLevel)
  if (!baseSlug || baseSlug === savedLevel?.slug || !takenSlugs.has(baseSlug)) return baseSlug
  if (!publishedBy.trim()) return `${baseSlug}-[publisher-here]`

  for (let attempt = 1; ; attempt++) {
    const candidate = getLevelSlugCandidate(baseSlug, publishedBy, attempt)
    if (!takenSlugs.has(candidate)) return candidate
  }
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

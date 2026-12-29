import { readCompletionSort, readCompletionSortDirection } from '@/features/completions/view'
import type { RouteSearchParams } from '@/features/levels/navigation'
import { slugify } from '@/lib/slugs'

export const playerProfileSource = 'player-profile'

export function getPlayerProfileSlug(name: string, savedPlayer?: { name: string; slug: string }) {
  if (savedPlayer && name.trim() === savedPlayer.name.trim()) return savedPlayer.slug

  return slugify(name).replace(/-$/, '')
}

export function getPlayerProfileViewParams({
  type,
  sort,
  dir,
}: RouteSearchParams) {
  const params = new URLSearchParams()

  if (type === 'platformer') {
    params.set('type', type)
  }

  const validSort = readCompletionSort('player', sort)
  if (validSort) {
    params.set('sort', validSort)
    if (typeof dir === 'string' && readCompletionSortDirection(dir)) params.set('dir', dir)
  }

  return params
}

export function getAdminPlayerProfilePath(slug: string, viewQuery = '') {
  const path = `/admin/players/${encodeURIComponent(slug)}`
  return viewQuery ? `${path}?${viewQuery}` : path
}

export function getAdminPlayerEditPath(slug: string, searchParams: RouteSearchParams) {
  const params = getPlayerProfileViewParams(searchParams)
  params.set('from', playerProfileSource)
  return `${getAdminPlayerProfilePath(slug)}/edit?${params}`
}

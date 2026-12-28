import { readCompletionSort, readCompletionSortDirection } from '@/features/completions/view'
import type { RouteSearchParams } from '@/features/levels/navigation'

export const playerProfileSource = 'player-profile'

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

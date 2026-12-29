import { withSearchParams, type RouteSearchParams } from '@/features/levels/navigation'

export type CompletionListFilters = {
  search: string
  levelId: string
  playerId: string
}

const completionListPath = '/admin/completions'

export function readCompletionListFilters({ search, levelId, playerId }: RouteSearchParams): CompletionListFilters {
  return {
    search: typeof search === 'string' ? search.trim() : '',
    levelId: typeof levelId === 'string' ? levelId.trim() : '',
    playerId: typeof playerId === 'string' ? playerId.trim() : '',
  }
}

function getCompletionListParams(filters: CompletionListFilters) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(readCompletionListFilters(filters))) {
    if (value) params.set(key, value)
  }
  return params
}

export function getAdminCompletionsPath(filters: CompletionListFilters) {
  return withSearchParams(completionListPath, getCompletionListParams(filters))
}

export function getAdminCompletionEditPath(id: string, filters: CompletionListFilters) {
  return withSearchParams(`${completionListPath}/${encodeURIComponent(id)}/edit`, getCompletionListParams(filters))
}

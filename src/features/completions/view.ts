import type { LevelCompletionSort } from '@/features/levels/queries'
import type { PlayerCompletionSort } from '@/features/players/queries'

export type CompletionView = 'level' | 'player'
export type CompletionSort = LevelCompletionSort | PlayerCompletionSort
export type CompletionSortDirection = 'ascending' | 'descending'

export function readCompletionSort(view: CompletionView, value: unknown): CompletionSort | undefined {
  if (value === 'alphabetically') return 'alphabetical'
  if (value === 'date' || value === 'alphabetical' || (view === 'player' && value === 'rank')) return value
}

export function readCompletionSortDirection(value: unknown): CompletionSortDirection | undefined {
  if (value === 'asc') return 'ascending'
  if (value === 'desc') return 'descending'
}

export function writeCompletionSort(params: URLSearchParams, sort: CompletionSort, direction: CompletionSortDirection) {
  params.set('sort', sort)
  params.set('dir', direction === 'ascending' ? 'asc' : 'desc')
}

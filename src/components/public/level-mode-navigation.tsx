import Link from 'next/link'

import { toURLSearchParams, withSearchParams, type RouteSearchParams } from '@/features/levels/navigation'
import type { LevelType } from '@/features/levels/queries'

const modes: LevelType[] = ['Classic', 'Platformer']

export function LevelModeNavigation({
  path,
  searchParams,
  mode,
  counts,
}: {
  path: string
  searchParams: RouteSearchParams
  mode: LevelType
  counts: Record<LevelType, number>
}) {
  return (
    <nav className="level-mode-navigation" aria-label="Level mode">
      {modes.map((option) => {
        const params = toURLSearchParams(searchParams)
        if (option === 'Platformer') params.set('type', 'platformer')
        else params.delete('type')

        return (
          <Link
            key={option}
            className="level-mode-link"
            aria-current={mode === option ? 'page' : undefined}
            href={withSearchParams(path, params)}
            scroll={false}
            prefetch={false}
          >
            {option} ({counts[option]})
          </Link>
        )
      })}
    </nav>
  )
}

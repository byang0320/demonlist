import type { Metadata } from 'next'

import { PlayerProfile } from '@/components/public/player-profile'
import { getPlayerBySlugWithLevels } from '@/features/players/queries'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const player = await getPlayerBySlugWithLevels(slug)

  return {
    title: player?.name ?? 'Player Profile',
    description: player
      ? `View ${player.name}'s completed Geometry Dash levels.`
      : 'View a player profile and completed Geometry Dash levels.',
  }
}

export const dynamic = 'force-dynamic'

export default async function PlayerProfilePage({
  params,
  searchParams,
}: PageProps<'/players/[slug]'>) {
  return <PlayerProfile slug={(await params).slug} searchParams={await searchParams} />
}

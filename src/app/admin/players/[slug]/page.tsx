import type { Metadata } from 'next'

import { PlayerProfile } from '@/components/public/player-profile'
import { getPlayerForAdminBySlug } from '@/features/players/queries'
import { requireAdminPage } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function generateMetadata({
  params,
}: PageProps<'/admin/players/[slug]'>): Promise<Metadata> {
  await requireAdminPage()
  const player = await getPlayerForAdminBySlug((await params).slug)

  return { title: player?.name ?? 'Player Profile' }
}

export default async function AdminPlayerProfilePage({
  params,
  searchParams,
}: PageProps<'/admin/players/[slug]'>) {
  await requireAdminPage()
  return <PlayerProfile slug={(await params).slug} searchParams={await searchParams} isAdmin />
}

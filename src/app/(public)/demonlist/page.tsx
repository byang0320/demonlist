import { DemonList } from '@/components/public/demon-list'
import type { RouteSearchParams } from '@/features/levels/navigation'

export const metadata = {
  title: 'Demonlist',
  description: 'Browse the Classic and Platformer Stream VC demonlists.',
}

export const dynamic = 'force-dynamic'

export default async function DemonListPage({
  searchParams,
}: {
  searchParams: Promise<RouteSearchParams>
}) {
  return <DemonList searchParams={await searchParams} />
}

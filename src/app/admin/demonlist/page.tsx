import { AdminDemonList } from '@/components/public/demon-list'
import type { RouteSearchParams } from '@/features/levels/navigation'

export const metadata = { title: 'Demonlist' }

export const dynamic = 'force-dynamic'

export default async function AdminDemonListPage({
  searchParams,
}: {
  searchParams: Promise<RouteSearchParams>
}) {
  return <AdminDemonList searchParams={await searchParams} />
}

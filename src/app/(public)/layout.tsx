import type { ReactNode } from 'react'

import PublicAdminOverlay from '@/components/public/public-admin-overlay'

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <PublicAdminOverlay />
    </>
  )
}

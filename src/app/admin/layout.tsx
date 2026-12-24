import type { ReactNode } from 'react'
import type { Metadata } from 'next'

import AdminAuthControls from '@/components/admin/auth-controls'
import { requireAdminPage } from '@/lib/auth'

export const metadata: Metadata = {
  title: {
    template: '(Admin) %s | Stream VC Demonlist',
    default: '(Admin) Demonlist',
  },
  description: 'Admin tools for the Stream VC Geometry Dash demonlist.',
}

export default async function AdminLayout({
  children,
}: {
  children: ReactNode
}) {
  await requireAdminPage()

  return (
    <>
      <div className="admin-auth-overlay">
        <div className="admin-auth-overlay-inner">
          <AdminAuthControls />
        </div>
      </div>
      {children}
    </>
  )
}

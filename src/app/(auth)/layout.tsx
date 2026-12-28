import type { ReactNode } from 'react'
import type { Metadata } from 'next'

import { SiteShell } from '@/components/site-shell'

export const metadata: Metadata = {
  title: '(Admin) Login',
  description: 'Sign in to manage the Stream VC Geometry Dash demonlist.',
}

export default function AuthLayout({ children }: { children: ReactNode }) {
  return <SiteShell>{children}</SiteShell>
}

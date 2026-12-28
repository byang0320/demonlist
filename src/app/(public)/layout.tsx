import type { ReactNode } from 'react'
import Link from 'next/link'

import { SiteShell } from '@/components/site-shell'

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <SiteShell actions={<Link href="/admin" className="site-utility-button" prefetch={false}>Admin</Link>}>
      {children}
    </SiteShell>
  )
}

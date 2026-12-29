import Link from 'next/link'

import { MissingPage } from '@/components/page-recovery'
import { SiteShell } from '@/components/site-shell'

export default function NotFound() {
  return (
    <SiteShell actions={<Link href="/admin" className="site-utility-button" prefetch={false}>Admin</Link>}>
      <MissingPage title="Page not found" href="/" label="Back to home" />
    </SiteShell>
  )
}

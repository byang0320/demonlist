'use client'

import { PageLoadError } from '@/components/page-load-error'
import { SiteShell } from '@/components/site-shell'

export default function Error({ unstable_retry }: { unstable_retry: () => void }) {
  return (
    <SiteShell>
      <PageLoadError unstable_retry={unstable_retry} />
    </SiteShell>
  )
}

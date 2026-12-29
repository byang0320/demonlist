'use client'

import './globals.css'

import { PageLoadError } from '@/components/page-load-error'

export default function GlobalError({ unstable_retry }: { unstable_retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <title>Page Unavailable | Stream VC Demonlist</title>
        <div className="site-content min-h-dvh">
          <PageLoadError unstable_retry={unstable_retry} />
        </div>
      </body>
    </html>
  )
}

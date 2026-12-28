import type { ReactNode } from 'react'

import { SiteHeader } from '@/components/site-header'

export function SiteShell({ children, admin = false, actions }: {
  children: ReactNode
  admin?: boolean
  actions?: ReactNode
}) {
  return (
    <div className="site-shell">
      <a href="#main-content" className="site-skip-link">Skip to content</a>
      <SiteHeader admin={admin} actions={actions} />
      <div id="main-content" className="site-content" tabIndex={-1}>
        {children}
      </div>
    </div>
  )
}

import Link from 'next/link'
import type { ReactNode } from 'react'

export function RecoveryView({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="public-page">
      <div className="content-width grid justify-items-start gap-4">
        <h1 className="recovery-title">{title}</h1>
        {children}
      </div>
    </main>
  )
}

export function MissingPage({ title, href, label }: { title: string; href: string; label: string }) {
  return (
    <RecoveryView title={title}>
      <Link href={href} className="recovery-action">{label}</Link>
    </RecoveryView>
  )
}

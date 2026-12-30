'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { PreferencesButton } from '@/components/public/preferences'

type NavigationLink = {
  label: string
  href: string
  section?: string
}

const publicLinks: NavigationLink[] = [
  { label: 'Demonlist', href: '/demonlist', section: '/levels' },
  { label: 'Players', href: '/#players', section: '/players' },
]

const adminLinks: NavigationLink[] = [
  { label: 'Dashboard', href: '/admin' },
  { label: 'Levels', href: '/admin/demonlist', section: '/admin/levels' },
  { label: 'Players', href: '/admin/players', section: '/admin/players' },
  { label: 'Completions', href: '/admin/completions', section: '/admin/completions' },
]

export function SiteHeader({ admin, actions }: { admin: boolean; actions?: ReactNode }) {
  const pathname = usePathname()

  return (
    <header className={admin ? 'site-header site-header-admin' : 'site-header'}>
      <div className="site-header-inner content-width">
        <Link href="/" className="site-brand" aria-current={pathname === '/' ? 'page' : undefined}>
          Stream VC Demonlist{admin && ' (Admin)'}
        </Link>
        <div className="site-header-actions">
          <PreferencesButton />
          {actions}
        </div>
        <nav className="site-navigation" aria-label={admin ? 'Admin Navigation' : 'Main Navigation'}>
          <ul>
            {(admin ? adminLinks : publicLinks).map(({ label, href, section }) => {
              const inSection = section && (pathname === section || pathname.startsWith(`${section}/`))
              const current = pathname === href ? 'page' : inSection ? 'location' : undefined

              return (
                <li key={href}>
                  <Link href={href} className="site-nav-link" aria-current={current}>
                    {label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
    </header>
  )
}

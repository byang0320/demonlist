import './globals.css'
import type { Metadata } from 'next'

import { PreferencesProvider } from '@/components/public/preferences'
import { getSitePreferences } from '@/lib/site-preferences'

export const metadata: Metadata = {
    title: {
        default: 'Stream VC Demonlist',
        template: '%s | Stream VC Demonlist',
    },
    description: 'The Stream VC Geometry Dash demonlist.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const preferences = await getSitePreferences()

    return (
        <html lang="en" data-background-pattern={preferences.backgroundPattern}>
        <body>
          <PreferencesProvider value={preferences}>
            {children}
          </PreferencesProvider>
        </body>
        </html>
    );
}

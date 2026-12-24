import './globals.css'
import type { Metadata } from 'next'

import FeedbackOverlay from '@/components/public/feedback-overlay'
import { DateFormatProvider } from '@/components/public/preferences'
import { getDateFormat } from '@/lib/date-preference'

export const metadata: Metadata = {
    title: {
        default: 'Stream VC Demonlist',
        template: '%s | Stream VC Demonlist',
    },
    description: 'The Stream VC Geometry Dash demonlist.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
    const dateFormat = await getDateFormat()

    return (
        <html lang="en">
        <body>
          <DateFormatProvider value={dateFormat}>
            {children}
            <FeedbackOverlay />
          </DateFormatProvider>
        </body>
        </html>
    );
}

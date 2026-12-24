import Link from 'next/link'

import { PreferencesButton } from '@/components/public/preferences'

export default function FeedbackOverlay() {
  return (
    <div className="feedback-overlay">
      <div className="feedback-overlay-inner">
        <Link href="https://www.youtube.com/watch?v=xvFZjo5PgG0" className="feedback-faint-link" target="_blank">
          Feedback
        </Link>
        <PreferencesButton />
      </div>
    </div>
  )
}

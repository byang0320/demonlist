'use client'

import { signIn } from 'next-auth/react'
import { useEffect, useRef, useState } from 'react'

import { ProcessingLabel } from '@/components/processing-label'

export function GoogleSignIn({ message }: { message: string | null }) {
  const inProgress = useRef(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    function restoreButton(event: PageTransitionEvent) {
      if (event.persisted) {
        inProgress.current = false
        setPending(false)
        setFailed(false)
      }
    }

    window.addEventListener('pageshow', restoreButton)
    return () => window.removeEventListener('pageshow', restoreButton)
  }, [])

  async function startSignIn() {
    if (inProgress.current) return

    inProgress.current = true
    setPending(true)

    try {
      await signIn('google', { callbackUrl: '/admin' })
    } catch {
      inProgress.current = false
      setFailed(true)
      setPending(false)
    }
  }

  const error = failed ? 'Couldn’t start Google sign-in. Please try again.' : message

  return (
    <div className="auth-sign-in">
      <button type="button" onClick={startSignIn} disabled={pending} className="google-button">
        <svg aria-hidden="true" className="google-icon" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M21.35 12.27c0-.72-.06-1.42-.18-2.09H12v3.96h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.69 2.91-4.18 2.91-7.26Z"
          />
          <path
            fill="#34A853"
            d="M12 21.6c2.63 0 4.84-.87 6.45-2.36l-3.14-2.45c-.87.58-1.98.92-3.31.92-2.54 0-4.7-1.72-5.47-4.03H3.28v2.53A9.74 9.74 0 0 0 12 21.6Z"
          />
          <path
            fill="#FBBC05"
            d="M6.53 13.68A5.86 5.86 0 0 1 6.22 12c0-.58.11-1.14.31-1.68V7.79H3.28A9.6 9.6 0 0 0 2.25 12c0 1.52.36 2.96 1.03 4.21l3.25-2.53Z"
          />
          <path
            fill="#EA4335"
            d="M12 6.29c1.43 0 2.72.49 3.73 1.46l2.8-2.8C16.84 3.38 14.63 2.4 12 2.4a9.74 9.74 0 0 0-8.72 5.39l3.25 2.53C7.3 8.01 9.46 6.29 12 6.29Z"
          />
        </svg>
        {pending ? <ProcessingLabel>Connecting to Google</ProcessingLabel> : 'Continue with Google'}
      </button>
      {error && <p className="form-error-summary" role="alert">{error}</p>}
      <span className="sr-only" role="status">{pending ? 'Connecting to Google' : ''}</span>
    </div>
  )
}

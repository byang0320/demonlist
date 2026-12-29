'use client'

import { useTransition } from 'react'

import { RecoveryView } from '@/components/page-recovery'

export function PageLoadError({ unstable_retry }: { unstable_retry: () => void }) {
  const [pending, startTransition] = useTransition()

  return (
    <RecoveryView title="Couldn’t load this page">
      <button
        type="button"
        className="recovery-action"
        disabled={pending}
        onClick={() => startTransition(unstable_retry)}
      >
        {pending ? 'Trying again…' : 'Try again'}
      </button>
    </RecoveryView>
  )
}

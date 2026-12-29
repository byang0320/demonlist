'use client'

import { useTransition } from 'react'

import { RecoveryView } from '@/components/page-recovery'
import { ProcessingLabel } from '@/components/processing-label'

export function PageLoadError({ unstable_retry }: { unstable_retry: () => void }) {
  const [pending, startTransition] = useTransition()

  return (
    <RecoveryView title="Couldn’t Load This Page">
      <button
        type="button"
        className="recovery-action"
        disabled={pending}
        onClick={() => startTransition(unstable_retry)}
      >
        {pending ? <ProcessingLabel>Trying Again</ProcessingLabel> : 'Try Again'}
      </button>
    </RecoveryView>
  )
}

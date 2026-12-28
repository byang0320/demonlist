'use client'

import { useState } from 'react'

export function PlayerAvatar({ name, url, size = 'compact' }: {
  name: string
  url: string | null
  size?: 'compact' | 'profile'
}) {
  const [imageStatus, setImageStatus] = useState<{ url: string; loaded: boolean } | null>(null)
  const current = imageStatus?.url === url ? imageStatus : null

  return (
    <span className={`player-avatar player-avatar-${size}`} aria-hidden="true">
      {[...name.trim()][0]?.toUpperCase() ?? '?'}
      {url && current?.loaded !== false && (
        // Avatars use player-supplied hosts and retain an initials fallback if loading fails.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={url}
          src={url}
          alt=""
          className={current?.loaded ? undefined : 'opacity-0'}
          loading={size === 'profile' ? 'eager' : 'lazy'}
          decoding="async"
          onLoad={() => setImageStatus({ url, loaded: true })}
          onError={() => setImageStatus({ url, loaded: false })}
        />
      )}
    </span>
  )
}

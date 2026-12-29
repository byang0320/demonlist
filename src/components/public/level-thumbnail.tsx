'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

import { getLevelThumbnailUrl } from '@/lib/level-thumbnails'

export function LevelThumbnail({
  levelId,
  loading,
}: {
  levelId: number
  loading?: 'eager' | 'lazy'
}) {
  const [imageStatus, setImageStatus] = useState<'loading' | 'loaded' | 'failed'>('loading')
  const imageRef = useRef<HTMLImageElement>(null)
  const attachImage = useCallback((image: HTMLImageElement | null) => {
    imageRef.current = image
    if (loading && image?.complete) {
      setImageStatus(image.naturalWidth ? 'loaded' : 'failed')
    }
  }, [loading])

  useEffect(() => {
    const image = imageRef.current

    if (loading || !image || image.complete || typeof IntersectionObserver === 'undefined') {
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          return
        }

        // Warm the browser cache shortly before the thumbnail enters view.
        const preloadImage = new window.Image()
        preloadImage.src = image.src
        observer.disconnect()
      },
      { rootMargin: '800px 0px' },
    )

    observer.observe(image)

    return () => observer.disconnect()
  }, [loading])

  if (imageStatus === 'failed') {
    return null
  }

  return (
    // This external image needs onError so unavailable level thumbnails can disappear cleanly.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={attachImage}
      src={getLevelThumbnailUrl(levelId)}
      alt=""
      className={loading && imageStatus !== 'loaded' ? 'level-thumbnail-image opacity-0' : 'level-thumbnail-image'}
      loading={loading ?? 'lazy'}
      onLoad={loading ? () => setImageStatus('loaded') : undefined}
      onError={() => setImageStatus('failed')}
    />
  )
}

export function LevelPlaceholder({ className }: { className: string }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 48 48" fill="none">
      <path
        d="M24 5 40.5 14.5v19L24 43 7.5 33.5v-19L24 5Z"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <path
        d="m15 18 9-5 9 5-9 5-9-5Zm0 7 9 5 9-5M15 25v7l9 5 9-5v-7"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

'use client'

import type { ReactNode, RefObject } from 'react'

export function showDialog(dialog: HTMLDialogElement | null) {
  if (!dialog || dialog.open) return
  dialog.showModal()
  dialog.querySelector<HTMLElement>('[data-dialog-initial-focus]')?.focus()
}

export function Dialog({
  dialogRef,
  titleId,
  descriptionId,
  busy = false,
  className,
  onClose,
  sitePreferences,
  children,
}: {
  dialogRef: RefObject<HTMLDialogElement | null>
  titleId: string
  descriptionId?: string
  busy?: boolean
  className?: string
  onClose?: () => void
  sitePreferences?: boolean
  children: ReactNode
}) {
  return (
    <dialog
      ref={dialogRef}
      className={className ? `modal-dialog ${className}` : 'modal-dialog'}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      aria-busy={busy || undefined}
      data-site-preferences={sitePreferences || undefined}
      onCancel={(event) => {
        if (busy) event.preventDefault()
      }}
      onClick={(event) => {
        const dialog = event.currentTarget
        if (busy || event.target !== dialog) return

        const { left, right, top, bottom } = dialog.getBoundingClientRect()
        const { clientX, clientY } = event
        if (clientX < left || clientX > right || clientY < top || clientY > bottom) dialog.close()
      }}
      onClose={onClose}
    >
      {children}
    </dialog>
  )
}

'use client'

import { signOut } from 'next-auth/react'

export default function AdminAuthControls() {
  return (
    <button
      type="button"
      onClick={(event) => {
        if (!event.defaultPrevented) void signOut({ callbackUrl: '/admin/login' })
      }}
      className="site-utility-button"
    >
      Sign out
    </button>
  )
}

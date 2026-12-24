import Link from 'next/link'

export default function PublicAdminOverlay() {
  return (
    <div className="home-admin-overlay">
      <div className="home-admin-overlay-inner">
        <Link href="/admin" className="admin-faint-link">
          Admin
        </Link>
      </div>
    </div>
  )
}

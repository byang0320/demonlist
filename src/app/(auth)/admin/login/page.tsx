import { GoogleSignIn } from '@/components/admin/google-sign-in'

export default async function AdminLoginPage({ searchParams }: PageProps<'/admin/login'>) {
  const { error } = await searchParams
  const errorCode = Array.isArray(error) ? error[0] : error
  const message = errorCode === 'AccessDenied' || errorCode === 'unauthorized'
    ? 'This Google account doesn’t have admin access. Try an authorized account.'
    : errorCode ? 'Google sign-in couldn’t be completed. Please try again.' : null

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="admin-sign-in-title">
        <h1 id="admin-sign-in-title" className="auth-title">Admin Sign-In</h1>
        <GoogleSignIn message={message} />
      </section>
    </main>
  )
}

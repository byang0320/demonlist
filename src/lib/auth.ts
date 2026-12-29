import { getServerSession, type NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import { redirect } from 'next/navigation'
import { cache } from 'react'

import { isAdminEmail } from '@/lib/permissions'

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.AUTH_GOOGLE_ID ?? '',
      clientSecret: process.env.AUTH_GOOGLE_SECRET ?? '',
    }),
  ],
  secret: process.env.AUTH_SECRET,
  session: {
    strategy: 'jwt',
  },
  pages: {
    signIn: '/admin/login',
    error: '/admin/login',
  },
  callbacks: {
    async signIn({ user }) {
      return isAdminEmail(user.email)
    },
  },
}

export function getAdminSession() {
  return getServerSession(authOptions)
}

export const requireAdminPage = cache(async () => {
  const session = await getAdminSession()

  if (!session) {
    redirect('/admin/login')
  }

  if (!isAdminEmail(session.user?.email)) {
    redirect('/admin/login?error=unauthorized')
  }
})

export async function requireAdmin() {
  const session = await getAdminSession()

  if (!isAdminEmail(session?.user?.email)) {
    throw new Error('Administrator authorization required')
  }

  return session
}

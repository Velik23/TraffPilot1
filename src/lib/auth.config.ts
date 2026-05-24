import type { NextAuthConfig } from 'next-auth'

// Edge-compatible config — no DB, no pg, no crypto
// Used only in middleware for JWT validation
export const authConfig: NextAuthConfig = {
  pages: {
    signIn: '/login',
    error: '/login',
  },
  session: { strategy: 'jwt' },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user
      const PUBLIC_PATHS = ['/login', '/api/auth', '/api/webhook']
      const isPublic = PUBLIC_PATHS.some((p) => nextUrl.pathname.startsWith(p))
      if (isPublic || isLoggedIn) return true
      return Response.redirect(new URL(`/login?callbackUrl=${nextUrl.pathname}`, nextUrl))
    },
  },
}

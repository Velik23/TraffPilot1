import NextAuth from 'next-auth'
import { authConfig } from '@/lib/auth.config'

// Middleware uses edge-compatible config (no pg/crypto)
export const { auth: middleware } = NextAuth(authConfig)

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}

import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { redis } from '@/lib/queue'

const PARAM_KEYS = ['fbclid', 'gclid', 'ttclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'sub1', 'sub2', 'sub3', 'sub4', 'sub5', 'sub6'] as const

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } },
) {
  const landing = await db.landing.findUnique({
    where: { slug: params.slug },
    select: { id: true, projectId: true, project: { select: { botToken: true } } },
  })

  if (!landing?.project.botToken) {
    return NextResponse.redirect(new URL('/', req.url))
  }

  const sp = req.nextUrl.searchParams
  const tracking: Record<string, string> = { landingId: landing.id, projectId: landing.projectId }

  for (const key of PARAM_KEYS) {
    const val = sp.get(key)
    if (val) tracking[key] = val
  }

  // Detect source from click IDs
  if (tracking.fbclid) tracking.source = 'facebook'
  else if (tracking.gclid) tracking.source = 'google'
  else if (tracking.ttclid) tracking.source = 'tiktok'
  else if (tracking.utm_source) tracking.source = tracking.utm_source
  else tracking.source = 'landing'

  // Store tracking data in Redis with short token (TTL 24h)
  const token = `tg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
  await redis.setex(`track:${token}`, 86400, JSON.stringify(tracking))

  // Get bot username from Telegram API
  let botUsername = ''
  try {
    const res = await fetch(`https://api.telegram.org/bot${landing.project.botToken}/getMe`)
    const data = await res.json()
    botUsername = data?.result?.username ?? ''
  } catch {
    // fall back to token-only link if API fails
  }

  if (!botUsername) {
    return NextResponse.json({ error: 'Bot not configured' }, { status: 500 })
  }

  return NextResponse.redirect(`https://t.me/${botUsername}?start=${token}`)
}

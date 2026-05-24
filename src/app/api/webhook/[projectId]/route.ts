import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { fireAll } from '@/lib/tracking/fire-all'

export async function POST(
  req: NextRequest,
  { params }: { params: { projectId: string } },
) {
  const project = await db.project.findUnique({
    where: { id: params.projectId },
    select: { id: true, webhookSlug: true },
  })

  const token = req.nextUrl.searchParams.get('token')
  if (!project || project.webhookSlug !== token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const {
    sub_id,
    event,
    amount,
    currency = 'USD',
    click_id,
  } = body as {
    sub_id?: string
    event?: string
    amount?: number
    currency?: string
    click_id?: string
  }

  if (!sub_id || !event) {
    return NextResponse.json({ error: 'sub_id and event are required' }, { status: 400 })
  }

  const VALID_EVENTS = ['subscribe', 'unsubscribe', 'contact', 'registration', 'first_deposit', 'repeat_deposit', 'bot_activation', 'custom']
  if (!VALID_EVENTS.includes(event)) {
    return NextResponse.json({ error: `Unknown event type. Valid: ${VALID_EVENTS.join(', ')}` }, { status: 400 })
  }

  const subscriber = await db.subscriber.findFirst({
    where: { projectId: project.id, chatId: sub_id },
    select: { id: true, source: true, subId1: true, campaignId: true, adsetId: true, adId: true },
  })

  const created = await db.event.create({
    data: {
      projectId: project.id,
      subscriberId: subscriber?.id ?? null,
      type: event as Parameters<typeof db.event.create>[0]['data']['type'],
      amount: amount != null ? amount : null,
      currency: currency as string,
      source: subscriber?.source ?? null,
      campaignId: subscriber?.campaignId ?? null,
      adsetId: subscriber?.adsetId ?? null,
      adId: subscriber?.adId ?? null,
    },
  })

  if (amount != null && subscriber) {
    await db.subscriber.update({
      where: { id: subscriber.id },
      data: { totalSpent: { increment: amount } },
    })
  }

  // Fire pixels and postbacks in background (don't await)
  fireAll({
    projectId: project.id,
    subscriberId: subscriber?.id,
    eventType: event,
    amount: amount ?? null,
    currency: currency as string,
    sub_id,
    click_id: click_id ?? subscriber?.subId1 ?? null,
    source: subscriber?.source ?? null,
    campaignId: subscriber?.campaignId ?? null,
    adsetId: subscriber?.adsetId ?? null,
    adId: subscriber?.adId ?? null,
  }).catch((err) => console.error('[webhook] fire-all error:', err))

  return NextResponse.json({ ok: true, eventId: created.id })
}

export async function GET(
  req: NextRequest,
  { params }: { params: { projectId: string } },
) {
  const project = await db.project.findUnique({
    where: { id: params.projectId },
    select: { id: true, webhookSlug: true },
  })

  const token = req.nextUrl.searchParams.get('token')
  if (!project || project.webhookSlug !== token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const searchParams = req.nextUrl.searchParams
  const sub_id = searchParams.get('sub_id')
  const event = searchParams.get('event')
  const amount = searchParams.get('amount')
  const currency = searchParams.get('currency') ?? 'USD'

  if (!sub_id || !event) {
    return NextResponse.json({ error: 'sub_id and event are required' }, { status: 400 })
  }

  const subscriber = await db.subscriber.findFirst({
    where: { projectId: project.id, chatId: sub_id },
    select: { id: true, source: true, subId1: true, campaignId: true, adsetId: true, adId: true },
  })

  await db.event.create({
    data: {
      projectId: project.id,
      subscriberId: subscriber?.id ?? null,
      type: event as Parameters<typeof db.event.create>[0]['data']['type'],
      amount: amount ? Number(amount) : null,
      currency,
      source: subscriber?.source ?? null,
      campaignId: subscriber?.campaignId ?? null,
    },
  })

  if (amount && subscriber) {
    await db.subscriber.update({
      where: { id: subscriber.id },
      data: { totalSpent: { increment: Number(amount) } },
    })
  }

  fireAll({
    projectId: project.id,
    subscriberId: subscriber?.id,
    eventType: event,
    amount: amount ? Number(amount) : null,
    currency,
    sub_id,
    click_id: subscriber?.subId1 ?? null,
    source: subscriber?.source ?? null,
    campaignId: subscriber?.campaignId ?? null,
    adsetId: subscriber?.adsetId ?? null,
    adId: subscriber?.adId ?? null,
  }).catch(() => {})

  return new NextResponse('OK', { status: 200 })
}

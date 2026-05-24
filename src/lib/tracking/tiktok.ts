import crypto from 'node:crypto'

interface TikTokEventData {
  eventType: string
  externalId: string
  ttclid?: string | null
  amount?: number | null
  currency?: string | null
  email?: string | null
  phone?: string | null
}

const TIKTOK_EVENT_MAP: Record<string, string> = {
  subscribe: 'Subscribe',
  registration: 'CompleteRegistration',
  first_deposit: 'PlaceAnOrder',
  repeat_deposit: 'PlaceAnOrder',
  contact: 'Contact',
  bot_activation: 'SubmitForm',
  custom: 'CustomEvent',
}

export async function sendTikTokEvent(
  pixel: { pixelId: string; accessToken: string; testEventCode?: string | null },
  event: TikTokEventData,
) {
  const eventName = TIKTOK_EVENT_MAP[event.eventType] ?? 'CustomEvent'

  const payload = {
    pixel_code: pixel.pixelId,
    test_event_code: pixel.testEventCode ?? undefined,
    event: eventName,
    event_time: Math.floor(Date.now() / 1000),
    context: {
      user: {
        external_id: hash(event.externalId),
        ...(event.email ? { email: hash(event.email.toLowerCase()) } : {}),
        ...(event.phone ? { phone_number: hash(event.phone) } : {}),
      },
      ad: event.ttclid ? { callback: event.ttclid } : undefined,
    },
    properties: event.amount != null
      ? { value: event.amount, currency: event.currency ?? 'USD' }
      : undefined,
  }

  const res = await fetch(
    'https://business-api.tiktok.com/open_api/v1.3/pixel/track/',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Access-Token': pixel.accessToken,
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    },
  ).catch(() => null)

  return res?.ok ?? false
}

function hash(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex')
}

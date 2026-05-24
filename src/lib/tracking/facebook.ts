import crypto from 'node:crypto'

interface FbEventData {
  eventType: string
  externalId: string
  fbclid?: string | null
  amount?: number | null
  currency?: string | null
  email?: string | null
  phone?: string | null
  country?: string | null
}

const FB_EVENT_MAP: Record<string, string> = {
  subscribe: 'Subscribe',
  registration: 'CompleteRegistration',
  first_deposit: 'Purchase',
  repeat_deposit: 'Purchase',
  contact: 'Contact',
  bot_activation: 'Lead',
  unsubscribe: 'CustomEvent',
  custom: 'CustomEvent',
}

export async function sendFacebookEvent(
  pixel: { pixelId: string; accessToken: string; testEventCode?: string | null },
  event: FbEventData,
) {
  const fbEventName = FB_EVENT_MAP[event.eventType] ?? 'CustomEvent'

  const userData: Record<string, string | undefined> = {
    external_id: hash(event.externalId),
    ...(event.email ? { em: hash(event.email.toLowerCase()) } : {}),
    ...(event.phone ? { ph: hash(event.phone) } : {}),
    ...(event.country ? { country: hash(event.country.toLowerCase()) } : {}),
    ...(event.fbclid ? { fbc: `fb.1.${Date.now()}.${event.fbclid}` } : {}),
  }

  const payload: Record<string, unknown> = {
    data: [
      {
        event_name: fbEventName,
        event_time: Math.floor(Date.now() / 1000),
        action_source: 'other',
        user_data: userData,
        ...(event.amount != null
          ? {
              custom_data: {
                value: event.amount,
                currency: event.currency ?? 'USD',
              },
            }
          : {}),
      },
    ],
    ...(pixel.testEventCode ? { test_event_code: pixel.testEventCode } : {}),
  }

  const res = await fetch(
    `https://graph.facebook.com/v19.0/${pixel.pixelId}/events?access_token=${pixel.accessToken}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    },
  ).catch(() => null)

  return res?.ok ?? false
}

function hash(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex')
}

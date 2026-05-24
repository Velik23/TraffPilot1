import type { Bot } from 'grammy'
import { db } from '@/lib/db'
import { redis } from '@/lib/queue'

export function registerStartHandler(bot: Bot, projectId: string) {
  bot.command('start', async (ctx) => {
    const payload = ctx.match?.trim() ?? ''
    if (!payload) return

    const { from } = ctx.message ?? {}
    if (!from) return

    const subscriber = await db.subscriber.findUnique({
      where: { projectId_chatId: { projectId, chatId: String(from.id) } },
    })
    if (!subscriber) return

    let tracking: Record<string, string> = {}

    // Token from our /api/tg redirect
    if (payload.startsWith('tg_')) {
      const raw = await redis.get(`track:${payload}`)
      if (raw) {
        try {
          tracking = JSON.parse(raw)
          await redis.del(`track:${payload}`)
        } catch {}
      }
    } else {
      // Manual deep link format: src_facebook_sub1_XXXXX_cmp_campaign1
      tracking = parseManualPayload(payload)
    }

    if (Object.keys(tracking).length === 0) return

    const source = tracking.source ?? tracking.utm_source ?? null
    const clickId = tracking.fbclid ?? tracking.gclid ?? tracking.ttclid ?? null

    await db.subscriber.update({
      where: { id: subscriber.id },
      data: {
        ...(source ? { source } : {}),
        ...(tracking.utm_campaign ?? tracking.sub1 ? { campaignId: tracking.utm_campaign ?? tracking.sub1 ?? null } : {}),
        ...(tracking.utm_content ?? tracking.sub2 ? { adsetId: tracking.utm_content ?? tracking.sub2 ?? null } : {}),
        ...(tracking.utm_term ?? tracking.sub3 ? { adId: tracking.utm_term ?? tracking.sub3 ?? null } : {}),
        ...(clickId ? { subId1: clickId } : {}),
        ...(tracking.sub2 && !tracking.utm_content ? { subId2: tracking.sub2 } : {}),
        ...(tracking.sub3 && !tracking.utm_term ? { subId3: tracking.sub3 } : {}),
        ...(tracking.sub4 ? { subId4: tracking.sub4 } : {}),
        ...(tracking.sub5 ? { subId5: tracking.sub5 } : {}),
        ...(tracking.sub6 ? { subId6: tracking.sub6 } : {}),
        ...(tracking.landingId ? { landingId: tracking.landingId } : {}),
      },
    })
  })
}

// Parse manual deep link: key1_val1_key2_val2
function parseManualPayload(payload: string): Record<string, string> {
  const result: Record<string, string> = {}
  const parts = payload.split('_')
  for (let i = 0; i + 1 < parts.length; i += 2) {
    result[parts[i]] = parts[i + 1]
  }
  return result
}

import { db } from '@/lib/db'
import { firePostback } from './postback'
import { sendFacebookEvent } from './facebook'
import { sendTikTokEvent } from './tiktok'

interface EventContext {
  projectId: string
  subscriberId?: string | null
  eventType: string
  amount?: number | null
  currency?: string | null
  sub_id: string
  click_id?: string | null
  source?: string | null
  campaignId?: string | null
  adsetId?: string | null
  adId?: string | null
}

export async function fireAll(ctx: EventContext) {
  const [postbacks, pixels] = await Promise.all([
    db.postback.findMany({ where: { projectId: ctx.projectId, enabled: true } }),
    db.pixel.findMany({ where: { projectId: ctx.projectId, enabled: true } }),
  ])

  const filteredPostbacks = postbacks.filter((pb) => !pb.eventType || pb.eventType === ctx.eventType)

  const postbackData = {
    sub_id: ctx.sub_id,
    click_id: ctx.click_id,
    amount: ctx.amount,
    currency: ctx.currency,
    event_type: ctx.eventType,
    source: ctx.source,
    campaign_id: ctx.campaignId,
    adset_id: ctx.adsetId,
    ad_id: ctx.adId,
  }

  await Promise.allSettled([
    ...filteredPostbacks.map(async (pb) => {
      const result = await firePostback(pb, postbackData)
      await db.postbackLog.create({
        data: {
          postbackId: pb.id,
          eventType: ctx.eventType as Parameters<typeof db.postbackLog.create>[0]['data']['eventType'],
          status: result.status,
          response: result.response,
        },
      })
    }),
    ...pixels.map(async (px) => {
      if (px.events.length > 0 && !px.events.includes(ctx.eventType)) return
      const evData = {
        eventType: ctx.eventType,
        externalId: ctx.sub_id,
        amount: ctx.amount,
        currency: ctx.currency,
      }
      if (px.provider === 'facebook') {
        await sendFacebookEvent(px, {
          ...evData,
          fbclid: ctx.source === 'facebook' ? ctx.click_id : null,
        })
      } else if (px.provider === 'tiktok') {
        await sendTikTokEvent(px, {
          ...evData,
          ttclid: ctx.source === 'tiktok' ? ctx.click_id : null,
        })
      }
    }),
  ])
}

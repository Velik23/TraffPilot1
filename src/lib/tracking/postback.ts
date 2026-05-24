interface PostbackData {
  sub_id: string
  click_id?: string | null
  amount?: number | null
  currency?: string | null
  event_type: string
  source?: string | null
  campaign_id?: string | null
  adset_id?: string | null
  ad_id?: string | null
}

export async function firePostback(
  postback: { id: string; urlTemplate: string; method: string },
  data: PostbackData,
): Promise<{ status: number | null; response: string | null }> {
  const url = applyMacros(postback.urlTemplate, data)

  try {
    const res = await fetch(url, {
      method: postback.method,
      ...(postback.method === 'POST'
        ? {
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          }
        : {}),
      signal: AbortSignal.timeout(10_000),
    })
    const text = await res.text().catch(() => '')
    return { status: res.status, response: text.slice(0, 500) }
  } catch (err) {
    return { status: null, response: String(err).slice(0, 500) }
  }
}

function applyMacros(template: string, data: PostbackData): string {
  return template
    .replace(/\{\{sub_id\}\}/g, encode(data.sub_id))
    .replace(/\{\{click_id\}\}/g, encode(data.click_id))
    .replace(/\{\{amount\}\}/g, data.amount != null ? String(data.amount) : '')
    .replace(/\{\{currency\}\}/g, encode(data.currency))
    .replace(/\{\{event\}\}/g, encode(data.event_type))
    .replace(/\{\{source\}\}/g, encode(data.source))
    .replace(/\{\{campaign_id\}\}/g, encode(data.campaign_id))
    .replace(/\{\{adset_id\}\}/g, encode(data.adset_id))
    .replace(/\{\{ad_id\}\}/g, encode(data.ad_id))
}

function encode(v: string | null | undefined): string {
  return v ? encodeURIComponent(v) : ''
}

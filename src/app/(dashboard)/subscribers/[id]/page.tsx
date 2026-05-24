import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { getTranslations } from 'next-intl/server'

const EVENT_COLOR: Record<string, string> = {
  subscribe: 'bg-blue-500/10 text-blue-500',
  unsubscribe: 'bg-secondary text-muted-foreground',
  bot_activation: 'bg-purple-500/10 text-purple-500',
  contact: 'bg-yellow-500/10 text-yellow-600',
  registration: 'bg-orange-500/10 text-orange-500',
  first_deposit: 'bg-emerald-500/10 text-emerald-500',
  repeat_deposit: 'bg-emerald-500/10 text-emerald-600',
  custom: 'bg-secondary text-muted-foreground',
}

export default async function SubscriberPage({ params }: { params: { id: string } }) {
  await auth()
  const t = await getTranslations('SubscriberProfile')

  const subscriber = await db.subscriber.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      chatId: true,
      username: true,
      firstName: true,
      lastName: true,
      country: true,
      source: true,
      campaignId: true,
      adsetId: true,
      adId: true,
      placement: true,
      subId1: true,
      subId2: true,
      subId3: true,
      subId4: true,
      subId5: true,
      subId6: true,
      botActivated: true,
      totalSpent: true,
      joinedAt: true,
      leftAt: true,
      project: { select: { id: true, name: true } },
      landing: { select: { id: true, name: true, slug: true } },
      events: {
        orderBy: { createdAt: 'desc' },
        take: 100,
        select: { id: true, type: true, amount: true, currency: true, createdAt: true, source: true, campaignId: true },
      },
    },
  })

  if (!subscriber) notFound()

  const name = [subscriber.firstName, subscriber.lastName].filter(Boolean).join(' ') || subscriber.username || `ID ${subscriber.chatId}`
  const sourceLabel = subscriber.source ? t(`sources.${subscriber.source}`) : null

  const trackingFields = [
    { label: t('fields.source'), value: sourceLabel },
    { label: t('fields.clickId'), value: subscriber.subId1 },
    { label: t('fields.campaign'), value: subscriber.campaignId },
    { label: t('fields.adset'), value: subscriber.adsetId },
    { label: t('fields.ad'), value: subscriber.adId },
    { label: t('fields.sub2'), value: subscriber.subId2 },
    { label: t('fields.sub3'), value: subscriber.subId3 },
    { label: t('fields.sub4'), value: subscriber.subId4 },
    { label: t('fields.sub5'), value: subscriber.subId5 },
    { label: t('fields.sub6'), value: subscriber.subId6 },
    { label: t('fields.country'), value: subscriber.country },
    { label: t('fields.landing'), value: subscriber.landing ? subscriber.landing.name : null },
  ].filter((f) => f.value)

  return (
    <div className="space-y-5 max-w-[900px]">
      <div>
        <Link
          href={`/projects/${subscriber.project.id}`}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-3 w-fit"
        >
          <ChevronLeft size={13} /> {subscriber.project.name}
        </Link>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium">
            {(name[0] ?? '?').toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-semibold">{name}</h1>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              {subscriber.username && <span>@{subscriber.username}</span>}
              <span>Telegram ID: {subscriber.chatId}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 pb-4 border-b border-border">
        {[
          { label: t('stats.spent'), value: `$${parseFloat(String(subscriber.totalSpent)).toFixed(2)}` },
          { label: t('stats.events'), value: subscriber.events.length },
          { label: t('stats.bot'), value: subscriber.botActivated ? t('stats.botActive') : t('stats.botInactive') },
          { label: t('stats.status'), value: subscriber.leftAt ? t('stats.unsubscribed') : t('stats.subscribed') },
        ].map((s) => (
          <div key={s.label}>
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-sm font-semibold tabular-nums mt-0.5">{s.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4">
        {/* Events timeline */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium">{t('history')}</h3>
          {subscriber.events.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t('noEvents')}</p>
          ) : (
            <div className="space-y-2">
              {subscriber.events.map((ev) => (
                <div key={ev.id} className="flex items-center gap-3 rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-3">
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full shrink-0 ${EVENT_COLOR[ev.type] ?? 'bg-secondary text-muted-foreground'}`}>
                    {t(`events.${ev.type}`)}
                  </span>
                  {ev.amount != null && (
                    <span className="text-sm font-semibold text-emerald-500 tabular-nums">
                      +{String(ev.amount)} {ev.currency}
                    </span>
                  )}
                  <span className="text-xs text-muted-foreground ml-auto tabular-nums">
                    {format(new Date(ev.createdAt), 'd MMM yyyy, HH:mm', { locale: ru })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Tracking info */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium">{t('trafficSource')}</h3>
          {trackingFields.length === 0 ? (
            <p className="text-xs text-muted-foreground">{t('noSource')}</p>
          ) : (
            <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-4 space-y-2.5">
              {trackingFields.map((f) => (
                <div key={f.label} className="flex items-start justify-between gap-2">
                  <span className="text-xs text-muted-foreground shrink-0">{f.label}</span>
                  <span className="text-xs font-mono text-right break-all">{f.value}</span>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-4 space-y-2.5">
            <h4 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{t('dates')}</h4>
            <div className="flex justify-between">
              <span className="text-xs text-muted-foreground">{t('joinedAt')}</span>
              <span className="text-xs tabular-nums">{format(new Date(subscriber.joinedAt), 'd MMM yyyy', { locale: ru })}</span>
            </div>
            {subscriber.leftAt && (
              <div className="flex justify-between">
                <span className="text-xs text-muted-foreground">{t('leftAt')}</span>
                <span className="text-xs tabular-nums">{format(new Date(subscriber.leftAt), 'd MMM yyyy', { locale: ru })}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { StatCard } from '@/components/dashboard/stat-card'
import { SubscribersChart } from '@/components/dashboard/subscribers-chart'
import { FunnelCard } from '@/components/dashboard/funnel-card'
import { FadeIn } from '@/components/ui/fade-in'
import { ProjectAvatar } from '@/components/project-avatar'
import { ProjectStatusBadge } from '@/components/project-status-badge'
import { Users, UserMinus, Zap, DollarSign, Activity } from 'lucide-react'
import Link from 'next/link'
import { getFirstName } from '@/lib/utils'
import { subDays, format, startOfDay } from 'date-fns'
import { ru, uk, enUS, type Locale } from 'date-fns/locale'
import { getTranslations, getLocale } from 'next-intl/server'

const dateFnsLocales: Record<string, Locale> = { ru, uk, en: enUS }

async function getDashboardData(locale = 'en') {
  const thirtyDaysAgo = subDays(new Date(), 30)

  const [
    subscriberCount,
    unsubscribedCount,
    activationCount,
    revenueResult,
    projects,
    eventCounts,
    recentSubscribers,
  ] = await Promise.all([
    db.subscriber.count(),
    db.subscriber.count({ where: { leftAt: { not: null } } }),
    db.subscriber.count({ where: { botActivated: true } }),
    db.event.aggregate({
      _sum: { amount: true },
      where: { type: { in: ['first_deposit', 'repeat_deposit'] } },
    }),
    db.project.findMany({
      take: 6,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        status: true,
        botToken: true,
        _count: { select: { subscribers: true } },
      },
    }),
    db.event.groupBy({
      by: ['type'],
      _count: { _all: true },
    }),
    db.subscriber.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      select: { createdAt: true },
      orderBy: { createdAt: 'asc' },
    }),
  ])

  // Build subscribers-per-day chart data
  const dayMap = new Map<string, number>()
  for (let i = 29; i >= 0; i--) {
    const day = format(subDays(new Date(), i), 'yyyy-MM-dd')
    dayMap.set(day, 0)
  }
  for (const sub of recentSubscribers) {
    const day = format(startOfDay(sub.createdAt), 'yyyy-MM-dd')
    if (dayMap.has(day)) dayMap.set(day, (dayMap.get(day) ?? 0) + 1)
  }
  const dfLocale = dateFnsLocales[locale] ?? enUS
  const chartData = Array.from(dayMap.entries()).map(([day, value]) => ({
    date: format(new Date(day), 'd MMM', { locale: dfLocale }),
    value,
  }))

  const countByType = Object.fromEntries(eventCounts.map((e) => [e.type, e._count._all]))
  const fdCount = countByType.first_deposit ?? 0
  const rdCount = countByType.repeat_deposit ?? 0
  const revenue = Number(revenueResult._sum.amount ?? 0)

  const metrics = {
    arpu: subscriberCount > 0 ? (revenue / subscriberCount).toFixed(2) : '0.00',
    avgCheck: fdCount > 0 ? (revenue / fdCount).toFixed(2) : '0.00',
    subToFd: subscriberCount > 0 ? ((fdCount / subscriberCount) * 100).toFixed(1) : '0.0',
    repeatRate: fdCount > 0 ? ((rdCount / fdCount) * 100).toFixed(1) : '0.0',
  }

  return {
    subscriberCount, unsubscribedCount, activationCount, revenue, projects, chartData, metrics,
    funnelValues: {
      subscriptions: subscriberCount,
      activations: activationCount,
      contacts: countByType.contact ?? 0,
      registrations: countByType.registration ?? 0,
      fd: fdCount,
      rd: rdCount,
    },
  }
}

export default async function DashboardPage() {
  const session = await auth()
  const locale = await getLocale()
  const data = await getDashboardData(locale)
  const t = await getTranslations('Dashboard')

  const funnelSteps = [
    { label: t('funnel.subscriptions'), value: data.funnelValues.subscriptions },
    { label: t('funnel.activations'), value: data.funnelValues.activations },
    { label: t('funnel.contacts'), value: data.funnelValues.contacts },
    { label: t('funnel.registrations'), value: data.funnelValues.registrations },
    { label: 'FD', value: data.funnelValues.fd },
    { label: 'RD', value: data.funnelValues.rd },
  ]

  return (
    <div className="space-y-6 max-w-[1400px]">
      <FadeIn>
        <div>
          <h1 className="text-xl font-semibold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {t('greeting', { name: getFirstName(session?.user?.name) })}
          </p>
        </div>
      </FadeIn>

      <FadeIn delay={75}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label={t('subscribers')}
            value={data.subscriberCount.toLocaleString()}
            icon={<Users size={16} />}
          />
          <StatCard
            label={t('unsubscribed')}
            value={data.unsubscribedCount.toLocaleString()}
            icon={<UserMinus size={16} />}
          />
          <StatCard
            label={t('botActivations')}
            value={data.activationCount.toLocaleString()}
            icon={<Zap size={16} />}
          />
          <StatCard
            label={t('revenue')}
            value={`$${data.revenue.toLocaleString()}`}
            icon={<DollarSign size={16} />}
          />
        </div>
      </FadeIn>

      <FadeIn delay={150}>
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
          <SubscribersChart data={data.chartData} />
          <FunnelCard steps={funnelSteps} title={t('funnelTitle')} />
        </div>
      </FadeIn>

      <FadeIn delay={225}>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-4">
        <div className="rounded-xl bg-card p-4 ring-1 ring-primary/10 shadow-card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium">{t('channelsTitle')}</h3>
            <Link href="/projects" className="text-xs text-[var(--color-brand-accent)] hover:underline">
              {t('allProjects')}
            </Link>
          </div>
          {data.projects.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Activity size={24} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm">{t('noProjects')}</p>
              <Link href="/projects/new" className="text-xs text-[var(--color-brand-accent)] hover:underline mt-1 inline-block">
                {t('createFirst')}
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {data.projects.map((p) => (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className="flex items-center gap-3 rounded-md px-2 py-2 hover:bg-secondary transition-micro"
                >
                  <ProjectAvatar name={p.name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {t('subscriberCount', { count: p._count.subscribers.toLocaleString() })}
                    </p>
                  </div>
                  <ProjectStatusBadge status={p.status} className="text-[10px] px-1.5 py-0" />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl bg-card p-4 ring-1 ring-primary/10 shadow-card">
          <h3 className="text-sm font-medium mb-4">{t('metricsTitle')}</h3>
          <div className="space-y-3">
            {[
              { label: t('arpu'), value: `$${data.metrics.arpu}` },
              { label: t('avgCheck'), value: `$${data.metrics.avgCheck}` },
              { label: t('subToFd'), value: `${data.metrics.subToFd}%` },
              { label: t('repeatRate'), value: `${data.metrics.repeatRate}%` },
            ].map((m) => (
              <div key={m.label} className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">{m.label}</span>
                <span className="text-sm font-medium tabular-nums">{m.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      </FadeIn>
    </div>
  )
}

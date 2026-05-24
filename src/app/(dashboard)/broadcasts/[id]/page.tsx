import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { canEdit } from '@/lib/permissions'
import { format } from 'date-fns'
import { ru, uk, enUS, type Locale } from 'date-fns/locale'
import { BroadcastActions } from './broadcast-actions'
import { getTranslations, getLocale } from 'next-intl/server'

const dateFnsLocales: Record<string, Locale> = { ru, uk, en: enUS }

const STATUS_COLOR: Record<string, string> = {
  draft: 'text-muted-foreground',
  queued: 'text-blue-500',
  running: 'text-yellow-500',
  completed: 'text-emerald-500',
  cancelled: 'text-muted-foreground',
  failed: 'text-destructive',
}

export default async function BroadcastDetailPage({ params }: { params: { id: string } }) {
  const session = await auth()
  const [t, locale] = await Promise.all([getTranslations('Broadcasts'), getLocale()])
  const dfLocale = dateFnsLocales[locale] ?? enUS
  const broadcast = await db.broadcast.findUnique({
    where: { id: params.id },
    select: {
      id: true,
      name: true,
      text: true,
      mediaUrl: true,
      mediaType: true,
      buttons: true,
      filters: true,
      status: true,
      total: true,
      sent: true,
      failed: true,
      createdAt: true,
      startedAt: true,
      finishedAt: true,
      project: { select: { id: true, name: true } },
    },
  })
  if (!broadcast) notFound()

  const userCanEdit = canEdit(session!.user.role)
  const filters = broadcast.filters as { botActivated?: boolean }
  const buttons = broadcast.buttons as { text: string; url: string }[]
  const progress = broadcast.total > 0
    ? Math.round((broadcast.sent / broadcast.total) * 100)
    : 0

  return (
    <div className="space-y-5 max-w-[800px]">
      <div>
        <Link
          href="/broadcasts"
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-3 w-fit"
        >
          <ChevronLeft size={13} /> {t('detail.back')}
        </Link>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold">{broadcast.name}</h1>
            <p className="text-sm text-muted-foreground">
              {t('detail.project')}:{' '}
              <Link href={`/projects/${broadcast.project.id}`} className="hover:underline">
                {broadcast.project.name}
              </Link>
            </p>
          </div>
          <span className={`text-sm font-medium ${STATUS_COLOR[broadcast.status]}`}>
            {t(`statuses.${broadcast.status}` as Parameters<typeof t>[0]) ?? broadcast.status}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 pb-4 border-b border-border">
        {[
          { label: t('detail.all'), value: broadcast.total || '—' },
          { label: t('detail.sent'), value: broadcast.sent },
          { label: t('detail.failed'), value: broadcast.failed },
          { label: t('detail.progress'), value: broadcast.total > 0 ? `${progress}%` : '—' },
        ].map((s) => (
          <div key={s.label}>
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-lg font-semibold tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>

      {broadcast.status === 'running' && broadcast.total > 0 && (
        <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
          <div
            className="h-full bg-primary rounded-full transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-5 space-y-3">
        <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{t('detail.messageSection')}</h3>
        <p className="text-sm whitespace-pre-wrap">{broadcast.text}</p>
        {broadcast.mediaUrl && (
          <p className="text-xs text-muted-foreground">
            {t('detail.media')} <span className="font-mono">{broadcast.mediaUrl}</span>
          </p>
        )}
        {buttons.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {buttons.map((b, i) => (
              <span key={i} className="rounded border border-border px-2 py-0.5 text-xs">
                {b.text}
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-5 space-y-2 text-xs">
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t('detail.filter')}</span>
          <span>{filters.botActivated ? t('detail.filterBot') : t('detail.filterAll')}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">{t('detail.createdAt')}</span>
          <span>{format(new Date(broadcast.createdAt), 'd MMMM yyyy, HH:mm', { locale: dfLocale })}</span>
        </div>
        {broadcast.startedAt && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t('detail.startedAt')}</span>
            <span>{format(new Date(broadcast.startedAt), 'd MMMM yyyy, HH:mm', { locale: dfLocale })}</span>
          </div>
        )}
        {broadcast.finishedAt && (
          <div className="flex justify-between">
            <span className="text-muted-foreground">{t('detail.finishedAt')}</span>
            <span>{format(new Date(broadcast.finishedAt), 'd MMMM yyyy, HH:mm', { locale: dfLocale })}</span>
          </div>
        )}
      </div>

      {userCanEdit && (
        <BroadcastActions broadcastId={broadcast.id} status={broadcast.status} />
      )}
    </div>
  )
}

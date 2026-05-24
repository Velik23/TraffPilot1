import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Plus, Megaphone } from 'lucide-react'
import { canEdit } from '@/lib/permissions'
import { format } from 'date-fns'
import { ru, uk, enUS, type Locale } from 'date-fns/locale'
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

export default async function BroadcastsPage() {
  const session = await auth()
  const userCanEdit = canEdit(session!.user.role)
  const [t, locale] = await Promise.all([getTranslations('Broadcasts'), getLocale()])
  const dfLocale = dateFnsLocales[locale] ?? enUS

  const broadcasts = await db.broadcast.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    select: {
      id: true,
      name: true,
      status: true,
      total: true,
      sent: true,
      failed: true,
      createdAt: true,
      scheduledAt: true,
      project: { select: { id: true, name: true } },
    },
  })

  return (
    <div className="space-y-6 max-w-[1200px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{broadcasts.length} {t('title').toLowerCase()}</p>
        </div>
        {userCanEdit && (
          <Link href="/broadcasts/new" className={cn(buttonVariants({ size: 'sm' }), 'h-8 gap-1.5')}>
            <Plus size={14} /> {t('new')}
          </Link>
        )}
      </div>

      {broadcasts.length === 0 ? (
        <div className="rounded-xl border-2 border-dashed border-border/50 bg-card flex flex-col items-center justify-center py-20 text-center">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
            <Megaphone size={20} className="text-muted-foreground" />
          </div>
          <h3 className="text-sm font-medium mb-1">{t('empty')}</h3>
          <p className="text-xs text-muted-foreground mb-4 max-w-xs">
            {t('emptyDesc')}
          </p>
          {userCanEdit && (
            <Link href="/broadcasts/new" className={cn(buttonVariants({ size: 'sm' }), 'h-8 gap-1.5')}>
              <Plus size={14} /> {t('create')}
            </Link>
          )}
        </div>
      ) : (
        <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/40">
                {[t('cols.name'), t('cols.project'), t('cols.status'), t('cols.progress'), t('cols.created'), ''].map((h) => (
                  <th key={h} className="text-left text-xs text-muted-foreground font-medium px-4 py-2.5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {broadcasts.map((b) => (
                <tr key={b.id} className="border-b border-border last:border-0 hover:bg-secondary/20 transition-colors">
                  <td className="px-4 py-3">
                    <Link href={`/broadcasts/${b.id}`} className="font-medium hover:underline">
                      {b.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    <Link href={`/projects/${b.project.id}`} className="hover:text-foreground">
                      {b.project.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium ${STATUS_COLOR[b.status]}`}>
                      {t(`statuses.${b.status}`)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                    {b.total > 0
                      ? `${b.sent} / ${b.total}${b.failed > 0 ? ` (${t('errors', { count: b.failed })})` : ''}`
                      : '—'}
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                    {format(new Date(b.createdAt), 'd MMM, HH:mm', { locale: dfLocale })}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/broadcasts/${b.id}`}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      {t('open')}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

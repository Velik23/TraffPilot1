import Link from 'next/link'
import { db } from '@/lib/db'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { Users, ChevronLeft, ChevronRight } from 'lucide-react'
import { getTranslations } from 'next-intl/server'

interface Props {
  projectId: string
  page?: number
}

const PAGE_SIZE = 50

export async function SubscribersTable({ projectId, page = 1 }: Props) {
  const t = await getTranslations('Subscribers')
  const skip = (page - 1) * PAGE_SIZE

  const [subscribers, total] = await Promise.all([
    db.subscriber.findMany({
      where: { projectId },
      select: {
        id: true,
        chatId: true,
        username: true,
        firstName: true,
        lastName: true,
        source: true,
        country: true,
        joinedAt: true,
        botActivated: true,
        leftAt: true,
      },
      orderBy: { joinedAt: 'desc' },
      skip,
      take: PAGE_SIZE,
    }),
    db.subscriber.count({ where: { projectId } }),
  ])

  if (total === 0) {
    return (
      <div className="rounded-xl ring-1 ring-primary/10 bg-card flex flex-col items-center justify-center py-16 text-center">
        <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center mb-3">
          <Users size={16} className="text-muted-foreground" />
        </div>
        <p className="text-sm font-medium mb-1">{t('empty')}</p>
        <p className="text-xs text-muted-foreground max-w-xs">{t('emptyDesc')}</p>
      </div>
    )
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          {t('total', { total })} · {t('page', { page })}
        </p>
        {totalPages > 1 && (
          <div className="flex items-center gap-2">
            {page > 1 && (
              <Link
                href={`?page=${page - 1}`}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-micro"
              >
                <ChevronLeft size={13} />{t('prev')}
              </Link>
            )}
            <span className="text-xs text-muted-foreground">{page} / {totalPages}</span>
            {page < totalPages && (
              <Link
                href={`?page=${page + 1}`}
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-micro"
              >
                {t('next')}<ChevronRight size={13} />
              </Link>
            )}
          </div>
        )}
      </div>

      <div className="rounded-xl ring-1 ring-primary/10 bg-card overflow-hidden shadow-card">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border/60 bg-muted/30">
              <th className="px-3 py-2 text-left font-medium text-muted-foreground w-10">{t('cols.num')}</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">{t('cols.user')}</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">{t('cols.source')}</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">{t('cols.country')}</th>
              <th className="px-3 py-2 text-left font-medium text-muted-foreground">{t('cols.joinDate')}</th>
              <th className="px-3 py-2 text-center font-medium text-muted-foreground">{t('cols.bot')}</th>
              <th className="px-3 py-2 text-center font-medium text-muted-foreground">{t('cols.status')}</th>
            </tr>
          </thead>
          <tbody>
            {subscribers.map((s, i) => (
              <tr key={s.id} className="border-b border-border/40 last:border-0 hover:bg-muted/20 transition-colors">
                <td className="px-3 py-2 text-muted-foreground tabular-nums">{skip + i + 1}</td>
                <td className="px-3 py-2">
                  <Link href={`/subscribers/${s.id}`} className="flex flex-col hover:underline">
                    <span className="font-medium">
                      {s.firstName || s.username ? (
                        [s.firstName, s.lastName].filter(Boolean).join(' ') || `@${s.username}`
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </span>
                    {s.username && (
                      <span className="text-muted-foreground font-mono">@{s.username}</span>
                    )}
                  </Link>
                </td>
                <td className="px-3 py-2 text-muted-foreground">{s.source || '—'}</td>
                <td className="px-3 py-2 text-muted-foreground">{s.country || '—'}</td>
                <td className="px-3 py-2 text-muted-foreground tabular-nums">
                  {format(new Date(s.joinedAt), 'd MMM yyyy, HH:mm', { locale: ru })}
                </td>
                <td className="px-3 py-2 text-center">
                  <span className={s.botActivated ? 'text-emerald-500' : 'text-muted-foreground'}>
                    {s.botActivated ? '✓' : '—'}
                  </span>
                </td>
                <td className="px-3 py-2 text-center">
                  <span className={s.leftAt ? 'text-muted-foreground' : 'text-emerald-500'}>
                    {s.leftAt ? t('left') : t('inChannel')}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {total > PAGE_SIZE && (
        <p className="text-xs text-muted-foreground text-center">
          {t('showing', { shown: Math.min(skip + PAGE_SIZE, total), total })}
        </p>
      )}
    </div>
  )
}

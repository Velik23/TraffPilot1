import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Plus, FileCode } from 'lucide-react'
import { canEdit } from '@/lib/permissions'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { getTranslations } from 'next-intl/server'

export default async function LandingsPage() {
  const session = await auth()
  const userCanEdit = canEdit(session!.user.role)
  const t = await getTranslations('Landings')

  const landings = await db.landing.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: {
      id: true,
      name: true,
      slug: true,
      theme: true,
      createdAt: true,
      project: { select: { id: true, name: true } },
      domain: { select: { id: true, name: true } },
      _count: { select: { subscribers: true } },
    },
  })

  return (
    <div className="space-y-6 max-w-[1100px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t('count', { count: landings.length })}</p>
        </div>
        {userCanEdit && (
          <Link href="/landings/new" className={cn(buttonVariants({ size: 'sm' }), 'h-8 gap-1.5')}>
            <Plus size={14} /> {t('new')}
          </Link>
        )}
      </div>

      {landings.length === 0 ? (
        <div className="rounded-lg border border-dashed bg-card flex flex-col items-center justify-center py-20 text-center">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
            <FileCode size={20} className="text-muted-foreground" />
          </div>
          <h3 className="text-sm font-medium mb-1">{t('empty')}</h3>
          <p className="text-xs text-muted-foreground mb-4 max-w-xs">
            {t('emptyDesc')}
          </p>
          {userCanEdit && (
            <Link href="/landings/new" className={cn(buttonVariants({ size: 'sm' }), 'h-8 gap-1.5')}>
              <Plus size={14} /> {t('create')}
            </Link>
          )}
        </div>
      ) : (
        <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-secondary/40">
                {[t('cols.name'), t('cols.project'), t('cols.domain'), t('cols.subscribers'), t('cols.created'), ''].map((h) => (
                  <th key={h} className="text-left text-xs text-muted-foreground font-medium px-4 py-2.5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {landings.map((l) => (
                <tr key={l.id} className="border-b border-border last:border-0 hover:bg-secondary/20 transition-colors">
                  <td className="px-4 py-3">
                    <Link href={`/landings/${l.id}`} className="font-medium hover:underline">
                      {l.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    <Link href={`/projects/${l.project.id}`} className="hover:text-foreground">
                      {l.project.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-muted-foreground">
                    {l.domain ? `${l.domain.name}/l/${l.slug}` : `/l/${l.slug}`}
                  </td>
                  <td className="px-4 py-3 text-xs tabular-nums">{l._count.subscribers}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                    {format(new Date(l.createdAt), 'd MMM, HH:mm', { locale: ru })}
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-muted-foreground">
                    <Link href={`/landings/${l.id}`} className="hover:text-foreground mr-3">
                      {t('edit')}
                    </Link>
                    <a href={`/l/${l.slug}`} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
                      {t('open')}
                    </a>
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

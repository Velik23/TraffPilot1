import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { Badge } from '@/components/ui/badge'
import { isAdmin } from '@/lib/permissions'
import { TeamHeader } from './team-header'
import { TeamRowActions } from '@/components/team/team-row-actions'
import { getTranslations } from 'next-intl/server'

export default async function TeamPage() {
  const session = await auth()
  if (!isAdmin(session!.user.role)) redirect('/')
  const t = await getTranslations('Team')

  const members = await db.user.findMany({
    orderBy: { createdAt: 'asc' },
    select: { id: true, name: true, email: true, role: true, createdAt: true },
  })

  return (
    <div className="space-y-6 max-w-[900px]">
      <TeamHeader count={members.length} />

      <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/40">
              {[t('cols.name'), t('cols.email'), t('cols.role'), t('cols.added'), ''].map((h) => (
                <th key={h} className="text-left text-xs text-muted-foreground font-medium px-4 py-2.5">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id} className="border-b border-border last:border-0 hover:bg-secondary/30 transition-colors">
                <td className="px-4 py-3 font-medium">
                  {m.name}
                  {m.id === session!.user.id && (
                    <span className="ml-2 text-[10px] text-muted-foreground">{t('you')}</span>
                  )}
                </td>
                <td className="px-4 py-3 text-muted-foreground text-xs">{m.email}</td>
                <td className="px-4 py-3">
                  <Badge variant={m.role === 'admin' ? 'default' : 'secondary'} className="text-[10px]">
                    {t(`roles.${m.role}` as Parameters<typeof t>[0])}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                  {new Date(m.createdAt).toLocaleDateString()}
                </td>
                <TeamRowActions
                  userId={m.id}
                  currentRole={m.role}
                  isSelf={m.id === session!.user.id}
                />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { canEdit } from '@/lib/permissions'
import { NewBroadcastForm } from './new-broadcast-form'
import { getTranslations } from 'next-intl/server'

export default async function NewBroadcastPage({
  searchParams,
}: {
  searchParams: { projectId?: string }
}) {
  const session = await auth()
  if (!canEdit(session!.user.role)) redirect('/broadcasts')
  const t = await getTranslations('Broadcasts')

  const projects = await db.project.findMany({
    where: { status: 'active', botToken: { not: null } },
    select: { id: true, name: true, _count: { select: { subscribers: true } } },
    orderBy: { name: 'asc' },
  })

  if (projects.length === 0) {
    return (
      <div className="max-w-lg space-y-4">
        <h1 className="text-xl font-semibold">{t('new')}</h1>
        <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-8 text-center">
          <p className="text-sm text-muted-foreground">
            {t('noBotProjects')}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-lg space-y-4">
      <h1 className="text-xl font-semibold">{t('new')}</h1>
      <NewBroadcastForm projects={projects} defaultProjectId={searchParams.projectId} />
    </div>
  )
}

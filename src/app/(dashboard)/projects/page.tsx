import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import Link from 'next/link'
import { Plus, Settings2, Users, Zap } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { ProjectAvatar } from '@/components/project-avatar'
import { ProjectStatusBadge } from '@/components/project-status-badge'
import { canEdit } from '@/lib/permissions'
import { getTranslations } from 'next-intl/server'

const PROJECT_SELECT = {
  id: true,
  name: true,
  description: true,
  status: true,
  botToken: true,
  _count: { select: { subscribers: true, broadcasts: true } },
} as const

async function getProjects(userId: string, role: string) {
  const where = role === 'buyer' ? { members: { some: { userId } } } : {}
  return db.project.findMany({
    where,
    select: PROJECT_SELECT,
    orderBy: { createdAt: 'desc' },
  })
}

export default async function ProjectsPage() {
  const session = await auth()
  const projects = await getProjects(session!.user.id, session!.user.role)
  const userCanEdit = canEdit(session!.user.role)
  const t = await getTranslations('Projects')

  return (
    <div className="space-y-6 max-w-[1200px]">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {t('count', { count: projects.length })}
          </p>
        </div>
        {userCanEdit && (
          <Link href="/projects/new" className={cn(buttonVariants({ size: 'sm' }), 'gap-1.5 h-8')}>
            <Plus size={14} /> {t('new')}
          </Link>
        )}
      </div>

      {projects.length === 0 ? (
        <div className="rounded-lg border border-dashed bg-card flex flex-col items-center justify-center py-20 text-center">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
            <Zap size={20} className="text-[var(--color-brand-accent)]" />
          </div>
          <h3 className="text-sm font-medium mb-1">{t('empty')}</h3>
          <p className="text-xs text-muted-foreground mb-4 max-w-xs">
            {t('emptyDesc')}
          </p>
          {userCanEdit && (
            <Link href="/projects/new" className={cn(buttonVariants({ size: 'sm' }), 'gap-1.5 h-8')}>
              <Plus size={14} /> {t('create')}
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/projects/${project.id}`}
              className="group rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-4 hover:ring-[var(--color-brand-accent)]/40 transition-micro flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <ProjectAvatar name={project.name} size="md" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{project.name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {project.description || t('noDescription')}
                    </p>
                  </div>
                </div>
                <ProjectStatusBadge status={project.status} className="text-[10px] shrink-0 px-1.5 py-0" />
              </div>

              <div className="flex items-center gap-4 pt-1 border-t border-border">
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Users size={12} />
                  <span className="tabular-nums">{project._count.subscribers.toLocaleString()}</span>
                  <span>{t('subscribersShort')}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Settings2 size={12} />
                  <span>{project.botToken ? t('stats.botConnected') : t('stats.botNotSet')}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

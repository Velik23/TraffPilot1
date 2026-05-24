import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { canEdit } from '@/lib/permissions'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { LandingForm } from '../landing-form'
import { getTranslations } from 'next-intl/server'

export default async function NewLandingPage() {
  const session = await auth()
  if (!canEdit(session!.user.role)) redirect('/landings')
  const t = await getTranslations('Landings')

  const [projects, domains] = await Promise.all([
    db.project.findMany({
      where: { status: 'active' },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
    db.domain.findMany({
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    }),
  ])

  if (projects.length === 0) {
    return (
      <div className="max-w-lg space-y-4">
        <h1 className="text-xl font-semibold">{t('new')}</h1>
        <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-8 text-center">
          <p className="text-sm text-muted-foreground">
            {t('noProjects')}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/landings"
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-3 w-fit"
        >
          <ChevronLeft size={13} /> {t('title')}
        </Link>
        <h1 className="text-xl font-semibold">{t('new')}</h1>
      </div>
      <LandingForm projects={projects} domains={domains} />
    </div>
  )
}

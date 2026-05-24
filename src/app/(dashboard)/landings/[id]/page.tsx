import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { notFound, redirect } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { canEdit } from '@/lib/permissions'
import { LandingForm } from '../landing-form'
import { LandingDeleteButton } from './landing-delete-button'
import { getTranslations } from 'next-intl/server'

export default async function EditLandingPage({ params }: { params: { id: string } }) {
  const session = await auth()
  if (!canEdit(session!.user.role)) redirect('/landings')
  const t = await getTranslations('Landings')

  const [landing, projects, domains] = await Promise.all([
    db.landing.findUnique({
      where: { id: params.id },
      select: {
        id: true,
        name: true,
        slug: true,
        projectId: true,
        domainId: true,
        html: true,
        theme: true,
        pixelIds: true,
      },
    }),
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

  if (!landing) notFound()

  return (
    <div className="space-y-4">
      <div>
        <Link
          href="/landings"
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-3 w-fit"
        >
          <ChevronLeft size={13} /> {t('title')}
        </Link>
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">{landing.name}</h1>
          <LandingDeleteButton landingId={landing.id} />
        </div>
      </div>
      <LandingForm
        projects={projects}
        domains={domains}
        landing={{ ...landing, theme: landing.theme as 'auto' | 'dark' | 'light' }}
      />
    </div>
  )
}

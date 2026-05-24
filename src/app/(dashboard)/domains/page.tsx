import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { canEdit } from '@/lib/permissions'
import { DomainsClient } from './domains-client'
import { getTranslations } from 'next-intl/server'

export default async function DomainsPage() {
  const session = await auth()
  const userCanEdit = canEdit(session!.user.role)
  const t = await getTranslations('Domains')

  const domains = await db.domain.findMany({
    orderBy: { createdAt: 'desc' },
    select: { id: true, name: true, ipAddress: true, verified: true, expiresAt: true, createdAt: true },
  })

  return (
    <div className="space-y-6 max-w-[1000px]">
      <div>
        <h1 className="text-xl font-semibold">{t('title')}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{t('count', { count: domains.length })}</p>
      </div>
      <DomainsClient domains={domains} canEdit={userCanEdit} />
    </div>
  )
}

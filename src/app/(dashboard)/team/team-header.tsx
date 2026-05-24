'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { InviteUserForm } from '@/components/team/invite-user-form'
import { useRouter } from 'next/navigation'

interface Props {
  count: number
}

export function TeamHeader({ count }: Props) {
  const t = useTranslations('Team')
  const [showInvite, setShowInvite] = useState(false)
  const router = useRouter()

  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t('memberCount', { count })}</p>
        </div>
        <Button size="sm" className="h-8 gap-1.5" onClick={() => setShowInvite((v) => !v)}>
          <Plus size={14} /> {t('add')}
        </Button>
      </div>

      {showInvite && (
        <InviteUserForm
          onClose={() => setShowInvite(false)}
          onSuccess={() => {
            setShowInvite(false)
            router.refresh()
          }}
        />
      )}
    </>
  )
}

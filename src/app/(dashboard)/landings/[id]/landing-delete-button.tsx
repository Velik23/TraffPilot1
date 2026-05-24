'use client'

import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { deleteLanding } from '@/lib/actions/landings'
import { Button } from '@/components/ui/button'

export function LandingDeleteButton({ landingId }: { landingId: string }) {
  const t = useTranslations('Landings')
  const router = useRouter()

  async function handleDelete() {
    if (!confirm(t('deleteConfirm'))) return
    await deleteLanding(landingId)
    router.push('/landings')
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      className="h-8 text-destructive hover:text-destructive"
      onClick={handleDelete}
    >
      {t('delete')}
    </Button>
  )
}

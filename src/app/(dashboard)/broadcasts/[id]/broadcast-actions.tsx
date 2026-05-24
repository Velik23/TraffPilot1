'use client'

import { useRouter } from 'next/navigation'
import { sendBroadcast, cancelBroadcast, deleteBroadcast } from '@/lib/actions/broadcasts'
import { Button } from '@/components/ui/button'
import { Send } from 'lucide-react'
import { useState } from 'react'
import { useTranslations } from 'next-intl'

interface Props {
  broadcastId: string
  status: string
}

export function BroadcastActions({ broadcastId, status }: Props) {
  const router = useRouter()
  const t = useTranslations('Broadcasts')
  const [loading, setLoading] = useState(false)

  async function handleSend() {
    setLoading(true)
    await sendBroadcast(broadcastId)
    setLoading(false)
    router.refresh()
  }

  async function handleCancel() {
    if (!confirm(t('detail.cancelConfirm'))) return
    setLoading(true)
    await cancelBroadcast(broadcastId)
    setLoading(false)
    router.refresh()
  }

  async function handleDelete() {
    if (!confirm(t('detail.deleteConfirm'))) return
    setLoading(true)
    await deleteBroadcast(broadcastId)
    router.push('/broadcasts')
  }

  return (
    <div className="flex gap-2">
      {status === 'draft' && (
        <Button size="sm" className="h-8 gap-1.5" onClick={handleSend} disabled={loading}>
          <Send size={13} />
          {loading ? t('detail.launching') : t('detail.sending')}
        </Button>
      )}
      {(status === 'queued' || status === 'running') && (
        <Button
          variant="outline"
          size="sm"
          className="h-8"
          onClick={handleCancel}
          disabled={loading}
        >
          {t('detail.cancel')}
        </Button>
      )}
      {(status === 'draft' || status === 'completed' || status === 'cancelled' || status === 'failed') && (
        <Button
          variant="ghost"
          size="sm"
          className="h-8 text-destructive hover:text-destructive"
          onClick={handleDelete}
          disabled={loading}
        >
          {t('detail.delete')}
        </Button>
      )}
    </div>
  )
}

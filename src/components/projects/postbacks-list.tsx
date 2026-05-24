'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { createPostback, togglePostback, deletePostback } from '@/lib/actions/postbacks'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Trash2 } from 'lucide-react'

interface Postback {
  id: string
  eventType: string
  method: string
  urlTemplate: string
  enabled: boolean
}

const EVENT_KEYS = [
  'subscribe',
  'unsubscribe',
  'contact',
  'registration',
  'first_deposit',
  'repeat_deposit',
  'bot_activation',
  'custom',
] as const

interface Props {
  projectId: string
  postbacks: Postback[]
  canEdit: boolean
}

export function PostbacksList({ projectId, postbacks, canEdit }: Props) {
  const t = useTranslations('Postbacks')
  const tc = useTranslations('Common')
  const router = useRouter()
  const [showAdd, setShowAdd] = useState(false)
  const [eventType, setEventType] = useState('first_deposit')
  const [method, setMethod] = useState<'GET' | 'POST'>('GET')
  const [urlTemplate, setUrlTemplate] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleCreate() {
    setError(null)
    setSaving(true)
    const result = await createPostback(projectId, {
      eventType: eventType as Parameters<typeof createPostback>[1]['eventType'],
      method,
      urlTemplate,
    })
    setSaving(false)
    if (result.error) { setError(result.error); return }
    setUrlTemplate(''); setShowAdd(false)
    router.refresh()
  }

  async function handleToggle(id: string, enabled: boolean) {
    await togglePostback(id, projectId, !enabled)
    router.refresh()
  }

  async function handleDelete(id: string) {
    if (!confirm(t('delete'))) return
    await deletePostback(id, projectId)
    router.refresh()
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">{t('macros')}</p>

      {postbacks.length === 0 && !showAdd && (
        <p className="text-sm text-muted-foreground">{t('empty')}</p>
      )}

      {postbacks.map((pb) => (
        <div key={pb.id} className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-secondary">
                  {t(`events.${pb.eventType}`)}
                </span>
                <span className="text-xs text-muted-foreground font-mono">{pb.method}</span>
                <span className={`text-xs ${pb.enabled ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                  {pb.enabled ? tc('active') : tc('disabled')}
                </span>
              </div>
              <p className="text-xs font-mono text-muted-foreground truncate">{pb.urlTemplate}</p>
            </div>
            {canEdit && (
              <div className="flex gap-1 shrink-0">
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => handleToggle(pb.id, pb.enabled)}>
                  {pb.enabled ? tc('disconnect') : tc('connect')}
                </Button>
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(pb.id)}>
                  <Trash2 size={12} />
                </Button>
              </div>
            )}
          </div>
        </div>
      ))}

      {canEdit && !showAdd && (
        <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => setShowAdd(true)}>
          <Plus size={13} /> {t('add')}
        </Button>
      )}

      {showAdd && (
        <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-4 space-y-3">
          <h4 className="text-sm font-medium">{t('add')}</h4>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">{t('form.eventType')}</Label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                {EVENT_KEYS.map((key) => (
                  <option key={key} value={key}>{t(`events.${key}`)}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('form.method')}</Label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value as 'GET' | 'POST')}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('form.url')}</Label>
            <Input
              value={urlTemplate}
              onChange={(e) => setUrlTemplate(e.target.value)}
              placeholder="https://tracker.com/postback?sub={'{sub_id}'}&event={'{event}'}"
              className="h-9 font-mono text-xs"
            />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button size="sm" className="h-8" onClick={handleCreate} disabled={saving || !urlTemplate}>
              {saving ? t('form.adding') : t('form.add')}
            </Button>
            <Button variant="ghost" size="sm" className="h-8" onClick={() => { setShowAdd(false); setError(null) }}>
              {tc('cancel')}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

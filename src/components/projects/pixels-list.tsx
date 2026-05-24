'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { createPixel, togglePixel, deletePixel } from '@/lib/actions/pixels'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Trash2 } from 'lucide-react'

interface Pixel {
  id: string
  provider: string
  pixelId: string
  accessToken: string
  testEventCode: string | null
  events: string[]
  enabled: boolean
}

const ALL_EVENT_KEYS = [
  'subscribe',
  'unsubscribe',
  'contact',
  'registration',
  'first_deposit',
  'repeat_deposit',
  'bot_activation',
] as const

interface Props {
  projectId: string
  pixels: Pixel[]
  canEdit: boolean
}

export function PixelsList({ projectId, pixels, canEdit }: Props) {
  const t = useTranslations('Pixels')
  const tc = useTranslations('Common')
  const router = useRouter()
  const [showAdd, setShowAdd] = useState(false)
  const [provider, setProvider] = useState<'facebook' | 'tiktok'>('facebook')
  const [pixelId, setPixelId] = useState('')
  const [accessToken, setAccessToken] = useState('')
  const [testEventCode, setTestEventCode] = useState('')
  const [events, setEvents] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function toggleEvent(v: string) {
    setEvents((prev) => prev.includes(v) ? prev.filter((e) => e !== v) : [...prev, v])
  }

  async function handleCreate() {
    setError(null)
    setSaving(true)
    const result = await createPixel(projectId, { provider, pixelId, accessToken, testEventCode: testEventCode || undefined, events })
    setSaving(false)
    if (result.error) { setError(result.error); return }
    setPixelId(''); setAccessToken(''); setTestEventCode(''); setEvents([])
    setShowAdd(false)
    router.refresh()
  }

  async function handleToggle(id: string, enabled: boolean) {
    await togglePixel(id, projectId, !enabled)
    router.refresh()
  }

  async function handleDelete(id: string) {
    if (!confirm(t('delete'))) return
    await deletePixel(id, projectId)
    router.refresh()
  }

  return (
    <div className="space-y-3">
      {pixels.length === 0 && !showAdd && (
        <p className="text-sm text-muted-foreground">{t('empty')}</p>
      )}

      {pixels.map((p) => (
        <div key={p.id} className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${p.provider === 'facebook' ? 'bg-blue-500/10 text-blue-500' : 'bg-black/10 text-foreground'}`}>
                {p.provider === 'facebook' ? 'Facebook' : 'TikTok'}
              </span>
              <span className="text-sm font-mono">{p.pixelId}</span>
              <span className={`text-xs ${p.enabled ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                {p.enabled ? tc('active') : tc('disabled')}
              </span>
            </div>
            {canEdit && (
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => handleToggle(p.id, p.enabled)}>
                  {p.enabled ? tc('disconnect') : tc('connect')}
                </Button>
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(p.id)}>
                  <Trash2 size={12} />
                </Button>
              </div>
            )}
          </div>
          {p.events.length > 0 && (
            <p className="text-xs text-muted-foreground">
              {t('form.eventsLabel')}: {p.events.map((e) => t(`events.${e}` as Parameters<typeof t>[0])).join(', ')}
            </p>
          )}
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
              <Label className="text-xs">{t('form.provider')}</Label>
              <select
                value={provider}
                onChange={(e) => setProvider(e.target.value as 'facebook' | 'tiktok')}
                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="facebook">Facebook</option>
                <option value="tiktok">TikTok</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('form.pixelId')}</Label>
              <Input value={pixelId} onChange={(e) => setPixelId(e.target.value)} placeholder="123456789" className="h-9" />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('form.accessToken')}</Label>
            <Input value={accessToken} onChange={(e) => setAccessToken(e.target.value)} placeholder="EAAxx..." className="h-9" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('form.testEvent')}</Label>
            <Input value={testEventCode} onChange={(e) => setTestEventCode(e.target.value)} placeholder="TEST12345" className="h-9" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('form.eventsLabel')}</Label>
            <div className="flex flex-wrap gap-2">
              {ALL_EVENT_KEYS.map((key) => (
                <label key={key} className="flex items-center gap-1.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={events.includes(key)}
                    onChange={() => toggleEvent(key)}
                    className="w-3.5 h-3.5"
                  />
                  <span className="text-xs">{t(`events.${key}`)}</span>
                </label>
              ))}
            </div>
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button size="sm" className="h-8" onClick={handleCreate} disabled={saving || !pixelId || !accessToken}>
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

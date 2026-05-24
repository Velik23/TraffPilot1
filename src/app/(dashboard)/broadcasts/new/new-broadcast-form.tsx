'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createBroadcast, sendBroadcast } from '@/lib/actions/broadcasts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Trash2, Upload, Loader2, Send } from 'lucide-react'
import { useTranslations } from 'next-intl'

interface ButtonData { text: string; url: string }
interface Project { id: string; name: string; _count: { subscribers: number } }

interface Props {
  projects: Project[]
  defaultProjectId?: string
}

export function NewBroadcastForm({ projects, defaultProjectId }: Props) {
  const router = useRouter()
  const t = useTranslations('Broadcasts')
  const [projectId, setProjectId] = useState(defaultProjectId ?? projects[0]?.id ?? '')
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [mediaUrl, setMediaUrl] = useState('')
  const [mediaType, setMediaType] = useState('')
  const [buttons, setButtons] = useState<ButtonData[]>([])
  const [filterBotActivated, setFilterBotActivated] = useState(false)
  const [saving, setSaving] = useState(false)
  const [sending, setSending] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch('/api/upload', { method: 'POST', body: fd })
    const data = await res.json()
    if (data.url) { setMediaUrl(data.url); setMediaType(data.mediaType) }
    setUploading(false)
    e.target.value = ''
  }

  async function saveDraft() {
    setError(null)
    setSaving(true)
    const result = await createBroadcast(projectId, {
      name, text, mediaUrl: mediaUrl || undefined, mediaType: mediaType || undefined,
      buttons, filterBotActivated,
    })
    setSaving(false)
    if (result.error) { setError(result.error); return null }
    return result.id!
  }

  async function handleSaveDraft() {
    const id = await saveDraft()
    if (id) router.push(`/broadcasts/${id}`)
  }

  async function handleSend() {
    setError(null)
    setSending(true)
    const id = await saveDraft()
    if (!id) { setSending(false); return }
    const result = await sendBroadcast(id)
    setSending(false)
    if (result.error) { setError(result.error); return }
    router.push(`/broadcasts/${id}`)
  }

  const selectedProject = projects.find(p => p.id === projectId)

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-5 space-y-4">
        <div className="space-y-1.5">
          <Label className="text-xs">{t('form.project')}</Label>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p._count.subscribers} {t('form.subscribersShort')})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">{t('form.name')}</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('form.namePlaceholder')}
            className="h-9"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">{t('form.messageLabel')}</Label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('form.messageLabel')}
            rows={5}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
          />
          <p className="text-[11px] text-muted-foreground text-right">{text.length}/4096</p>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">{t('form.mediaLabel')}</Label>
          <div className="flex gap-2">
            <Input
              value={mediaUrl}
              onChange={(e) => setMediaUrl(e.target.value)}
              placeholder="URL"
              className="h-9 text-xs flex-1"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-9 w-9 p-0 shrink-0"
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
            </Button>
            <input ref={fileRef} type="file" accept="image/*,video/*" className="hidden" onChange={handleUpload} />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs">{t('form.buttonsLabel')}</Label>
            {buttons.length < 5 && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 text-xs gap-1 px-2"
                onClick={() => setButtons(p => [...p, { text: '', url: '' }])}
              >
                <Plus size={10} /> {t('form.addButton')}
              </Button>
            )}
          </div>
          {buttons.map((btn, i) => (
            <div key={i} className="flex gap-2">
              <Input
                value={btn.text}
                onChange={(e) => setButtons(p => p.map((b, idx) => idx === i ? { ...b, text: e.target.value } : b))}
                placeholder={t('form.buttonText')}
                className="h-8 text-xs w-32 shrink-0"
              />
              <Input
                value={btn.url}
                onChange={(e) => setButtons(p => p.map((b, idx) => idx === i ? { ...b, url: e.target.value } : b))}
                placeholder="https://..."
                className="h-8 text-xs flex-1"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive shrink-0"
                onClick={() => setButtons(p => p.filter((_, idx) => idx !== i))}
              >
                <Trash2 size={12} />
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-4">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={filterBotActivated}
            onChange={(e) => setFilterBotActivated(e.target.checked)}
            className="w-4 h-4"
          />
          <div>
            <p className="text-xs font-medium">{t('form.onlyBot')}</p>
            <p className="text-[11px] text-muted-foreground">
              {t('form.onlyBotDesc')}
            </p>
          </div>
        </label>
      </div>

      {selectedProject && (
        <p className="text-xs text-muted-foreground px-1">
          {t('form.recipientsEst')} <strong>{selectedProject._count.subscribers}</strong>
          {filterBotActivated ? ` ${t('form.filterNote')}` : ''}
        </p>
      )}

      {error && (
        <p className="text-xs text-destructive">{error}</p>
      )}

      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="h-8"
          onClick={handleSaveDraft}
          disabled={saving || sending || !name || !text}
        >
          {saving ? t('form.saving') : t('form.saveDraft')}
        </Button>
        <Button
          size="sm"
          className="h-8 gap-1.5"
          onClick={handleSend}
          disabled={saving || sending || !name || !text}
        >
          {sending ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}
          {sending ? t('form.launching') : t('form.sending')}
        </Button>
      </div>
    </div>
  )
}

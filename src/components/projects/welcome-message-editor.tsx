'use client'

import { useState, useRef } from 'react'
import { upsertWelcomeMessage } from '@/lib/actions/welcome-message'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Trash2, Upload, Loader2 } from 'lucide-react'
import { useTranslations } from 'next-intl'

interface ButtonData {
  text: string
  url: string
}

interface WelcomeData {
  text: string
  mediaUrl: string | null
  mediaType: string | null
  buttons: ButtonData[]
  enabled: boolean
}

interface Props {
  projectId: string
  welcome: WelcomeData | null
  canEdit: boolean
}

export function WelcomeMessageEditor({ projectId, welcome, canEdit }: Props) {
  const t = useTranslations('WelcomeMessage')
  const [text, setText] = useState(welcome?.text ?? '')
  const [buttons, setButtons] = useState<ButtonData[]>((welcome?.buttons as ButtonData[]) ?? [])
  const [enabled, setEnabled] = useState(welcome?.enabled ?? true)
  const [mediaUrl, setMediaUrl] = useState(welcome?.mediaUrl ?? '')
  const [mediaType, setMediaType] = useState(welcome?.mediaType ?? '')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saved, setSaved] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch('/api/upload', { method: 'POST', body: fd })
    const data = await res.json()
    if (data.url) {
      setMediaUrl(data.url)
      setMediaType(data.mediaType)
    }
    setUploading(false)
    e.target.value = ''
  }

  async function handleSave() {
    setSaving(true)
    await upsertWelcomeMessage(projectId, {
      text,
      buttons,
      enabled,
      mediaUrl: mediaUrl || undefined,
      mediaType: mediaType || undefined,
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  function addButton() {
    if (buttons.length >= 5) return
    setButtons((prev) => [...prev, { text: '', url: '' }])
  }

  function updateButton(i: number, field: keyof ButtonData, value: string) {
    setButtons((prev) => prev.map((b, idx) => (idx === i ? { ...b, [field]: value } : b)))
  }

  function removeButton(i: number) {
    setButtons((prev) => prev.filter((_, idx) => idx !== i))
  }

  return (
    <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">{t('title')}</h3>
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <span className="text-xs text-muted-foreground">{t('enabled')}</span>
          <input
            type="checkbox"
            checked={enabled}
            onChange={(e) => setEnabled(e.target.checked)}
            disabled={!canEdit}
            className="w-4 h-4"
          />
        </label>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs">{t('textLabel')}</Label>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('textPlaceholder')}
          disabled={!canEdit}
          rows={4}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-0 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
        />
        <p className="text-[11px] text-muted-foreground text-right">{text.length}/4096</p>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs">{t('mediaLabel')}</Label>
        <div className="flex gap-2">
          <Input
            value={mediaUrl}
            onChange={(e) => setMediaUrl(e.target.value)}
            placeholder="URL"
            className="h-9 text-xs flex-1"
            disabled={!canEdit}
          />
          {canEdit && (
            <>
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
              <input
                ref={fileRef}
                type="file"
                accept="image/*,video/*"
                className="hidden"
                onChange={handleUpload}
              />
            </>
          )}
        </div>
        {mediaUrl && (
          <p className="text-[11px] text-muted-foreground truncate">{mediaUrl}</p>
        )}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-xs">{t('buttonsLabel')}</Label>
          {canEdit && buttons.length < 5 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-6 text-xs gap-1 px-2"
              onClick={addButton}
            >
              <Plus size={10} /> {t('addButton')}
            </Button>
          )}
        </div>
        {buttons.map((btn, i) => (
          <div key={i} className="flex gap-2">
            <Input
              value={btn.text}
              onChange={(e) => updateButton(i, 'text', e.target.value)}
              placeholder={t('buttonText')}
              className="h-8 text-xs w-36 shrink-0"
              disabled={!canEdit}
            />
            <Input
              value={btn.url}
              onChange={(e) => updateButton(i, 'url', e.target.value)}
              placeholder="https://..."
              className="h-8 text-xs flex-1"
              disabled={!canEdit}
            />
            {canEdit && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive shrink-0"
                onClick={() => removeButton(i)}
              >
                <Trash2 size={12} />
              </Button>
            )}
          </div>
        ))}
      </div>

      {canEdit && (
        <Button size="sm" className="h-8" onClick={handleSave} disabled={saving || !text.trim()}>
          {saving ? t('saving') : saved ? t('saved') : t('save')}
        </Button>
      )}
    </div>
  )
}

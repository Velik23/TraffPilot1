'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useTranslations } from 'next-intl'
import { createScenario, toggleScenario, deleteScenario } from '@/lib/actions/scenarios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Trash2, Pencil } from 'lucide-react'

interface Scenario {
  id: string
  name: string
  triggerType: string
  enabled: boolean
  stats: { started: number; sent: number; queued: number; errors: number }
  _count: { steps: number }
}

const TRIGGER_KEYS = [
  'subscribe',
  'bot_activation',
  'first_deposit',
  'repeat_deposit',
  'registration',
  'unsubscribe',
  'custom_event',
] as const

interface Props {
  projectId: string
  scenarios: Scenario[]
  canEdit: boolean
}

export function ScenariosList({ projectId, scenarios, canEdit }: Props) {
  const t = useTranslations('Scenarios')
  const tc = useTranslations('Common')
  const router = useRouter()
  const [showAdd, setShowAdd] = useState(false)
  const [name, setName] = useState('')
  const [triggerType, setTriggerType] = useState('subscribe')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleCreate() {
    setError(null)
    setSaving(true)
    const result = await createScenario(projectId, {
      name,
      triggerType: triggerType as Parameters<typeof createScenario>[1]['triggerType'],
    })
    setSaving(false)
    if (result.error) { setError(result.error); return }
    router.push(`/scenarios/${result.id}`)
  }

  async function handleToggle(id: string, enabled: boolean) {
    await toggleScenario(id, !enabled)
    router.refresh()
  }

  async function handleDelete(id: string) {
    if (!confirm(t('deleteConfirm'))) return
    await deleteScenario(id)
    router.refresh()
  }

  return (
    <div className="space-y-3">
      {scenarios.length === 0 && !showAdd && (
        <p className="text-sm text-muted-foreground">{t('empty')}</p>
      )}

      {scenarios.map((s) => (
        <div key={s.id} className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium truncate">{s.name}</span>
                <span className={`text-xs ${s.enabled ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                  {s.enabled ? t('active') : t('inactive')}
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span>{t('cols.trigger')}: {t(`triggers.${s.triggerType}`)}</span>
                <span>{t('cols.steps')}: {s._count.steps}</span>
                {s.stats.started > 0 && <span>{t('cols.started')}: {s.stats.started}</span>}
              </div>
            </div>
            {canEdit && (
              <div className="flex gap-1 shrink-0">
                <Link href={`/scenarios/${s.id}`}>
                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground">
                    <Pencil size={12} />
                  </Button>
                </Link>
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => handleToggle(s.id, s.enabled)}>
                  {s.enabled ? tc('disconnect') : tc('connect')}
                </Button>
                <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive" onClick={() => handleDelete(s.id)}>
                  <Trash2 size={12} />
                </Button>
              </div>
            )}
          </div>
        </div>
      ))}

      {canEdit && !showAdd && (
        <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => setShowAdd(true)}>
          <Plus size={13} /> {t('create')}
        </Button>
      )}

      {showAdd && (
        <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-4 space-y-3 max-w-md">
          <h4 className="text-sm font-medium">{t('new')}</h4>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('cols.name')}</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('form.namePlaceholder')} className="h-9" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('cols.trigger')}</Label>
            <select
              value={triggerType}
              onChange={(e) => setTriggerType(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {TRIGGER_KEYS.map((key) => (
                <option key={key} value={key}>{t(`triggers.${key}`)}</option>
              ))}
            </select>
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button size="sm" className="h-8" onClick={handleCreate} disabled={saving || !name}>
              {saving ? tc('creating') : t('createAndSetup')}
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

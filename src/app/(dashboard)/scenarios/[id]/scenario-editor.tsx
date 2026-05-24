'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { saveScenarioSteps, updateScenario, deleteScenario } from '@/lib/actions/scenarios'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Trash2, ChevronUp, ChevronDown, Loader2 } from 'lucide-react'

interface ButtonData { text: string; url: string }

interface Step {
  id?: string
  order: number
  delayMinutes: number
  text: string
  mediaUrl: string
  mediaType: string
  buttons: ButtonData[]
}

interface Scenario {
  id: string
  name: string
  triggerType: string
  enabled: boolean
  projectId: string
}

interface Props {
  scenario: Scenario
  initialSteps: Step[]
}

export function ScenarioEditor({ scenario, initialSteps }: Props) {
  const t = useTranslations('Scenarios')
  const tc = useTranslations('Common')
  const router = useRouter()
  const [name, setName] = useState(scenario.name)
  const [triggerType, setTriggerType] = useState(scenario.triggerType)
  const [steps, setSteps] = useState<Step[]>(initialSteps)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const TRIGGER_KEYS = [
    'subscribe', 'bot_activation', 'first_deposit', 'repeat_deposit',
    'registration', 'unsubscribe', 'custom_event',
  ] as const

  function addStep() {
    const maxOrder = steps.reduce((m, s) => Math.max(m, s.order), -1)
    setSteps((prev) => [...prev, { order: maxOrder + 1, delayMinutes: 0, text: '', mediaUrl: '', mediaType: '', buttons: [] }])
  }

  function removeStep(idx: number) {
    setSteps((prev) => prev.filter((_, i) => i !== idx).map((s, i) => ({ ...s, order: i })))
  }

  function moveStep(idx: number, dir: -1 | 1) {
    const next = idx + dir
    if (next < 0 || next >= steps.length) return
    setSteps((prev) => {
      const arr = [...prev]
      ;[arr[idx], arr[next]] = [arr[next], arr[idx]]
      return arr.map((s, i) => ({ ...s, order: i }))
    })
  }

  function updateStep(idx: number, patch: Partial<Step>) {
    setSteps((prev) => prev.map((s, i) => i === idx ? { ...s, ...patch } : s))
  }

  function addButton(stepIdx: number) {
    updateStep(stepIdx, { buttons: [...steps[stepIdx].buttons, { text: '', url: '' }] })
  }

  function updateButton(stepIdx: number, btnIdx: number, patch: Partial<ButtonData>) {
    const buttons = steps[stepIdx].buttons.map((b, i) => i === btnIdx ? { ...b, ...patch } : b)
    updateStep(stepIdx, { buttons })
  }

  function removeButton(stepIdx: number, btnIdx: number) {
    updateStep(stepIdx, { buttons: steps[stepIdx].buttons.filter((_, i) => i !== btnIdx) })
  }

  async function handleSave() {
    setError(null)
    setSaving(true)
    const [r1, r2] = await Promise.all([
      updateScenario(scenario.id, {
        name,
        triggerType: triggerType as Parameters<typeof updateScenario>[1]['triggerType'],
        enabled: scenario.enabled,
      }),
      saveScenarioSteps(scenario.id, steps.map((s) => ({
        order: s.order,
        delayMinutes: s.delayMinutes,
        text: s.text,
        mediaUrl: s.mediaUrl || undefined,
        mediaType: s.mediaType || undefined,
        buttons: s.buttons,
      }))),
    ])
    setSaving(false)
    if (r1.error || r2.error) { setError(r1.error ?? r2.error ?? tc('error')); return }
    router.push(`/projects/${scenario.projectId}?tab=scenarios`)
  }

  async function handleDelete() {
    if (!confirm(t('editor.deleteConfirm'))) return
    setDeleting(true)
    await deleteScenario(scenario.id)
    router.push(`/projects/${scenario.projectId}`)
  }

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-5 space-y-4">
        <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{t('editor.settingsTitle')}</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs">{t('editor.name')}</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} className="h-9" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('editor.trigger')}</Label>
            <select
              value={triggerType}
              onChange={(e) => setTriggerType(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {TRIGGER_KEYS.map((k) => (
                <option key={k} value={k}>{t(`triggers.${k}`)}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">{t('editor.stepsTitle', { count: steps.length })}</h3>
          <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={addStep}>
            <Plus size={12} /> {t('editor.addStep')}
          </Button>
        </div>

        {steps.length === 0 && (
          <div className="rounded-lg border border-dashed p-8 text-center">
            <p className="text-sm text-muted-foreground">{t('editor.emptySteps')}</p>
          </div>
        )}

        {steps.map((step, idx) => (
          <div key={idx} className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">{t('editor.stepNum', { num: idx + 1 })}</span>
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => moveStep(idx, -1)} disabled={idx === 0}>
                  <ChevronUp size={12} />
                </Button>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => moveStep(idx, 1)} disabled={idx === steps.length - 1}>
                  <ChevronDown size={12} />
                </Button>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive" onClick={() => removeStep(idx)}>
                  <Trash2 size={12} />
                </Button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">{t('editor.delayLabel')}</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min={0}
                  value={step.delayMinutes}
                  onChange={(e) => updateStep(idx, { delayMinutes: Math.max(0, parseInt(e.target.value) || 0) })}
                  className="h-8 w-24 text-xs"
                />
                <span className="text-xs text-muted-foreground">{t('editor.minutes')}</span>
                {step.delayMinutes > 0 && (
                  <span className="text-xs text-muted-foreground">
                    ({step.delayMinutes >= 60
                      ? `${Math.floor(step.delayMinutes / 60)} ${t('editor.hours')} ${step.delayMinutes % 60} ${t('editor.mins')}`
                      : `${step.delayMinutes} ${t('editor.mins')}`})
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">{t('editor.textLabel')}</Label>
              <textarea
                value={step.text}
                onChange={(e) => updateStep(idx, { text: e.target.value })}
                rows={3}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">{t('editor.mediaUrlLabel')}</Label>
              <Input
                value={step.mediaUrl}
                onChange={(e) => updateStep(idx, { mediaUrl: e.target.value, mediaType: e.target.value ? (step.mediaType || 'photo') : '' })}
                placeholder="https://..."
                className="h-8 text-xs"
              />
            </div>

            {step.mediaUrl && (
              <div className="space-y-1.5">
                <Label className="text-xs">{t('editor.mediaType')}</Label>
                <div className="flex gap-2">
                  {(['photo', 'video'] as const).map((mt) => (
                    <button
                      key={mt}
                      onClick={() => updateStep(idx, { mediaType: mt })}
                      className={`px-3 py-1 rounded border text-xs ${step.mediaType === mt ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-secondary'}`}
                    >
                      {mt === 'photo' ? t('editor.photo') : t('editor.video')}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs">{t('editor.buttonsLabel')}</Label>
                {step.buttons.length < 5 && (
                  <Button variant="ghost" size="sm" className="h-6 text-xs gap-1 px-2" onClick={() => addButton(idx)}>
                    <Plus size={10} /> {tc('add')}
                  </Button>
                )}
              </div>
              {step.buttons.map((btn, bi) => (
                <div key={bi} className="flex gap-2">
                  <Input
                    value={btn.text}
                    onChange={(e) => updateButton(idx, bi, { text: e.target.value })}
                    placeholder={t('editor.buttonTextPlaceholder')}
                    className="h-7 text-xs w-28 shrink-0"
                  />
                  <Input
                    value={btn.url}
                    onChange={(e) => updateButton(idx, bi, { url: e.target.value })}
                    placeholder="https://..."
                    className="h-7 text-xs flex-1"
                  />
                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive shrink-0" onClick={() => removeButton(idx, bi)}>
                    <Trash2 size={11} />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="flex gap-2">
        <Button size="sm" className="h-8" onClick={handleSave} disabled={saving || !name}>
          {saving ? <><Loader2 size={13} className="animate-spin mr-1.5" />{t('editor.saving')}</> : t('editor.save')}
        </Button>
        <Button variant="ghost" size="sm" className="h-8" onClick={() => router.push(`/projects/${scenario.projectId}`)}>
          {tc('cancel')}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 text-destructive hover:text-destructive ml-auto"
          onClick={handleDelete}
          disabled={deleting}
        >
          {t('editor.delete')}
        </Button>
      </div>
    </div>
  )
}

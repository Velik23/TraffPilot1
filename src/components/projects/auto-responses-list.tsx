'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import {
  createAutoResponse,
  updateAutoResponse,
  deleteAutoResponse,
  toggleAutoResponse,
} from '@/lib/actions/auto-responses'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Trash2, Pencil, Check, X } from 'lucide-react'

interface AutoResponse {
  id: string
  trigger: string
  text: string
  enabled: boolean
}

interface Props {
  projectId: string
  responses: AutoResponse[]
  canEdit: boolean
}

interface RowForm {
  trigger: string
  text: string
}

export function AutoResponsesList({ projectId, responses: initial, canEdit }: Props) {
  const t = useTranslations('AutoResponses')
  const router = useRouter()
  const [responses, setResponses] = useState<AutoResponse[]>(initial)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState<RowForm>({ trigger: '', text: '' })
  const [showNew, setShowNew] = useState(false)
  const [newForm, setNewForm] = useState<RowForm>({ trigger: '', text: '' })
  const [saving, setSaving] = useState(false)

  async function handleCreate() {
    if (!newForm.trigger || !newForm.text) return
    setSaving(true)
    await createAutoResponse(projectId, { ...newForm, enabled: true })
    setSaving(false)
    setNewForm({ trigger: '', text: '' })
    setShowNew(false)
    router.refresh()
  }

  async function handleUpdate(id: string) {
    if (!editForm.trigger || !editForm.text) return
    setSaving(true)
    const result = await updateAutoResponse(id, projectId, { ...editForm, enabled: true })
    if (!result.error) {
      setResponses((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...editForm } : r)),
      )
      setEditingId(null)
    }
    setSaving(false)
  }

  async function handleDelete(id: string) {
    await deleteAutoResponse(id, projectId)
    setResponses((prev) => prev.filter((r) => r.id !== id))
  }

  async function handleToggle(id: string) {
    await toggleAutoResponse(id, projectId)
    setResponses((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r)),
    )
  }

  function startEdit(r: AutoResponse) {
    setEditingId(r.id)
    setEditForm({ trigger: r.trigger, text: r.text })
  }

  return (
    <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">{t('title')}</h3>
        {canEdit && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={() => setShowNew(true)}
          >
            <Plus size={11} /> {t('add')}
          </Button>
        )}
      </div>

      {responses.length === 0 && !showNew && (
        <p className="text-xs text-muted-foreground">{t('empty')}</p>
      )}

      <div className="space-y-2">
        {responses.map((r) =>
          editingId === r.id ? (
            <div key={r.id} className="rounded-md border border-border p-3 space-y-2">
              <div className="flex gap-2">
                <div className="space-y-1 w-36 shrink-0">
                  <Label className="text-[10px] text-muted-foreground">{t('trigger')}</Label>
                  <Input
                    value={editForm.trigger}
                    onChange={(e) => setEditForm((f) => ({ ...f, trigger: e.target.value }))}
                    className="h-7 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1 flex-1">
                  <Label className="text-[10px] text-muted-foreground">{t('response')}</Label>
                  <Input
                    value={editForm.text}
                    onChange={(e) => setEditForm((f) => ({ ...f, text: e.target.value }))}
                    className="h-7 text-xs"
                  />
                </div>
              </div>
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  className="h-6 text-xs px-2"
                  onClick={() => handleUpdate(r.id)}
                  disabled={saving}
                >
                  <Check size={11} />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 text-xs px-2"
                  onClick={() => setEditingId(null)}
                >
                  <X size={11} />
                </Button>
              </div>
            </div>
          ) : (
            <div
              key={r.id}
              className="flex items-center gap-3 rounded-md border border-border px-3 py-2"
            >
              <input
                type="checkbox"
                checked={r.enabled}
                onChange={() => handleToggle(r.id)}
                disabled={!canEdit}
                className="w-3.5 h-3.5 shrink-0"
              />
              <span className="font-mono text-xs text-muted-foreground w-32 truncate shrink-0">
                {r.trigger}
              </span>
              <span className="text-xs flex-1 truncate">{r.text}</span>
              {canEdit && (
                <div className="flex gap-1 shrink-0">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
                    onClick={() => startEdit(r)}
                  >
                    <Pencil size={11} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                    onClick={() => handleDelete(r.id)}
                  >
                    <Trash2 size={11} />
                  </Button>
                </div>
              )}
            </div>
          ),
        )}

        {showNew && (
          <div className="rounded-md border border-dashed border-border p-3 space-y-2">
            <div className="flex gap-2">
              <div className="space-y-1 w-36 shrink-0">
                <Label className="text-[10px] text-muted-foreground">{t('trigger')}</Label>
                <Input
                  value={newForm.trigger}
                  onChange={(e) => setNewForm((f) => ({ ...f, trigger: e.target.value }))}
                  placeholder="/start"
                  className="h-7 text-xs font-mono"
                />
              </div>
              <div className="space-y-1 flex-1">
                <Label className="text-[10px] text-muted-foreground">{t('response')}</Label>
                <Input
                  value={newForm.text}
                  onChange={(e) => setNewForm((f) => ({ ...f, text: e.target.value }))}
                  placeholder={t('responsePlaceholder')}
                  className="h-7 text-xs"
                />
              </div>
            </div>
            <div className="flex gap-1.5">
              <Button
                size="sm"
                className="h-6 text-xs px-2"
                onClick={handleCreate}
                disabled={saving || !newForm.trigger || !newForm.text}
              >
                <Check size={11} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-xs px-2"
                onClick={() => { setShowNew(false); setNewForm({ trigger: '', text: '' }) }}
              >
                <X size={11} />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

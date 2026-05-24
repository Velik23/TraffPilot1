'use client'

import { useState } from 'react'
import { updateProject, deleteProject, toggleProjectStatus } from '@/lib/actions/projects'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ProjectStatus } from '@prisma/client'
import { useTranslations } from 'next-intl'

interface ProjectData {
  id: string
  name: string
  description: string | null
  status: ProjectStatus
  joinDelay: number
  autoApprove: boolean
}

interface Props {
  project: ProjectData
  canEdit: boolean
}

export function ProjectSettingsForm({ project, canEdit }: Props) {
  const t = useTranslations('Projects')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSaving(true)
    const data = new FormData(e.currentTarget)
    await updateProject(project.id, data)
    setSaving(false)
  }

  return (
    <div className="space-y-6 max-w-lg">
      {/* Basic settings */}
      <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-5">
        <h3 className="text-sm font-medium mb-4">{t('form.basicSettings')}</h3>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="name" className="text-xs">{t('form.name')}</Label>
            <Input id="name" name="name" defaultValue={project.name} disabled={!canEdit} className="h-9" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="description" className="text-xs">{t('form.description')}</Label>
            <Input id="description" name="description" defaultValue={project.description || ''} disabled={!canEdit} className="h-9" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="joinDelay" className="text-xs">{t('form.joinDelayLabel')}</Label>
              <Input id="joinDelay" name="joinDelay" type="number" min={0} max={60} defaultValue={project.joinDelay} disabled={!canEdit} className="h-9" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t('form.autoApproveLabel')}</Label>
              <div className="flex items-center gap-2 h-9">
                <input id="autoApprove" name="autoApprove" type="checkbox" defaultChecked={project.autoApprove} disabled={!canEdit} />
                <Label htmlFor="autoApprove" className="text-xs font-normal cursor-pointer">{t('form.enabledLabel')}</Label>
              </div>
            </div>
          </div>
          {canEdit && (
            <Button type="submit" size="sm" className="h-8" disabled={saving}>
              {saving ? t('form.saving') : t('form.save')}
            </Button>
          )}
        </form>
      </div>

      {/* Danger zone */}
      {canEdit && (
        <div className="rounded-lg border border-destructive/30 bg-card p-5">
          <h3 className="text-sm font-medium text-destructive mb-1">{t('form.dangerZone')}</h3>
          <p className="text-xs text-muted-foreground mb-4">{t('form.dangerZoneDesc')}</p>
          <div className="flex gap-2">
            <form action={toggleProjectStatus.bind(null, project.id)}>
              <Button variant="outline" size="sm" className="h-8 text-xs">
                {project.status === 'active' ? t('form.deactivate') : t('form.activate')}
              </Button>
            </form>
            <form action={deleteProject.bind(null, project.id)}>
              <Button variant="destructive" size="sm" className="h-8 text-xs">
                {t('form.deleteProject')}
              </Button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

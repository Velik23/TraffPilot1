'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createLanding, updateLanding } from '@/lib/actions/landings'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useTranslations } from 'next-intl'

interface Project { id: string; name: string }
interface Domain { id: string; name: string }

interface Landing {
  id: string
  name: string
  slug: string
  projectId: string
  domainId: string | null
  html: string | null
  theme: 'auto' | 'dark' | 'light'
  pixelIds: string[]
}

interface Props {
  projects: Project[]
  domains: Domain[]
  landing?: Landing
}

export function LandingForm({ projects, domains, landing }: Props) {
  const router = useRouter()
  const t = useTranslations('Landings')
  const isEdit = !!landing
  const [projectId, setProjectId] = useState(landing?.projectId ?? projects[0]?.id ?? '')
  const [name, setName] = useState(landing?.name ?? '')
  const [slug, setSlug] = useState(landing?.slug ?? '')
  const [domainId, setDomainId] = useState(landing?.domainId ?? '')
  const [html, setHtml] = useState(landing?.html ?? '')
  const [theme, setTheme] = useState<'auto' | 'dark' | 'light'>(landing?.theme ?? 'auto')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function autoSlug(value: string) {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  }

  async function handleSave() {
    setError(null)
    setSaving(true)
    const data = { projectId, name, slug, domainId: domainId || undefined, html: html || undefined, theme, pixelIds: landing?.pixelIds ?? [] }
    const result = isEdit
      ? await updateLanding(landing.id, data)
      : await createLanding(data)
    setSaving(false)
    if (result.error) { setError(result.error); return }
    if (!isEdit && 'id' in result) router.push(`/landings/${result.id}`)
    else router.push('/landings')
  }

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-5 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label className="text-xs">{t('form.project')}</Label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('form.domainOptional')}</Label>
            <select
              value={domainId}
              onChange={(e) => setDomainId(e.target.value)}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="">{t('form.noDomain')}</option>
              {domains.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">{t('form.name')}</Label>
          <Input
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              if (!isEdit) setSlug(autoSlug(e.target.value))
            }}
            placeholder={t('form.name')}
            className="h-9"
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">{t('form.slugLabel')}</Label>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground shrink-0">/l/</span>
            <Input
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              placeholder="moya-aktsiya"
              className="h-9"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">{t('form.theme')}</Label>
          <div className="flex gap-2">
            {(['auto', 'light', 'dark'] as const).map((themeVal) => (
              <button
                key={themeVal}
                onClick={() => setTheme(themeVal)}
                className={`px-3 py-1.5 rounded-md border text-xs transition-colors ${
                  theme === themeVal
                    ? 'bg-primary text-primary-foreground border-primary'
                    : 'border-border hover:bg-secondary'
                }`}
              >
                {themeVal === 'auto' ? t('form.auto') : themeVal === 'light' ? t('form.light') : t('form.dark')}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs">{t('form.htmlLabel')}</Label>
          <textarea
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            placeholder="<!DOCTYPE html>..."
            rows={12}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs font-mono placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-y"
          />
          <p className="text-[11px] text-muted-foreground">{t('form.htmlHint')}</p>
        </div>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="flex gap-2">
        <Button size="sm" className="h-8" onClick={handleSave} disabled={saving || !name || !slug}>
          {saving ? t('form.saving') : isEdit ? t('form.save') : t('form.create')}
        </Button>
        <Button variant="ghost" size="sm" className="h-8" onClick={() => router.push('/landings')}>
          {t('form.cancel')}
        </Button>
        {isEdit && slug && (
          <a
            href={`/l/${slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto text-xs text-muted-foreground hover:text-foreground self-center"
          >
            {t('open')} /l/{slug}
          </a>
        )}
      </div>
    </div>
  )
}

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createDomain, deleteDomain, toggleDomainVerified } from '@/lib/actions/domains'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Plus, Trash2, CheckCircle2, Circle } from 'lucide-react'
import { format } from 'date-fns'
import { ru } from 'date-fns/locale'
import { useTranslations } from 'next-intl'

interface Domain {
  id: string
  name: string
  ipAddress: string | null
  verified: boolean
  expiresAt: Date | null
  createdAt: Date
}

interface Props {
  domains: Domain[]
  canEdit: boolean
}

export function DomainsClient({ domains: initial, canEdit }: Props) {
  const router = useRouter()
  const t = useTranslations('Domains')
  const tCommon = useTranslations('Common')
  const [domains, setDomains] = useState(initial)
  const [showAdd, setShowAdd] = useState(false)
  const [name, setName] = useState('')
  const [ip, setIp] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleCreate() {
    if (!name) return
    setError(null)
    setSaving(true)
    const result = await createDomain({ name, ipAddress: ip || undefined, expiresAt: expiresAt || undefined })
    setSaving(false)
    if (result.error) { setError(result.error); return }
    setName(''); setIp(''); setExpiresAt(''); setShowAdd(false)
    router.refresh()
  }

  async function handleDelete(id: string) {
    if (!confirm(t('deleteConfirm'))) return
    await deleteDomain(id)
    router.refresh()
  }

  async function handleToggleVerified(id: string, current: boolean) {
    await toggleDomainVerified(id, !current)
    router.refresh()
  }

  return (
    <div className="space-y-4">
      {domains.length === 0 && !showAdd ? (
        <div className="rounded-lg border border-dashed bg-card flex flex-col items-center justify-center py-16 text-center">
          <p className="text-sm text-muted-foreground mb-3">{t('noDomains')}</p>
          {canEdit && (
            <Button size="sm" className="h-8 gap-1.5" onClick={() => setShowAdd(true)}>
              <Plus size={13} /> {t('add')}
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/40">
                  {[t('headerDomain'), t('headerIp'), t('headerStatus'), t('headerExpires'), ''].map((h) => (
                    <th key={h} className="text-left text-xs text-muted-foreground font-medium px-4 py-2.5">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {domains.map((d) => (
                  <tr key={d.id} className="border-b border-border last:border-0 hover:bg-secondary/20 transition-colors">
                    <td className="px-4 py-3 font-medium font-mono text-sm">{d.name}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground font-mono">{d.ipAddress || '—'}</td>
                    <td className="px-4 py-3">
                      {canEdit ? (
                        <button
                          onClick={() => handleToggleVerified(d.id, d.verified)}
                          className="flex items-center gap-1.5 text-xs hover:opacity-70 transition-opacity"
                        >
                          {d.verified
                            ? <><CheckCircle2 size={13} className="text-emerald-500" /><span className="text-emerald-500">{t('verified')}</span></>
                            : <><Circle size={13} className="text-muted-foreground" /><span className="text-muted-foreground">{t('notVerified')}</span></>
                          }
                        </button>
                      ) : (
                        <span className={`text-xs flex items-center gap-1.5 ${d.verified ? 'text-emerald-500' : 'text-muted-foreground'}`}>
                          {d.verified ? <CheckCircle2 size={13} /> : <Circle size={13} />}
                          {d.verified ? t('verified') : t('notVerified')}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted-foreground tabular-nums">
                      {d.expiresAt ? format(new Date(d.expiresAt), 'd MMM yyyy', { locale: ru }) : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canEdit && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                          onClick={() => handleDelete(d.id)}
                        >
                          <Trash2 size={13} />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {canEdit && !showAdd && (
            <Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={() => setShowAdd(true)}>
              <Plus size={13} /> {t('add')}
            </Button>
          )}
        </>
      )}

      {showAdd && (
        <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-4 space-y-3 max-w-md">
          <h3 className="text-sm font-medium">{t('newDomain')}</h3>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('form.name')}</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('form.namePlaceholder')} className="h-9" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('ipOptional')}</Label>
            <Input value={ip} onChange={(e) => setIp(e.target.value)} placeholder="1.2.3.4" className="h-9" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('expiresOptional')}</Label>
            <Input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} className="h-9" />
          </div>
          {error && <p className="text-xs text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button size="sm" className="h-8" onClick={handleCreate} disabled={saving || !name}>
              {saving ? t('saving') : t('form.submit')}
            </Button>
            <Button variant="ghost" size="sm" className="h-8" onClick={() => { setShowAdd(false); setError(null) }}>
              {tCommon('cancel')}
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

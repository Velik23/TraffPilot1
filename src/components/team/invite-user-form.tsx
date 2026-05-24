'use client'

import { useState } from 'react'
import { createUser } from '@/lib/actions/team'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { X, AlertCircle } from 'lucide-react'
import type { Role } from '@prisma/client'
import { useTranslations } from 'next-intl'

interface Props {
  onClose: () => void
  onSuccess: () => void
}

const ROLES: Role[] = ['buyer', 'viewer', 'admin']

export function InviteUserForm({ onClose, onSuccess }: Props) {
  const t = useTranslations('Team')
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'buyer' as Role })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setLoading(true)
    const result = await createUser(form)
    setLoading(false)
    if (result.error) {
      setError(result.error)
    } else {
      onSuccess()
    }
  }

  return (
    <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium">{t('form.newMember')}</h3>
        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={onClose}>
          <X size={13} />
        </Button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">{t('form.name')}</Label>
            <Input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder={t('form.namePlaceholder')}
              className="h-8 text-xs"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('form.email')}</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder={t('form.emailPlaceholder')}
              className="h-8 text-xs"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs">{t('form.password')}</Label>
            <Input
              type="password"
              value={form.password}
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
              placeholder={t('form.passwordPlaceholder')}
              className="h-8 text-xs"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('form.role')}</Label>
            <select
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as Role }))}
              className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>{t(`roles.${r}` as Parameters<typeof t>[0])}</option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-1.5 text-xs text-destructive">
            <AlertCircle size={12} />
            {error}
          </div>
        )}

        <div className="flex gap-2 pt-1">
          <Button type="submit" size="sm" className="h-7 text-xs" disabled={loading}>
            {loading ? t('form.creating') : t('form.create')}
          </Button>
          <Button type="button" variant="ghost" size="sm" className="h-7 text-xs" onClick={onClose}>
            {t('form.cancel')}
          </Button>
        </div>
      </form>
    </div>
  )
}

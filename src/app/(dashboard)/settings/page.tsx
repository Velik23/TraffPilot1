'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { updateProfile, changePassword } from '@/lib/actions/settings'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { CheckCircle2, AlertCircle } from 'lucide-react'

interface UserInfo {
  name: string
  email: string
  role: string
}

function StatusMsg({ msg }: { msg: { ok: boolean; text: string } | null }) {
  if (!msg) return null
  return (
    <div className={`flex items-center gap-1.5 text-xs ${msg.ok ? 'text-emerald-500' : 'text-destructive'}`}>
      {msg.ok ? <CheckCircle2 size={12} /> : <AlertCircle size={12} />}
      {msg.text}
    </div>
  )
}

export default function SettingsPage() {
  const t = useTranslations('Settings')
  const tc = useTranslations('Common')
  const router = useRouter()
  const [user, setUser] = useState<UserInfo | null>(null)
  const [name, setName] = useState('')
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [profileSaving, setProfileSaving] = useState(false)

  const [currentPwd, setCurrentPwd] = useState('')
  const [newPwd, setNewPwd] = useState('')
  const [pwdMsg, setPwdMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pwdSaving, setPwdSaving] = useState(false)

  useEffect(() => {
    fetch('/api/me').then((r) => r.json()).then((d) => {
      setUser(d)
      setName(d.name || '')
    })
  }, [])

  async function handleProfile(e: React.FormEvent) {
    e.preventDefault()
    setProfileSaving(true)
    setProfileMsg(null)
    const result = await updateProfile({ name })
    setProfileSaving(false)
    if (result.error) {
      setProfileMsg({ ok: false, text: result.error })
    } else {
      setProfileMsg({ ok: true, text: t('profile.saved') })
      router.refresh()
    }
  }

  async function handlePassword(e: React.FormEvent) {
    e.preventDefault()
    setPwdSaving(true)
    setPwdMsg(null)
    const result = await changePassword({ currentPassword: currentPwd, newPassword: newPwd })
    setPwdSaving(false)
    if (result.error) {
      setPwdMsg({ ok: false, text: result.error })
    } else {
      setPwdMsg({ ok: true, text: t('password.changed') })
      setCurrentPwd('')
      setNewPwd('')
    }
  }

  if (!user) return <div className="text-sm text-muted-foreground p-4">{tc('loading')}</div>

  return (
    <div className="space-y-6 max-w-lg">
      <h1 className="text-xl font-semibold">{t('title')}</h1>

      <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-5 space-y-4">
        <h3 className="text-sm font-medium">{t('profile.title')}</h3>
        <form onSubmit={handleProfile} className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">{t('profile.name')}</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('profile.email')}</Label>
            <Input value={user.email} disabled className="h-9" />
          </div>
          <div className="flex items-center gap-3">
            <Button type="submit" size="sm" className="h-8" disabled={profileSaving}>
              {profileSaving ? t('profile.saving') : t('profile.save')}
            </Button>
            <StatusMsg msg={profileMsg} />
          </div>
        </form>
      </div>

      <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-5 space-y-4">
        <h3 className="text-sm font-medium">{t('password.title')}</h3>
        <form onSubmit={handlePassword} className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">{t('password.current')}</Label>
            <Input
              type="password"
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              placeholder="••••••••"
              className="h-9"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">{t('password.new')}</Label>
            <Input
              type="password"
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              placeholder={t('password.newPlaceholder')}
              className="h-9"
              required
            />
          </div>
          <div className="flex items-center gap-3">
            <Button type="submit" size="sm" className="h-8" disabled={pwdSaving}>
              {pwdSaving ? t('password.submitting') : t('password.submit')}
            </Button>
            <StatusMsg msg={pwdMsg} />
          </div>
        </form>
      </div>

      <div className="rounded-xl bg-card ring-1 ring-primary/10 shadow-card p-5">
        <h3 className="text-sm font-medium mb-2">{t('timezone.title')}</h3>
        <p className="text-xs text-muted-foreground">
          {t('timezone.current')} <strong>Europe/Kyiv</strong> (UTC+3)
        </p>
      </div>
    </div>
  )
}

'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { connectBot, disconnectBot } from '@/lib/actions/bot'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Bot, CheckCircle2, AlertCircle, Copy, Check } from 'lucide-react'

interface Props {
  projectId: string
  botToken: string | null
  webhookSlug: string | null
  canEdit: boolean
}

export function BotConnect({ projectId, botToken, webhookSlug, canEdit }: Props) {
  const t = useTranslations('Bot')
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isConnected, setIsConnected] = useState(!!botToken)
  const [copied, setCopied] = useState(false)

  const webhookUrl = webhookSlug
    ? `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/api/webhook/${projectId}?token=${webhookSlug}`
    : null

  function copyUrl() {
    if (!webhookUrl) return
    navigator.clipboard.writeText(webhookUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  async function handleConnect() {
    if (!token) return
    setError(null)
    setLoading(true)
    const result = await connectBot(projectId, token)
    setLoading(false)
    if (result.error) {
      setError(result.error)
    } else {
      setIsConnected(true)
      setToken('')
    }
  }

  async function handleDisconnect() {
    setLoading(true)
    await disconnectBot(projectId)
    setIsConnected(false)
    setLoading(false)
  }

  return (
    <div className="rounded-xl ring-1 ring-primary/10 bg-card p-5 shadow-card">
      <div className="flex items-center gap-2 mb-1">
        <Bot size={14} className="text-muted-foreground" />
        <h3 className="text-sm font-medium">{t('title')}</h3>
      </div>
      <p className="text-xs text-muted-foreground mb-4">{t('hint')}</p>

      {isConnected ? (
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-xs text-emerald-500">
            <CheckCircle2 size={13} />
            <span>{t('connected')}</span>
          </div>
          {webhookUrl && (
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">{t('webhookUrl')}</Label>
              <div className="flex gap-1.5">
                <Input value={webhookUrl} readOnly className="h-8 font-mono text-xs flex-1" />
                <Button variant="outline" size="sm" className="h-8 px-2 shrink-0" onClick={copyUrl}>
                  {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                </Button>
              </div>
            </div>
          )}
          {canEdit && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={handleDisconnect}
              disabled={loading}
            >
              {t('disconnect')}
            </Button>
          )}
        </div>
      ) : (
        canEdit && (
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="botToken" className="text-xs">{t('tokenLabel')}</Label>
              <Input
                id="botToken"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder={t('tokenPlaceholder')}
                className="h-9 font-mono text-xs"
                onKeyDown={(e) => e.key === 'Enter' && handleConnect()}
              />
            </div>
            {error && (
              <div className="flex items-center gap-1.5 text-xs text-destructive">
                <AlertCircle size={12} />
                {error}
              </div>
            )}
            <Button
              size="sm"
              className="h-8"
              onClick={handleConnect}
              disabled={loading || !token.trim()}
            >
              {loading ? t('checking') : t('connect')}
            </Button>
          </div>
        )
      )}
    </div>
  )
}

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { updateUserRole, deleteUser } from '@/lib/actions/team'
import { Button } from '@/components/ui/button'
import type { Role } from '@prisma/client'
import { useTranslations } from 'next-intl'

const ROLES: Role[] = ['admin', 'buyer', 'viewer']

interface Props {
  userId: string
  currentRole: Role
  isSelf: boolean
}

export function TeamRowActions({ userId, currentRole, isSelf }: Props) {
  const router = useRouter()
  const t = useTranslations('Team')
  const tCommon = useTranslations('Common')
  const [editing, setEditing] = useState(false)
  const [role, setRole] = useState<Role>(currentRole)
  const [saving, setSaving] = useState(false)

  async function handleRoleChange(newRole: Role) {
    setRole(newRole)
    setSaving(true)
    await updateUserRole(userId, newRole)
    setSaving(false)
    setEditing(false)
    router.refresh()
  }

  async function handleDelete() {
    if (!confirm(t('deleteConfirm'))) return
    await deleteUser(userId)
    router.refresh()
  }

  if (isSelf) return <td className="px-4 py-3" />

  return (
    <td className="px-4 py-3 text-right">
      {editing ? (
        <div className="flex items-center gap-2 justify-end">
          <select
            value={role}
            onChange={(e) => handleRoleChange(e.target.value as Role)}
            disabled={saving}
            className="h-7 rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
          >
            {ROLES.map((r) => (
              <option key={r} value={r}>{t(`roles.${r}` as Parameters<typeof t>[0])}</option>
            ))}
          </select>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs"
            onClick={() => setEditing(false)}
          >
            {tCommon('cancel')}
          </Button>
        </div>
      ) : (
        <div className="flex items-center gap-1 justify-end">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs"
            onClick={() => setEditing(true)}
          >
            {t('changeRole')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs text-destructive hover:text-destructive"
            onClick={handleDelete}
          >
            {t('delete')}
          </Button>
        </div>
      )}
    </td>
  )
}

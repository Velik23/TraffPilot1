'use server'

import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { canEdit } from '@/lib/permissions'

async function requireSession() {
  const session = await auth()
  if (!session) redirect('/login')
  return session
}

export async function connectBot(
  projectId: string,
  token: string,
): Promise<{ error?: string; username?: string }> {
  const session = await requireSession()
  if (!canEdit(session.user.role)) return { error: 'Нет доступа' }

  if (!/^\d+:[A-Za-z0-9_-]{35,}$/.test(token)) {
    return { error: 'Неверный формат токена' }
  }

  let username: string
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/getMe`, {
      cache: 'no-store',
    })
    const data = await res.json()
    if (!data.ok) return { error: 'Токен не действителен' }
    username = data.result.username
  } catch {
    return { error: 'Не удалось проверить токен' }
  }

  await db.project.update({
    where: { id: projectId },
    data: { botToken: token },
  })
  revalidatePath(`/projects/${projectId}`)
  return { username }
}

export async function disconnectBot(projectId: string): Promise<void> {
  const session = await requireSession()
  if (!canEdit(session.user.role)) return

  await db.project.update({
    where: { id: projectId },
    data: { botToken: null },
  })
  revalidatePath(`/projects/${projectId}`)
}

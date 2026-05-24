'use server'

import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import bcrypt from 'bcryptjs'

async function requireSession() {
  const session = await auth()
  if (!session) redirect('/login')
  return session
}

export async function updateProfile(data: { name: string }): Promise<{ error?: string }> {
  const session = await requireSession()

  const name = data.name?.trim()
  if (!name || name.length < 1) return { error: 'Имя не может быть пустым' }
  if (name.length > 100) return { error: 'Имя слишком длинное' }

  await db.user.update({ where: { id: session.user.id }, data: { name } })
  revalidatePath('/settings')
  return {}
}

export async function changePassword(data: {
  currentPassword: string
  newPassword: string
}): Promise<{ error?: string }> {
  const session = await requireSession()

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { passwordHash: true },
  })
  if (!user) return { error: 'Пользователь не найден' }

  const valid = await bcrypt.compare(data.currentPassword, user.passwordHash)
  if (!valid) return { error: 'Неверный текущий пароль' }

  if (data.newPassword.length < 6) return { error: 'Пароль должен быть минимум 6 символов' }

  const passwordHash = await bcrypt.hash(data.newPassword, 12)
  await db.user.update({ where: { id: session.user.id }, data: { passwordHash } })
  return {}
}

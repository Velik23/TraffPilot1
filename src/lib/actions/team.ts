'use server'

import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { isAdmin } from '@/lib/permissions'
import { z } from 'zod'
import bcrypt from 'bcryptjs'
import type { Role } from '@prisma/client'

async function requireAdmin() {
  const session = await auth()
  if (!session) redirect('/login')
  if (!isAdmin(session.user.role)) redirect('/')
  return session
}

const CreateUserSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  role: z.enum(['admin', 'buyer', 'viewer']),
})

export async function createUser(data: unknown): Promise<{ error?: string }> {
  await requireAdmin()

  const parsed = CreateUserSchema.safeParse(data)
  if (!parsed.success) return { error: 'Заполните все поля корректно (пароль мин. 6 символов)' }

  const existing = await db.user.findUnique({ where: { email: parsed.data.email } })
  if (existing) return { error: 'Пользователь с таким email уже существует' }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12)
  await db.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      role: parsed.data.role as Role,
    },
  })

  revalidatePath('/team')
  return {}
}

export async function updateUserRole(userId: string, role: Role): Promise<void> {
  const session = await requireAdmin()
  if (userId === session.user.id) return

  await db.user.update({ where: { id: userId }, data: { role } })
  revalidatePath('/team')
}

export async function deleteUser(userId: string): Promise<void> {
  const session = await requireAdmin()
  if (userId === session.user.id) return

  await db.user.delete({ where: { id: userId } })
  revalidatePath('/team')
}

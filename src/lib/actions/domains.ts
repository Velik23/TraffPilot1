'use server'

import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { canEdit } from '@/lib/permissions'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const CreateDomainSchema = z.object({
  name: z.string().min(1).max(253),
  ipAddress: z.string().optional(),
  expiresAt: z.string().optional(),
})

export async function createDomain(data: z.infer<typeof CreateDomainSchema>) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  const parsed = CreateDomainSchema.safeParse(data)
  if (!parsed.success) return { error: 'Неверные данные' }

  const existing = await db.domain.findUnique({ where: { name: parsed.data.name } })
  if (existing) return { error: 'Домен уже добавлен' }

  const domain = await db.domain.create({
    data: {
      name: parsed.data.name,
      ipAddress: parsed.data.ipAddress || null,
      expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
    },
  })

  revalidatePath('/domains')
  return { id: domain.id }
}

export async function deleteDomain(id: string) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  await db.domain.delete({ where: { id } })
  revalidatePath('/domains')
  return {}
}

export async function toggleDomainVerified(id: string, verified: boolean) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  await db.domain.update({ where: { id }, data: { verified } })
  revalidatePath('/domains')
  return {}
}

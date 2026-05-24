'use server'

import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { canEdit } from '@/lib/permissions'
import { z } from 'zod'

const AutoResponseSchema = z.object({
  trigger: z.string().min(1).max(100),
  text: z.string().min(1).max(4096),
  enabled: z.boolean().default(true),
})

async function requireSession() {
  const session = await auth()
  if (!session) redirect('/login')
  return session
}

export async function createAutoResponse(
  projectId: string,
  data: unknown,
): Promise<{ error?: string }> {
  const session = await requireSession()
  if (!canEdit(session.user.role)) return { error: 'Нет доступа' }

  const parsed = AutoResponseSchema.safeParse(data)
  if (!parsed.success) return { error: 'Ошибка валидации' }

  await db.autoResponse.create({ data: { projectId, ...parsed.data } })
  revalidatePath(`/projects/${projectId}`)
  return {}
}

export async function updateAutoResponse(
  id: string,
  projectId: string,
  data: unknown,
): Promise<{ error?: string }> {
  const session = await requireSession()
  if (!canEdit(session.user.role)) return { error: 'Нет доступа' }

  const parsed = AutoResponseSchema.safeParse(data)
  if (!parsed.success) return { error: 'Ошибка валидации' }

  await db.autoResponse.update({ where: { id }, data: parsed.data })
  revalidatePath(`/projects/${projectId}`)
  return {}
}

export async function deleteAutoResponse(id: string, projectId: string): Promise<void> {
  const session = await requireSession()
  if (!canEdit(session.user.role)) return

  await db.autoResponse.delete({ where: { id } })
  revalidatePath(`/projects/${projectId}`)
}

export async function toggleAutoResponse(id: string, projectId: string): Promise<void> {
  const session = await requireSession()
  if (!canEdit(session.user.role)) return

  const ar = await db.autoResponse.findUnique({ where: { id }, select: { enabled: true } })
  if (!ar) return

  await db.autoResponse.update({ where: { id }, data: { enabled: !ar.enabled } })
  revalidatePath(`/projects/${projectId}`)
}

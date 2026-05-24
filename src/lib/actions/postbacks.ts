'use server'

import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { canEdit } from '@/lib/permissions'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const PostbackSchema = z.object({
  eventType: z.enum(['subscribe', 'unsubscribe', 'contact', 'registration', 'first_deposit', 'repeat_deposit', 'bot_activation', 'custom']),
  method: z.enum(['GET', 'POST']).default('GET'),
  urlTemplate: z.string().min(1).regex(/^https?:\/\//, 'URL must start with http:// or https://'),
})

export async function createPostback(projectId: string, data: z.infer<typeof PostbackSchema>) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  const parsed = PostbackSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Неверные данные' }

  const postback = await db.postback.create({
    data: {
      projectId,
      eventType: parsed.data.eventType,
      method: parsed.data.method,
      urlTemplate: parsed.data.urlTemplate,
    },
  })

  revalidatePath(`/projects/${projectId}`)
  return { id: postback.id }
}

export async function togglePostback(id: string, projectId: string, enabled: boolean) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  await db.postback.update({ where: { id }, data: { enabled } })
  revalidatePath(`/projects/${projectId}`)
  return {}
}

export async function deletePostback(id: string, projectId: string) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  await db.postback.delete({ where: { id } })
  revalidatePath(`/projects/${projectId}`)
  return {}
}

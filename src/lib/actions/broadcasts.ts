'use server'

import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { canEdit } from '@/lib/permissions'
import { z } from 'zod'
import { broadcastQueue } from '@/lib/queue'

const BroadcastSchema = z.object({
  name: z.string().min(1).max(200),
  text: z.string().min(1).max(4096),
  mediaUrl: z.string().optional(),
  mediaType: z.string().optional(),
  buttons: z.array(z.object({ text: z.string().min(1), url: z.string().url() })).max(5).default([]),
  filterBotActivated: z.boolean().default(false),
})

async function requireSession() {
  const session = await auth()
  if (!session) redirect('/login')
  return session
}

export async function createBroadcast(
  projectId: string,
  data: unknown,
): Promise<{ id?: string; error?: string }> {
  const session = await requireSession()
  if (!canEdit(session.user.role)) return { error: 'Нет доступа' }

  const parsed = BroadcastSchema.safeParse(data)
  if (!parsed.success) return { error: 'Ошибка валидации' }

  const broadcast = await db.broadcast.create({
    data: {
      projectId,
      name: parsed.data.name,
      text: parsed.data.text,
      mediaUrl: parsed.data.mediaUrl,
      mediaType: parsed.data.mediaType,
      buttons: parsed.data.buttons,
      filters: { botActivated: parsed.data.filterBotActivated },
      status: 'draft',
    },
  })

  revalidatePath('/broadcasts')
  revalidatePath(`/projects/${projectId}`)
  return { id: broadcast.id }
}

export async function sendBroadcast(id: string): Promise<{ error?: string }> {
  const session = await requireSession()
  if (!canEdit(session.user.role)) return { error: 'Нет доступа' }

  const broadcast = await db.broadcast.findUnique({
    where: { id },
    select: { projectId: true, status: true, filters: true },
  })
  if (!broadcast) return { error: 'Рассылка не найдена' }
  if (broadcast.status !== 'draft') return { error: 'Рассылка уже запущена или завершена' }

  const filters = broadcast.filters as { botActivated?: boolean }
  const subscriberWhere = {
    projectId: broadcast.projectId,
    leftAt: null,
    ...(filters.botActivated ? { botActivated: true } : {}),
  }
  const total = await db.subscriber.count({ where: subscriberWhere })

  await db.broadcast.update({
    where: { id },
    data: { status: 'queued', total, startedAt: new Date() },
  })

  await broadcastQueue.add('send', { broadcastId: id })

  revalidatePath(`/broadcasts/${id}`)
  revalidatePath('/broadcasts')
  return {}
}

export async function cancelBroadcast(id: string): Promise<void> {
  const session = await requireSession()
  if (!canEdit(session.user.role)) return

  await db.broadcast.update({
    where: { id },
    data: { status: 'cancelled', finishedAt: new Date() },
  })
  revalidatePath(`/broadcasts/${id}`)
  revalidatePath('/broadcasts')
}

export async function deleteBroadcast(id: string): Promise<void> {
  const session = await requireSession()
  if (!canEdit(session.user.role)) return

  const broadcast = await db.broadcast.findUnique({
    where: { id },
    select: { projectId: true, status: true },
  })
  if (!broadcast || broadcast.status === 'running') return

  await db.broadcast.delete({ where: { id } })
  revalidatePath('/broadcasts')
  revalidatePath(`/projects/${broadcast.projectId}`)
}

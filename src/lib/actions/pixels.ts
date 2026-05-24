'use server'

import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { canEdit } from '@/lib/permissions'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const PixelSchema = z.object({
  provider: z.enum(['facebook', 'tiktok']),
  pixelId: z.string().min(1),
  accessToken: z.string().min(1),
  testEventCode: z.string().optional(),
  events: z.array(z.string()).default([]),
})

export async function createPixel(projectId: string, data: z.infer<typeof PixelSchema>) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  const parsed = PixelSchema.safeParse(data)
  if (!parsed.success) return { error: 'Неверные данные' }

  const pixel = await db.pixel.create({
    data: {
      projectId,
      provider: parsed.data.provider,
      pixelId: parsed.data.pixelId,
      accessToken: parsed.data.accessToken,
      testEventCode: parsed.data.testEventCode || null,
      events: parsed.data.events,
    },
  })

  revalidatePath(`/projects/${projectId}`)
  return { id: pixel.id }
}

export async function togglePixel(id: string, projectId: string, enabled: boolean) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  await db.pixel.update({ where: { id }, data: { enabled } })
  revalidatePath(`/projects/${projectId}`)
  return {}
}

export async function deletePixel(id: string, projectId: string) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  await db.pixel.delete({ where: { id } })
  revalidatePath(`/projects/${projectId}`)
  return {}
}

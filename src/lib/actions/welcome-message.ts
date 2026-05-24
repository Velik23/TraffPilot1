'use server'

import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { canEdit } from '@/lib/permissions'
import { z } from 'zod'

const ButtonSchema = z.object({
  text: z.string().min(1),
  url: z.string().url(),
})

const WelcomeSchema = z.object({
  text: z.string().min(1).max(4096),
  mediaUrl: z.string().optional(),
  mediaType: z.string().optional(),
  buttons: z.array(ButtonSchema).max(5).default([]),
  enabled: z.boolean().default(true),
})

async function requireSession() {
  const session = await auth()
  if (!session) redirect('/login')
  return session
}

export async function upsertWelcomeMessage(
  projectId: string,
  data: z.infer<typeof WelcomeSchema>,
): Promise<{ error?: string }> {
  const session = await requireSession()
  if (!canEdit(session.user.role)) return { error: 'Нет доступа' }

  const parsed = WelcomeSchema.safeParse(data)
  if (!parsed.success) return { error: 'Ошибка валидации' }

  await db.welcomeMessage.upsert({
    where: { projectId },
    create: { projectId, ...parsed.data },
    update: parsed.data,
  })
  revalidatePath(`/projects/${projectId}`)
  return {}
}

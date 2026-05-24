'use server'

import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { canEdit } from '@/lib/permissions'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const LandingSchema = z.object({
  projectId: z.string().min(1),
  name: z.string().min(1).max(200),
  slug: z.string().min(1).max(100).regex(/^[a-z0-9-]+$/, 'Только буквы a-z, цифры, дефисы'),
  domainId: z.string().optional(),
  html: z.string().optional(),
  theme: z.enum(['auto', 'dark', 'light']).default('auto'),
  pixelIds: z.array(z.string()).default([]),
})

export async function createLanding(data: z.infer<typeof LandingSchema>) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  const parsed = LandingSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Неверные данные' }

  const existing = await db.landing.findUnique({ where: { slug: parsed.data.slug } })
  if (existing) return { error: 'Slug уже занят' }

  const landing = await db.landing.create({
    data: {
      projectId: parsed.data.projectId,
      domainId: parsed.data.domainId || null,
      name: parsed.data.name,
      slug: parsed.data.slug,
      html: parsed.data.html || null,
      theme: parsed.data.theme,
      pixelIds: parsed.data.pixelIds,
    },
  })

  revalidatePath('/landings')
  return { id: landing.id }
}

export async function updateLanding(id: string, data: z.infer<typeof LandingSchema>) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  const parsed = LandingSchema.safeParse(data)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? 'Неверные данные' }

  const existing = await db.landing.findFirst({
    where: { slug: parsed.data.slug, NOT: { id } },
  })
  if (existing) return { error: 'Slug уже занят' }

  await db.landing.update({
    where: { id },
    data: {
      projectId: parsed.data.projectId,
      domainId: parsed.data.domainId || null,
      name: parsed.data.name,
      slug: parsed.data.slug,
      html: parsed.data.html || null,
      theme: parsed.data.theme,
      pixelIds: parsed.data.pixelIds,
    },
  })

  revalidatePath('/landings')
  revalidatePath(`/landings/${id}`)
  return {}
}

export async function deleteLanding(id: string) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  await db.landing.delete({ where: { id } })
  revalidatePath('/landings')
  return {}
}

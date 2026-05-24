'use server'

import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { nanoid } from 'nanoid'
import { z } from 'zod'
import { canEdit, isAdmin } from '@/lib/permissions'

const ProjectSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  joinDelay: z.coerce.number().min(0).max(60).default(0),
  autoApprove: z.coerce.boolean().default(true),
})

async function requireSession() {
  const session = await auth()
  if (!session) redirect('/login')
  return session
}

export async function createProject(formData: FormData): Promise<void> {
  const session = await requireSession()
  if (!canEdit(session.user.role)) return

  const parsed = ProjectSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return

  await db.project.create({
    data: { ...parsed.data, webhookSlug: nanoid(12) },
  })

  revalidatePath('/projects')
  redirect('/projects')
}

export async function updateProject(id: string, formData: FormData): Promise<void> {
  const session = await requireSession()
  if (!canEdit(session.user.role)) return

  const parsed = ProjectSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return

  await db.project.update({ where: { id }, data: parsed.data })
  revalidatePath('/projects')
  revalidatePath(`/projects/${id}`)
}

export async function deleteProject(id: string): Promise<void> {
  const session = await requireSession()
  if (!isAdmin(session.user.role)) return

  await db.project.delete({ where: { id } })
  revalidatePath('/projects')
  redirect('/projects')
}

export async function toggleProjectStatus(id: string): Promise<void> {
  const session = await requireSession()
  if (!canEdit(session.user.role)) return

  const project = await db.project.findUnique({ where: { id }, select: { status: true } })
  if (!project) return

  await db.project.update({
    where: { id },
    data: { status: project.status === 'active' ? 'inactive' : 'active' },
  })
  revalidatePath('/projects')
  revalidatePath(`/projects/${id}`)
}

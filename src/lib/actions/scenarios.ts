'use server'

import { db } from '@/lib/db'
import { auth } from '@/lib/auth'
import { canEdit } from '@/lib/permissions'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'

const TRIGGERS = ['subscribe', 'bot_activation', 'first_deposit', 'repeat_deposit', 'registration', 'unsubscribe', 'custom_event'] as const

const ScenarioSchema = z.object({
  name: z.string().min(1).max(200),
  triggerType: z.enum(TRIGGERS),
})

const StepSchema = z.object({
  order: z.number().int().min(0),
  delayMinutes: z.number().int().min(0),
  text: z.string().min(1),
  mediaUrl: z.string().optional(),
  mediaType: z.string().optional(),
  buttons: z.array(z.object({ text: z.string(), url: z.string() })).default([]),
})

export async function createScenario(projectId: string, data: z.infer<typeof ScenarioSchema>) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  const parsed = ScenarioSchema.safeParse(data)
  if (!parsed.success) return { error: 'Неверные данные' }

  const scenario = await db.scenario.create({
    data: { projectId, name: parsed.data.name, triggerType: parsed.data.triggerType },
  })

  revalidatePath(`/projects/${projectId}`)
  return { id: scenario.id }
}

export async function updateScenario(id: string, data: z.infer<typeof ScenarioSchema> & { enabled?: boolean }) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  const scenario = await db.scenario.findUnique({ where: { id }, select: { projectId: true } })
  if (!scenario) return { error: 'Не найден' }

  await db.scenario.update({
    where: { id },
    data: {
      name: data.name,
      triggerType: data.triggerType as z.infer<typeof ScenarioSchema>['triggerType'],
      ...(data.enabled !== undefined ? { enabled: data.enabled } : {}),
    },
  })

  revalidatePath(`/projects/${scenario.projectId}`)
  revalidatePath(`/scenarios/${id}`)
  return {}
}

export async function toggleScenario(id: string, enabled: boolean) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  const scenario = await db.scenario.findUnique({ where: { id }, select: { projectId: true } })
  if (!scenario) return { error: 'Не найден' }

  await db.scenario.update({ where: { id }, data: { enabled } })
  revalidatePath(`/projects/${scenario.projectId}`)
  return {}
}

export async function deleteScenario(id: string) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  const scenario = await db.scenario.findUnique({ where: { id }, select: { projectId: true } })
  if (!scenario) return { error: 'Не найден' }

  await db.scenario.delete({ where: { id } })
  revalidatePath(`/projects/${scenario.projectId}`)
  return {}
}

export async function saveScenarioSteps(scenarioId: string, steps: z.infer<typeof StepSchema>[]) {
  const session = await auth()
  if (!canEdit(session!.user.role)) return { error: 'Нет прав' }

  const parsed = z.array(StepSchema).safeParse(steps)
  if (!parsed.success) return { error: 'Неверные данные шагов' }

  const scenario = await db.scenario.findUnique({ where: { id: scenarioId }, select: { projectId: true } })
  if (!scenario) return { error: 'Не найден' }

  await db.$transaction([
    db.scenarioStep.deleteMany({ where: { scenarioId } }),
    ...parsed.data.map((step) =>
      db.scenarioStep.create({
        data: {
          scenarioId,
          order: step.order,
          delayMinutes: step.delayMinutes,
          text: step.text,
          mediaUrl: step.mediaUrl || null,
          mediaType: step.mediaType || null,
          buttons: step.buttons,
        },
      })
    ),
  ])

  revalidatePath(`/scenarios/${scenarioId}`)
  return {}
}

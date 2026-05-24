import type { Bot } from 'grammy'
import { db } from '@/lib/db'
import { welcomeQueue, scenarioQueue } from '@/lib/queue'

export function registerJoinRequestHandler(bot: Bot, projectId: string) {
  bot.on('chat_join_request', async (ctx) => {
    const { chat, from } = ctx.chatJoinRequest

    const subscriber = await db.subscriber.upsert({
      where: { projectId_chatId: { projectId, chatId: String(from.id) } },
      create: {
        projectId,
        chatId: String(from.id),
        username: from.username ?? null,
        firstName: from.first_name ?? null,
        lastName: from.last_name ?? null,
      },
      update: { leftAt: null, username: from.username ?? null, firstName: from.first_name ?? null },
    })

    const project = await db.project.findUnique({
      where: { id: projectId },
      select: { joinDelay: true, autoApprove: true },
    })
    if (!project?.autoApprove) return

    const delayMs = project.joinDelay * 60 * 1000
    await welcomeQueue.add(
      'welcome',
      { projectId, subscriberId: subscriber.id, channelChatId: chat.id, userId: from.id },
      { delay: delayMs },
    )

    const scenarios = await db.scenario.findMany({
      where: { projectId, triggerType: 'subscribe', enabled: true },
      select: { id: true, steps: { select: { id: true, order: true, delayMinutes: true }, orderBy: { order: 'asc' } } },
    })
    for (const scenario of scenarios) {
      const first = scenario.steps[0]
      if (!first) continue
      await scenarioQueue.add(
        'step',
        { scenarioId: scenario.id, stepId: first.id, stepOrder: first.order, subscriberId: subscriber.id, projectId },
        { delay: delayMs + first.delayMinutes * 60 * 1000 },
      )
    }
  })
}

import 'dotenv/config'
import { Bot } from 'grammy'
import { Worker, type Job } from 'bullmq'
import { type ScenarioTrigger } from '@prisma/client'
import { db } from '@/lib/db'
import { redis, type WelcomeJobData, type BroadcastJobData, type ScenarioStepJobData, scenarioQueue } from '@/lib/queue'
import { registerJoinRequestHandler } from './handlers/join-request'
import { registerMessageHandler } from './handlers/message'
import { registerStartHandler } from './handlers/start'

const activeBots = new Map<string, Bot>()

async function syncBots() {
  const projects = await db.project.findMany({
    where: { botToken: { not: null }, status: 'active' },
    select: { id: true, botToken: true },
  })

  for (const [id, bot] of Array.from(activeBots)) {
    if (!projects.find((p) => p.id === id)) {
      await bot.stop()
      activeBots.delete(id)
      console.log(`[bot] Stopped bot for project ${id}`)
    }
  }

  for (const project of projects) {
    if (activeBots.has(project.id) || !project.botToken) continue

    const bot = new Bot(project.botToken)
    registerJoinRequestHandler(bot, project.id)
    registerMessageHandler(bot, project.id)
    registerStartHandler(bot, project.id)
    bot.catch((err) => console.error(`[bot] Error [${project.id}]:`, err))
    bot.start({
      onStart: (info) =>
        console.log(`[bot] @${info.username} started for project ${project.id}`),
    })
    activeBots.set(project.id, bot)
  }
}

type ButtonData = { text: string; url: string }

const worker = new Worker<WelcomeJobData>(
  'welcome-messages',
  async (job: Job<WelcomeJobData>) => {
    const { projectId, subscriberId, channelChatId, userId } = job.data

    const project = await db.project.findUnique({
      where: { id: projectId },
      select: {
        botToken: true,
        welcomeMessage: {
          select: { enabled: true, text: true, buttons: true, mediaUrl: true, mediaType: true },
        },
      },
    })
    if (!project?.botToken) return

    const bot = activeBots.get(projectId) ?? new Bot(project.botToken)

    await bot.api.approveChatJoinRequest(channelChatId, userId)

    const wm = project.welcomeMessage
    if (wm?.enabled && wm.text) {
      const buttons = (wm.buttons as ButtonData[]) ?? []
      const replyMarkup = buttons.length
        ? { inline_keyboard: [buttons.map((b) => ({ text: b.text, url: b.url }))] }
        : undefined

      if (wm.mediaUrl && wm.mediaType) {
        if (wm.mediaType === 'photo') {
          await bot.api.sendPhoto(userId, wm.mediaUrl, { caption: wm.text, reply_markup: replyMarkup })
        } else if (wm.mediaType === 'video') {
          await bot.api.sendVideo(userId, wm.mediaUrl, { caption: wm.text, reply_markup: replyMarkup })
        } else {
          await bot.api.sendMessage(userId, wm.text, { reply_markup: replyMarkup })
        }
      } else {
        await bot.api.sendMessage(userId, wm.text, { reply_markup: replyMarkup })
      }
    }

    await db.subscriber.update({
      where: { id: subscriberId },
      data: { botActivated: true },
    })

    await triggerScenarios('bot_activation' as ScenarioTrigger, projectId, subscriberId)
  },
  { connection: redis },
)

worker.on('failed', (job, err) =>
  console.error(`[queue] Job ${job?.id} failed:`, err.message),
)

const broadcastWorker = new Worker<BroadcastJobData>(
  'broadcasts',
  async (job: Job<BroadcastJobData>) => {
    const { broadcastId } = job.data

    const broadcast = await db.broadcast.findUnique({
      where: { id: broadcastId },
      select: {
        id: true,
        text: true,
        mediaUrl: true,
        mediaType: true,
        buttons: true,
        filters: true,
        project: { select: { id: true, botToken: true } },
      },
    })
    if (!broadcast?.project.botToken) return

    await db.broadcast.update({
      where: { id: broadcastId },
      data: { status: 'running', startedAt: new Date() },
    })

    const bot = activeBots.get(broadcast.project.id) ?? new Bot(broadcast.project.botToken)
    const filters = broadcast.filters as { botActivated?: boolean }
    const buttons = (broadcast.buttons as ButtonData[]) ?? []
    const replyMarkup = buttons.length
      ? { inline_keyboard: [buttons.map((b) => ({ text: b.text, url: b.url }))] }
      : undefined

    let cursor: string | undefined
    let sent = 0
    let failed = 0

    while (true) {
      const batch = await db.subscriber.findMany({
        where: {
          projectId: broadcast.project.id,
          ...(filters.botActivated ? { botActivated: true } : {}),
        },
        select: { id: true, chatId: true },
        take: 50,
        ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
        orderBy: { id: 'asc' },
      })

      if (batch.length === 0) break

      for (const sub of batch) {
        try {
          if (broadcast.mediaUrl && broadcast.mediaType) {
            if (broadcast.mediaType === 'photo') {
              await bot.api.sendPhoto(Number(sub.chatId), broadcast.mediaUrl, { caption: broadcast.text, reply_markup: replyMarkup })
            } else if (broadcast.mediaType === 'video') {
              await bot.api.sendVideo(Number(sub.chatId), broadcast.mediaUrl, { caption: broadcast.text, reply_markup: replyMarkup })
            } else {
              await bot.api.sendMessage(Number(sub.chatId), broadcast.text, { reply_markup: replyMarkup })
            }
          } else {
            await bot.api.sendMessage(Number(sub.chatId), broadcast.text, { reply_markup: replyMarkup })
          }
          sent++
        } catch {
          failed++
        }
        await new Promise((r) => setTimeout(r, 40))
      }

      await db.broadcast.update({
        where: { id: broadcastId },
        data: { sent, failed },
      })

      if (batch.length < 50) break
      cursor = batch[batch.length - 1].id
    }

    const fresh = await db.broadcast.findUnique({ where: { id: broadcastId }, select: { status: true } })
    if (fresh?.status === 'running') {
      await db.broadcast.update({
        where: { id: broadcastId },
        data: { status: 'completed', finishedAt: new Date(), sent, failed },
      })
    }
    console.log(`[broadcast] ${broadcastId} done: ${sent} sent, ${failed} failed`)
  },
  { connection: redis },
)

broadcastWorker.on('failed', (job, err) =>
  console.error(`[broadcast] Job ${job?.id} failed:`, err.message),
)

async function triggerScenarios(triggerType: ScenarioTrigger, projectId: string, subscriberId: string) {
  const scenarios = await db.scenario.findMany({
    where: { projectId, triggerType, enabled: true },
    include: { steps: { select: { id: true, order: true, delayMinutes: true }, orderBy: { order: 'asc' } } },
  })
  for (const scenario of scenarios) {
    const first = scenario.steps[0]
    if (!first) continue
    await scenarioQueue.add(
      'step',
      { scenarioId: scenario.id, stepId: first.id, stepOrder: first.order, subscriberId, projectId },
      { delay: first.delayMinutes * 60 * 1000 },
    )
    await db.$executeRaw`UPDATE scenarios SET stats = jsonb_set(stats, '{started}', to_jsonb((stats->>'started')::int + 1)) WHERE id = ${scenario.id}`.catch(() => {})
  }
}

const scenarioWorker = new Worker<ScenarioStepJobData>(
  'scenario-steps',
  async (job: Job<ScenarioStepJobData>) => {
    const { scenarioId, stepId, stepOrder, subscriberId, projectId } = job.data

    const [step, subscriber, project] = await Promise.all([
      db.scenarioStep.findUnique({
        where: { id: stepId },
        select: { text: true, mediaUrl: true, mediaType: true, buttons: true },
      }),
      db.subscriber.findUnique({ where: { id: subscriberId }, select: { chatId: true } }),
      db.scenario.findUnique({
        where: { id: scenarioId },
        select: { project: { select: { botToken: true } } },
      }),
    ])

    if (!step || !subscriber || !project?.project.botToken) return

    const bot = activeBots.get(projectId) ?? new Bot(project.project.botToken)
    const chatId = Number(subscriber.chatId)
    const buttons = (step.buttons as ButtonData[]) ?? []
    const replyMarkup = buttons.length
      ? { inline_keyboard: [buttons.map((b) => ({ text: b.text, url: b.url }))] }
      : undefined

    try {
      if (step.mediaUrl && step.mediaType) {
        if (step.mediaType === 'photo') {
          await bot.api.sendPhoto(chatId, step.mediaUrl, { caption: step.text, reply_markup: replyMarkup })
        } else if (step.mediaType === 'video') {
          await bot.api.sendVideo(chatId, step.mediaUrl, { caption: step.text, reply_markup: replyMarkup })
        } else {
          await bot.api.sendMessage(chatId, step.text, { reply_markup: replyMarkup })
        }
      } else {
        await bot.api.sendMessage(chatId, step.text, { reply_markup: replyMarkup })
      }
      await db.$executeRaw`UPDATE scenarios SET stats = jsonb_set(stats, '{sent}', to_jsonb((stats->>'sent')::int + 1)) WHERE id = ${scenarioId}`.catch(() => {})
    } catch {
      await db.$executeRaw`UPDATE scenarios SET stats = jsonb_set(stats, '{errors}', to_jsonb((stats->>'errors')::int + 1)) WHERE id = ${scenarioId}`.catch(() => {})
    }

    const nextStep = await db.scenarioStep.findFirst({
      where: { scenarioId, order: { gt: stepOrder } },
      select: { id: true, order: true, delayMinutes: true },
      orderBy: { order: 'asc' },
    })
    if (nextStep) {
      await scenarioQueue.add(
        'step',
        { scenarioId, stepId: nextStep.id, stepOrder: nextStep.order, subscriberId, projectId },
        { delay: nextStep.delayMinutes * 60 * 1000 },
      )
    }
  },
  { connection: redis },
)

scenarioWorker.on('failed', (job, err) =>
  console.error(`[scenario] Job ${job?.id} failed:`, err.message),
)

syncBots()
setInterval(syncBots, 30_000)

process.on('SIGTERM', async () => {
  await worker.close()
  await broadcastWorker.close()
  await scenarioWorker.close()
  for (const bot of Array.from(activeBots.values())) await bot.stop()
  process.exit(0)
})

process.on('SIGINT', async () => {
  await worker.close()
  await broadcastWorker.close()
  await scenarioWorker.close()
  for (const bot of Array.from(activeBots.values())) await bot.stop()
  process.exit(0)
})

console.log('[bot] Worker started')

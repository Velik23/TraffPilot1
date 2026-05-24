import type { Bot } from 'grammy'
import { db } from '@/lib/db'

interface ButtonData {
  text: string
  url: string
}

export function registerMessageHandler(bot: Bot, projectId: string) {
  bot.on('message:text', async (ctx) => {
    if (ctx.chat.type !== 'private') return

    const text = ctx.message.text.trim()

    const responses = await db.autoResponse.findMany({
      where: { projectId, enabled: true },
      select: { trigger: true, text: true, buttons: true },
    })

    const matched = responses.find(
      (r) => r.trigger.toLowerCase() === text.toLowerCase(),
    )
    if (!matched) return

    const buttons = (matched.buttons as unknown) as ButtonData[]
    await ctx.reply(matched.text, {
      reply_markup: buttons.length
        ? { inline_keyboard: [buttons.map((b) => ({ text: b.text, url: b.url }))] }
        : undefined,
    })
  })
}

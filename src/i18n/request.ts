import { getRequestConfig } from 'next-intl/server'
import { cookies } from 'next/headers'

const SUPPORTED = ['ru', 'uk', 'en'] as const
type Locale = (typeof SUPPORTED)[number]

export default getRequestConfig(async () => {
  const cookieStore = await cookies()
  const raw = cookieStore.get('locale')?.value ?? 'ru'
  const locale: Locale = (SUPPORTED as readonly string[]).includes(raw) ? (raw as Locale) : 'ru'

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  }
})

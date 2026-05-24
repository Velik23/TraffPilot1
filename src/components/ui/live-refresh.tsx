'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

interface LiveRefreshProps {
  /** Interval in ms between refreshes. Default 30s */
  interval?: number
}

export function LiveRefresh({ interval = 30_000 }: LiveRefreshProps) {
  const router = useRouter()
  const [active, setActive] = useState(false)

  useEffect(() => {
    function refresh() {
      setActive(true)
      router.refresh()
      setTimeout(() => setActive(false), 600)
    }

    const tick = setInterval(refresh, interval)

    function onFocus() { refresh() }
    window.addEventListener('focus', onFocus)

    return () => {
      clearInterval(tick)
      window.removeEventListener('focus', onFocus)
    }
  }, [router, interval])

  return (
    <span
      aria-hidden
      className="fixed bottom-3 right-3 z-50 flex items-center gap-1.5 text-[10px] text-muted-foreground/40 select-none pointer-events-none transition-opacity duration-500"
      style={{ opacity: active ? 1 : 0 }}
    >
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
      live
    </span>
  )
}

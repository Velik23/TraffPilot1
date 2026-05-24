'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

interface FadeInProps {
  children: React.ReactNode
  delay?: number
  direction?: 'up' | 'left' | 'none'
  className?: string
}

export function FadeIn({ children, delay = 0, direction = 'up', className }: FadeInProps) {
  const [visible, setVisible] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          timer.current = setTimeout(() => setVisible(true), delay)
          observer.disconnect()
        }
      },
      { threshold: 0.05, rootMargin: '0px 0px -16px 0px' },
    )
    observer.observe(el)
    return () => { observer.disconnect(); clearTimeout(timer.current) }
  }, [delay])

  return (
    <div
      ref={ref}
      className={cn(
        'transition-[opacity,transform] ease-out',
        delay <= 100 ? 'duration-500' : 'duration-600',
        visible ? 'opacity-100 translate-y-0 translate-x-0' : 'opacity-0',
        !visible && direction === 'up' && 'translate-y-4',
        !visible && direction === 'left' && '-translate-x-4',
        className,
      )}
    >
      {children}
    </div>
  )
}

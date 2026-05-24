'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { Sidebar } from './sidebar'
import { Topbar } from './topbar'
import { LiveRefresh } from '@/components/ui/live-refresh'
import { cn } from '@/lib/utils'
import type { Session } from 'next-auth'

const COLLAPSED_KEY = 'sidebar-collapsed'

interface DashboardLayoutProps {
  children: React.ReactNode
  session: Session | null
}

export function DashboardLayout({ children, session }: DashboardLayoutProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [ready, setReady] = useState(false)
  const pathname = usePathname()

  useEffect(() => {
    const stored = localStorage.getItem(COLLAPSED_KEY)
    if (stored !== null) setCollapsed(stored === 'true')
    setReady(true)
  }, [])

  function handleCollapse(v: boolean) {
    setCollapsed(v)
    localStorage.setItem(COLLAPSED_KEY, String(v))
  }

  return (
    <div className={cn('min-h-screen bg-background transition-opacity duration-100', ready ? 'opacity-100' : 'opacity-0')}>
      <Topbar session={session} />
      <Sidebar collapsed={collapsed} onCollapse={handleCollapse} />
      <LiveRefresh interval={30_000} />
      <main className={cn('transition-all duration-300 ease-out pt-12', collapsed ? 'pl-[60px]' : 'pl-[248px]')}>
        <div key={pathname} className="p-6 min-h-[calc(100vh-48px)] animate-page-enter">
          {children}
        </div>
      </main>
    </div>
  )
}

'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  FolderKanban,
  Globe,
  Link2,
  Megaphone,
  Users,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Zap,
} from 'lucide-react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, key: 'dashboard' },
  { href: '/projects',  icon: FolderKanban,   key: 'projects' },
  { href: '/landings',  icon: Globe,           key: 'landings' },
  { href: '/domains',   icon: Link2,           key: 'domains' },
  { href: '/broadcasts',icon: Megaphone,       key: 'broadcasts' },
  { href: '/team',      icon: Users,           key: 'team' },
] as const

interface SidebarProps {
  collapsed: boolean
  onCollapse: (v: boolean) => void
}

function NavLink({
  href,
  icon: Icon,
  label,
  active,
  collapsed,
}: {
  href: string
  icon: React.ElementType
  label: string
  active: boolean
  collapsed: boolean
}) {
  const cls = cn(
    'flex items-center gap-3 rounded-xl h-10 text-[13.5px] font-medium transition-all duration-200 w-full relative overflow-hidden',
    collapsed ? 'justify-center w-10 mx-auto px-0' : 'px-3',
    active
      ? 'bg-primary/12 text-primary'
      : 'text-sidebar-foreground/55 hover:bg-sidebar-accent hover:text-sidebar-foreground',
  )

  const content = (
    <>
      {active && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 rounded-r-full bg-primary" />
      )}
      <Icon size={18} className="shrink-0" />
      <span className={cn(
        'transition-all duration-300 overflow-hidden whitespace-nowrap',
        collapsed ? 'w-0 opacity-0' : 'opacity-100',
      )}>
        {label}
      </span>
    </>
  )

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger render={<Link href={href} className={cls} />}>
          {content}
        </TooltipTrigger>
        <TooltipContent side="right" className="text-xs">{label}</TooltipContent>
      </Tooltip>
    )
  }

  return (
    <Link href={href} className={cls}>
      {content}
    </Link>
  )
}

export function Sidebar({ collapsed, onCollapse }: SidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const t = useTranslations('Nav')

  return (
    <TooltipProvider delay={0}>
      <aside
        className={cn(
          'fixed left-0 top-0 bottom-0 z-40 flex flex-col',
          'bg-sidebar border-r border-sidebar-border transition-all duration-300 ease-out',
          'shadow-[var(--shadow-sidebar)]',
          collapsed ? 'w-[60px]' : 'w-[248px]',
        )}
      >
        {/* Logo — click to go to dashboard + refresh data */}
        <Link
          href="/dashboard"
          onClick={() => router.refresh()}
          className={cn(
            'flex items-center h-14 border-b border-sidebar-border shrink-0 transition-all duration-300 w-full',
            'hover:bg-sidebar-accent/50 active:scale-[0.98]',
            collapsed ? 'justify-center px-0' : 'px-4 gap-3',
          )}
        >
          <div className="relative w-8 h-8 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shrink-0 shadow-md">
            <Zap size={16} className="text-primary-foreground" />
          </div>
          <span className={cn(
            'font-bold text-[15px] tracking-tight gradient-text transition-all duration-300 overflow-hidden whitespace-nowrap',
            collapsed ? 'w-0 opacity-0' : 'opacity-100',
          )}>
            TraffPilot
          </span>
        </Link>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-3 scrollbar-thin">
          <div className={cn('space-y-0.5 transition-all duration-300', collapsed ? 'px-2' : 'px-3')}>
            {navItems.map((item) => {
              const active = item.href === '/dashboard'
                ? pathname === '/dashboard'
                : pathname.startsWith(item.href)
              return (
                <NavLink
                  key={item.href}
                  href={item.href}
                  icon={item.icon}
                  label={t(item.key)}
                  active={active}
                  collapsed={collapsed}
                />
              )
            })}
          </div>
        </nav>

        {/* Bottom */}
        <div className={cn('py-3 border-t border-sidebar-border space-y-0.5 transition-all duration-300', collapsed ? 'px-2' : 'px-3')}>
          <NavLink
            href="/settings"
            icon={Settings}
            label={t('settings')}
            active={pathname.startsWith('/settings')}
            collapsed={collapsed}
          />

          <button
            onClick={() => onCollapse(!collapsed)}
            className={cn(
              'flex items-center gap-3 rounded-xl h-10 w-full text-[13.5px] font-medium transition-all duration-200',
              'text-sidebar-foreground/40 hover:bg-sidebar-accent hover:text-sidebar-foreground',
              collapsed ? 'justify-center px-0 w-10 mx-auto' : 'px-3',
            )}
          >
            {collapsed
              ? <PanelLeftOpen size={18} className="shrink-0" />
              : <PanelLeftClose size={18} className="shrink-0" />
            }
            <span className={cn(
              'transition-all duration-300 overflow-hidden whitespace-nowrap',
              collapsed ? 'w-0 opacity-0' : 'opacity-100',
            )}>
              {t('collapse')}
            </span>
          </button>
        </div>
      </aside>
    </TooltipProvider>
  )
}

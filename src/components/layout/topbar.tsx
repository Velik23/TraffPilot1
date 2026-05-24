'use client'

import { useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import { Sun, Moon, Monitor, LogOut, User, Languages } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { logout } from '@/lib/actions/auth'
import { setLocale } from '@/lib/actions/locale'
import { getInitials } from '@/lib/utils'
import type { Session } from 'next-auth'

interface TopbarProps {
  session: Session | null
}

function ThemeToggle() {
  const { setTheme } = useTheme()
  const t = useTranslations('Theme')

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}>
        <Sun size={15} className="dark:hidden" />
        <Moon size={15} className="hidden dark:block" />
        <span className="sr-only">{t('label')}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuItem onClick={() => setTheme('light')} className="gap-2 text-xs">
          <Sun size={13} /> {t('light')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('dark')} className="gap-2 text-xs">
          <Moon size={13} /> {t('dark')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setTheme('system')} className="gap-2 text-xs">
          <Monitor size={13} /> {t('system')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function LanguageSwitcher() {
  const t = useTranslations('Language')

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}>
        <Languages size={15} />
        <span className="sr-only">{t('label')}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuItem onClick={() => setLocale('ru')} className="gap-2 text-xs">
          🇷🇺 {t('ru')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setLocale('uk')} className="gap-2 text-xs">
          🇺🇦 {t('uk')}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => setLocale('en')} className="gap-2 text-xs">
          🇬🇧 {t('en')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function Topbar({ session }: TopbarProps) {
  const user = session?.user
  const t = useTranslations('Auth')

  return (
    <header className="fixed top-0 right-0 left-0 h-12 z-30 flex items-center justify-between px-4 bg-background/80 backdrop-blur-md border-b border-border/60">
      <div />

      <div className="flex items-center gap-1">
        <LanguageSwitcher />
        <ThemeToggle />

        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2 rounded-md px-2 h-8 text-xs hover:bg-accent outline-none ml-1">
              <Avatar className="h-6 w-6">
                <AvatarFallback className="text-[10px] bg-primary text-primary-foreground">
                  {getInitials(user.name || user.email)}
                </AvatarFallback>
              </Avatar>
              <span className="hidden sm:block text-sm font-medium">
                {user.name || user.email}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel className="text-xs">
                <div className="font-medium">{user.name}</div>
                <div className="text-muted-foreground font-normal">{user.email}</div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                render={<a href="/settings" />}
                className="gap-2 text-xs cursor-pointer"
              >
                <User size={13} /> {t('profile')}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => logout()}
                className="gap-2 text-xs text-destructive focus:text-destructive cursor-pointer"
              >
                <LogOut size={13} /> {t('logout')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </header>
  )
}

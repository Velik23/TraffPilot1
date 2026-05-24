import { cn } from '@/lib/utils'
import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

interface StatCardProps {
  label: string
  value: string | number
  change?: number
  changeLabel?: string
  icon?: React.ReactNode
  className?: string
}

export function StatCard({ label, value, change, changeLabel, icon, className }: StatCardProps) {
  const trendIcon =
    change === undefined ? null
    : change > 0 ? <TrendingUp size={12} />
    : change < 0 ? <TrendingDown size={12} />
    : <Minus size={12} />

  const trendClass =
    change === undefined ? ''
    : change > 0 ? 'text-[var(--color-success)]'
    : change < 0 ? 'text-[var(--color-danger)]'
    : 'text-muted-foreground'

  return (
    <div className={cn(
      'relative rounded-xl bg-card p-4 flex flex-col gap-3 overflow-hidden',
      'ring-1 ring-primary/10 shadow-card',
      'hover:ring-primary/30 transition-all duration-200',
      className
    )}>
      {/* Gradient accent line at top */}
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
          {label}
        </span>
        {icon && <span className="text-muted-foreground/60">{icon}</span>}
      </div>

      <div className="flex items-end justify-between gap-2">
        <span className="text-2xl font-semibold tabular-nums tracking-tight">{value}</span>
        {change !== undefined && (
          <div className={cn('flex items-center gap-1 text-xs font-medium mb-0.5', trendClass)}>
            {trendIcon}
            <span>{change > 0 ? '+' : ''}{change}%</span>
          </div>
        )}
      </div>

      {changeLabel && <p className="text-xs text-muted-foreground">{changeLabel}</p>}
    </div>
  )
}

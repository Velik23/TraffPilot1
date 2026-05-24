import { cn } from '@/lib/utils'

interface FunnelStep {
  label: string
  value: number
  color?: string
}

interface FunnelCardProps {
  steps: FunnelStep[]
  title: string
}

export function FunnelCard({ steps, title }: FunnelCardProps) {
  const max = Math.max(...steps.map((s) => s.value), 1)

  return (
    <div className="rounded-xl bg-card p-4 ring-1 ring-primary/10 shadow-card">
      <h3 className="text-sm font-medium mb-4">{title}</h3>
      <div className="space-y-1.5">
        {steps.map((step, i) => {
          const pct = Math.round((step.value / max) * 100)
          const convPct = i > 0 && steps[i - 1].value > 0
            ? Math.round((step.value / steps[i - 1].value) * 100)
            : null

          return (
            <div key={step.label} className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground w-24 shrink-0 text-right">
                {step.label}
              </span>
              <div className="flex-1 h-5 bg-secondary rounded-sm overflow-hidden">
                <div
                  className={cn('h-full rounded-sm transition-all duration-500', step.color || 'bg-[var(--chart-1)]')}
                  style={{ width: `${pct}%`, opacity: 0.8 + 0.2 * (1 - i / steps.length) }}
                />
              </div>
              <span className="text-xs tabular-nums font-medium w-12 text-right">
                {step.value.toLocaleString()}
              </span>
              {convPct !== null && (
                <span className="text-xs text-muted-foreground w-10 text-right">
                  {convPct}%
                </span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

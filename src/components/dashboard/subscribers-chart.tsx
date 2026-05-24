'use client'

import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts'
import { useTranslations } from 'next-intl'

interface Props {
  data: { date: string; value: number }[]
}

export function SubscribersChart({ data }: Props) {
  const t = useTranslations('Dashboard')
  return (
    <div className="rounded-xl bg-card p-4 ring-1 ring-primary/10 shadow-card">
      <div className="mb-4">
        <h3 className="text-sm font-medium">{t('chartTitle')}</h3>
        <p className="text-xs text-muted-foreground mt-0.5">{t('last30days')}</p>
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="subscribersGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="var(--color-chart-1)" stopOpacity={0.15} />
              <stop offset="95%" stopColor="var(--color-chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
            tickLine={false}
            axisLine={false}
            interval={6}
          />
          <YAxis
            tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
            tickLine={false}
            axisLine={false}
            allowDecimals={false}
          />
          <Tooltip
            contentStyle={{
              background: 'var(--color-popover)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
              fontSize: '12px',
              color: 'var(--color-foreground)',
            }}
            labelStyle={{ color: 'var(--color-muted-foreground)' }}
            cursor={{ stroke: 'var(--color-border)', strokeWidth: 1 }}
          />
          <Area
            type="monotone"
            dataKey="value"
            name={t('subscribers')}
            stroke="var(--color-chart-1)"
            strokeWidth={1.5}
            fill="url(#subscribersGrad)"
            dot={false}
            activeDot={{ r: 4, fill: 'var(--color-chart-1)', strokeWidth: 0 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

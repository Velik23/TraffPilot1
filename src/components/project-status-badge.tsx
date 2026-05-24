'use client'

import { useTranslations } from 'next-intl'
import { Badge } from '@/components/ui/badge'
import type { ProjectStatus } from '@prisma/client'

interface ProjectStatusBadgeProps {
  status: ProjectStatus
  className?: string
}

export function ProjectStatusBadge({ status, className }: ProjectStatusBadgeProps) {
  const t = useTranslations('Projects.form')
  return (
    <Badge
      variant={status === 'active' ? 'default' : 'secondary'}
      className={className}
    >
      {status === 'active' ? t('active') : t('inactive')}
    </Badge>
  )
}

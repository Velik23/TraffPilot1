import { cn } from '@/lib/utils'

const SIZE_CLASSES = {
  sm: 'w-7 h-7 text-xs rounded-md',
  md: 'w-9 h-9 text-sm rounded-lg',
  lg: 'w-10 h-10 text-sm rounded-xl',
} as const

interface ProjectAvatarProps {
  name: string
  size?: keyof typeof SIZE_CLASSES
  className?: string
}

export function ProjectAvatar({ name, size = 'md', className }: ProjectAvatarProps) {
  return (
    <div className={cn(
      'bg-primary/10 flex items-center justify-center shrink-0 font-semibold text-[var(--color-brand-accent)]',
      SIZE_CLASSES[size],
      className,
    )}>
      {name.slice(0, 2).toUpperCase()}
    </div>
  )
}

'use client'

import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

interface UserAvatarRowProps {
  name: string
  username?: string
  avatarUrl?: string | null
  subtitle?: string
  isOnline?: boolean
  action?: React.ReactNode
  onClick?: () => void
  className?: string
}

export function UserAvatarRow({
  name,
  username,
  avatarUrl,
  subtitle,
  isOnline,
  action,
  onClick,
  className,
}: UserAvatarRowProps) {
  const Comp = onClick ? 'button' : 'div'

  return (
    <Comp
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-accent/50',
        className,
      )}
    >
      <div className="relative shrink-0">
        <Avatar className="size-9">
          <AvatarImage src={avatarUrl ?? undefined} alt={name} />
          <AvatarFallback className="text-xs">{name.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        {isOnline && (
          <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-background bg-emerald-500" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium leading-tight">{name}</div>
        {username && (
          <div className="truncate text-xs text-muted-foreground">@{username}</div>
        )}
        {subtitle && !username && (
          <div className="truncate text-xs text-muted-foreground">{subtitle}</div>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </Comp>
  )
}

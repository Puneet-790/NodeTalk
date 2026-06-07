'use client'

import { cn } from '@/lib/utils'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Users } from 'lucide-react'

interface ChatListItemProps {
  name: string
  lastMessage?: string
  time?: string
  unreadCount?: number
  avatarUrl?: string
  isActive?: boolean
  isOnline?: boolean
  chatType?: 'direct' | 'group'
  onClick?: () => void
}

export function ChatListItem({
  name,
  lastMessage,
  time,
  unreadCount,
  avatarUrl,
  isActive,
  isOnline,
  chatType,
  onClick,
}: ChatListItemProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-accent/50',
        isActive && 'bg-accent',
      )}
    >
      <div className="relative shrink-0">
        {chatType === 'group' ? (
          <div className="flex size-10 items-center justify-center rounded-full bg-primary/10 text-primary">
            <Users className="size-5" />
          </div>
        ) : (
          <Avatar>
            <AvatarImage src={avatarUrl} alt={name} />
            <AvatarFallback>{name.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
        )}
        {isOnline && chatType !== 'group' && (
          <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-background bg-emerald-500" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between">
          <span className="truncate text-sm font-medium">{name}</span>
          {time && <span className="shrink-0 text-xs text-muted-foreground">{time}</span>}
        </div>
        {lastMessage && (
          <p className="truncate text-xs text-muted-foreground">{lastMessage}</p>
        )}
      </div>
      {unreadCount && unreadCount > 0 ? (
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-medium text-primary-foreground">
          {unreadCount}
        </span>
      ) : null}
    </button>
  )
}

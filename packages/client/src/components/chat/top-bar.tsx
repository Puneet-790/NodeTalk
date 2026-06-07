'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/providers/auth-provider'
import { useTheme } from '@/components/providers/theme-provider'
import { useSidebar } from '@/components/providers/sidebar-provider'
import { useNotifications } from '@/components/providers/notification-provider'
import { useChat } from '@/components/providers/chat-provider'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import {
  Sun,
  Moon,
  Bell,
  BellRing,
  Menu,
  MessageSquare,
  User,
  Settings,
  LogOut,
  UserPlus,
  Users,
  AtSign,
  CheckCheck,
  Loader2,
  Search,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { api } from '@/lib/api'
import type { Notification } from '@nodetalk/shared'
import Link from 'next/link'

function getRelativeTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSec = Math.floor(diffMs / 1000)
  const diffMin = Math.floor(diffSec / 60)
  const diffHr = Math.floor(diffMin / 60)
  const diffDay = Math.floor(diffHr / 24)

  if (diffSec < 60) return 'just now'
  if (diffMin < 60) return `${diffMin}m ago`
  if (diffHr < 24) return `${diffHr}h ago`
  if (diffDay < 7) return `${diffDay}d ago`
  return date.toLocaleDateString()
}

function getNotificationIcon(type: string) {
  switch (type) {
    case 'new_message':
      return <MessageSquare className="size-4 text-blue-500" />
    case 'friend_request':
    case 'friend_request_accepted':
      return <UserPlus className="size-4 text-green-500" />
    case 'group_invite':
      return <Users className="size-4 text-purple-500" />
    case 'mention':
      return <AtSign className="size-4 text-amber-500" />
    default:
      return <Bell className="size-4 text-muted-foreground" />
  }
}

export function TopBar() {
  const router = useRouter()
  const { user, signOut } = useAuth()
  const { resolvedTheme, toggleTheme } = useTheme()
  const { toggleLeftSidebar, toggleRightSidebar } = useSidebar()
  const { notifications, unreadCount, markAsRead, markAllAsRead, loading } = useNotifications()
  const { selectChat } = useChat()
  const [open, setOpen] = useState(false)
  const [friendRequestCount, setFriendRequestCount] = useState(0)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    async function loadCount() {
      try {
        const data = await api.get<{ id: string }[]>('/api/friends/requests/incoming')
        setFriendRequestCount(data.length)
      } catch {}
    }
    if (user) loadCount()
  }, [user])

  const handleNotificationClick = async (notif: Notification) => {
    setOpen(false)
    if (!notif.is_read) {
      await markAsRead(notif.id)
    }
    const chatId = notif.data?.chat_id as string | undefined
    if (chatId) {
      await selectChat(chatId)
    }
  }

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-4">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon-sm"
          className="lg:hidden"
          onClick={toggleLeftSidebar}
        >
          <Menu className="size-5" />
        </Button>
        <div className="flex items-center gap-2">
          <MessageSquare className="size-5 text-primary" />
          <span className="text-lg font-bold max-sm:hidden">NodeTalk</span>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <Link href="/search">
          <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-foreground">
            <Search className="size-4" />
          </Button>
        </Link>

        <Link href="/friends">
          <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-foreground">
            <Users className="size-4" />
          </Button>
        </Link>

        <Link href="/friends/requests" className="relative">
          <Button variant="ghost" size="icon-sm" className="text-muted-foreground hover:text-foreground">
            <UserPlus className="size-4" />
            {friendRequestCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex size-3.5 items-center justify-center rounded-full bg-primary text-[7px] font-bold text-primary-foreground">
                {friendRequestCount > 9 ? '9+' : friendRequestCount}
              </span>
            )}
          </Button>
        </Link>

        <Button variant="ghost" size="icon-sm" onClick={toggleTheme}>
          {resolvedTheme === 'dark' ? (
            <Sun className="size-4" />
          ) : (
            <Moon className="size-4" />
          )}
        </Button>

        <div ref={dropdownRef} className="relative">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setOpen(!open)}
            className="relative"
          >
            {unreadCount > 0 ? (
              <>
                <BellRing className="size-4 animate-pulse text-primary" />
                <Badge
                  variant="default"
                  className="absolute -right-1 -top-1 flex size-4 min-w-0 items-center justify-center rounded-full p-0 text-[9px] leading-none"
                >
                  {unreadCount > 9 ? '9+' : unreadCount}
                </Badge>
              </>
            ) : (
              <Bell className="size-4" />
            )}
          </Button>

          {open && (
            <div className="absolute right-0 top-full z-50 mt-1 w-80 origin-top-right rounded-lg border bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/10 animate-in fade-in-0 zoom-in-95">
              <div className="flex items-center justify-between border-b px-3 py-2">
                <span className="text-sm font-semibold">Notifications</span>
                {unreadCount > 0 && (
                  <Button variant="ghost" size="xs" onClick={markAllAsRead}>
                    <CheckCheck className="mr-1 size-3" />
                    Mark all read
                  </Button>
                )}
              </div>

              <ScrollArea className="max-h-96">
                {loading && notifications.length === 0 ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                  </div>
                ) : notifications.length === 0 ? (
                  <div className="py-8 text-center text-sm text-muted-foreground">
                    No notifications yet
                  </div>
                ) : (
                  <div className="py-1">
                    {notifications.map((notif) => (
                      <button
                        key={notif.id}
                        onClick={() => handleNotificationClick(notif)}
                        className={cn(
                          'flex w-full items-start gap-3 px-3 py-2.5 text-left text-sm transition-colors hover:bg-accent',
                          !notif.is_read && 'border-l-2 border-primary bg-accent/30',
                        )}
                      >
                        <div className="mt-0.5 shrink-0">
                          {getNotificationIcon(notif.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={cn('text-sm', !notif.is_read && 'font-medium')}>
                            {notif.message}
                          </p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {getRelativeTime(notif.created_at)}
                          </p>
                        </div>
                        {!notif.is_read && (
                          <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </div>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon-sm"
          className="lg:hidden"
          onClick={toggleRightSidebar}
        >
          <User className="size-4" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button variant="ghost" size="icon-sm" className="rounded-full" />
            }
          >
            <Avatar className="size-7">
              <AvatarImage src={user?.user_metadata?.avatar_url} alt="" />
              <AvatarFallback className="text-xs">
                {user?.email?.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={() => router.push('/profile')}>
              <User className="size-4" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push('/settings/privacy')}>
              <Settings className="size-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={signOut} className="text-destructive">
              <LogOut className="size-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}

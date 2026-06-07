'use client'

import { useState } from 'react'
import { useSidebar } from '@/components/providers/sidebar-provider'
import { useChat } from '@/components/providers/chat-provider'
import { usePresence } from '@/hooks/use-presence'
import { GlobalSearch } from './global-search'
import { ChatListItem } from './chat-list-item'
import { CreateGroupDialog } from './create-group-dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
} from '@/components/ui/sheet'
import { Settings, Loader2, UserPlus } from 'lucide-react'
import Link from 'next/link'
import type { ChatListItem as ChatListItemType } from '@/lib/chat-store'

function formatChatTime(dateStr: string) {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  if (diffDays === 0) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  if (diffDays === 1) {
    return 'Yesterday'
  }

  return date.toLocaleDateString()
}

function ChatListItemWithPresence({ chat, isActive, onClick }: {
  chat: ChatListItemType
  isActive: boolean
  onClick: () => void
}) {
  const isGroup = chat.chat_type === 'group'
  const { online } = usePresence(!isGroup ? (chat.other_user?.id ?? null) : null)

  const lastMessageText = chat.last_message
    ? chat.last_message.message_type === 'text'
      ? chat.last_message.content || ''
      : chat.last_message.content || `[${chat.last_message.message_type}]`
    : ''

  return (
    <ChatListItem
      name={chat.other_user?.name || 'Group'}
      lastMessage={lastMessageText}
      time={chat.last_message ? formatChatTime(chat.last_message.created_at) : ''}
      unreadCount={chat.unread_count}
      avatarUrl={chat.other_user?.profile_picture_thumbnail || chat.other_user?.profile_picture || ''}
      isActive={isActive}
      isOnline={online}
      chatType={chat.chat_type}
      onClick={onClick}
    />
  )
}

function SidebarContent() {
  const [showCreateGroup, setShowCreateGroup] = useState(false)
  const { activeChatId, chats, selectChat, loadingChats, refreshChats } = useChat()

  const handleSelectChat = async (chatId: string) => {
    await selectChat(chatId)
  }

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-sidebar to-sidebar/95">
      <div className="border-b border-sidebar-border p-3">
        <GlobalSearch />
      </div>

      <ScrollArea className="flex-1 py-2">
        <div className="flex items-center justify-between px-4 py-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground/60">
            Chats
          </p>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => setShowCreateGroup(true)}
            title="New Group"
          >
            <UserPlus className="size-3.5" />
          </Button>
        </div>

        <div className="space-y-0.5">
          {loadingChats ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          ) : chats.length === 0 ? (
            <p className="px-4 py-6 text-center text-xs text-muted-foreground/60">
              No conversations yet
            </p>
          ) : (
            chats.map((chat) => (
              <ChatListItemWithPresence
                key={chat.id}
                chat={chat}
                isActive={activeChatId === chat.id}
                onClick={() => handleSelectChat(chat.id)}
              />
            ))
          )}
        </div>
      </ScrollArea>

      <div className="border-t border-sidebar-border p-3">
        <Link href="/settings">
          <Button
            variant="ghost"
            size="sm"
            className="flex w-full items-center justify-start gap-2 text-muted-foreground hover:text-foreground"
          >
            <Settings className="size-4" />
            Settings
          </Button>
        </Link>
      </div>

      <CreateGroupDialog
        open={showCreateGroup}
        onOpenChange={setShowCreateGroup}
        onGroupCreated={refreshChats}
      />
    </div>
  )
}

export function LeftSidebar() {
  const { isLeftSidebarOpen, closeLeftSidebar } = useSidebar()

  return (
    <>
      <aside className="hidden w-80 shrink-0 border-r bg-sidebar text-sidebar-foreground lg:flex lg:flex-col">
        <SidebarContent />
      </aside>

      <Sheet open={isLeftSidebarOpen} onOpenChange={(open) => !open && closeLeftSidebar()}>
        <SheetContent
          side="left"
          className="w-80 p-0"
          showCloseButton={false}
        >
          <SidebarContent />
        </SheetContent>
      </Sheet>
    </>
  )
}

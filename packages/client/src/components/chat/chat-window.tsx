'use client'

import { useState, useEffect } from 'react'
import { useChat } from '@/components/providers/chat-provider'
import { useAuth } from '@/components/providers/auth-provider'
import { useSidebar } from '@/components/providers/sidebar-provider'
import { usePresence } from '@/hooks/use-presence'
import { useTyping } from '@/hooks/use-typing'
import { MessageList } from './message-list'
import { ChatInput } from './chat-input'
import { ChatSearch } from './chat-search'
import { ForwardModal } from './forward-modal'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { MessageSquare, Info, Menu, Pin, Users, Search, MoreHorizontal, LogOut, Loader2 } from 'lucide-react'
import { api } from '@/lib/api'
import type { ChatMessage } from '@/lib/chat-store'

export function ChatWindow() {
  const { user } = useAuth()
  const {
    activeChatId,
    chats,
    messages,
    hasMoreMessages,
    loadingMessages,
    replyingTo,
    forwardingMessage,
    setReplyingTo,
    setForwardingMessage,
    sendMessage,
    sendMediaMessage,
    loadMoreMessages,
    selectChat: selectChatFn,
    refreshChats: refreshChatsFn,
  } = useChat()
  const { toggleRightSidebar, toggleLeftSidebar } = useSidebar()

  const [pinnedMessage, setPinnedMessage] = useState<ChatMessage | null>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false)
  const [leavingGroup, setLeavingGroup] = useState(false)

  const activeChat = chats.find((c) => c.id === activeChatId)
  const otherUser = activeChat?.other_user
  const isGroup = activeChat?.chat_type === 'group'
  const { online } = usePresence(!isGroup ? (otherUser?.id ?? null) : null)
  const { typingUsers, startTyping, stopTyping } = useTyping(activeChatId)

  const typingNames: string[] = []
  if (!isGroup && otherUser && typingUsers.get(otherUser.id)) {
    typingNames.push(otherUser.name)
  }

  const handleReply = (messageId: string, senderName: string, content: string) => {
    setReplyingTo({ messageId, senderName, content })
  }

  const handleLeaveGroup = async () => {
    if (!activeChatId) return
    setLeavingGroup(true)
    try {
      await api.post(`/api/groups/${activeChatId}/leave`)
      setLeaveConfirmOpen(false)
      selectChatFn('')
      await refreshChatsFn()
    } catch {
    } finally {
      setLeavingGroup(false)
    }
  }

  useEffect(() => {
    if (!activeChatId) {
      setPinnedMessage(null)
      return
    }

    api.get<ChatMessage | null>(`/api/chats/${activeChatId}/pinned`)
      .then((data) => setPinnedMessage(data))
      .catch(() => setPinnedMessage(null))
  }, [activeChatId, messages])

  if (!activeChatId || !activeChat) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex size-24 items-center justify-center rounded-full bg-muted">
            <MessageSquare className="size-12 text-muted-foreground/40" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">Select a chat</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Choose a conversation from the sidebar to start messaging
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col bg-background">
      {activeChat && (
        <div className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-4">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon-sm"
              className="lg:hidden"
              onClick={toggleLeftSidebar}
            >
              <Menu className="size-5" />
            </Button>

            <div className="flex items-center gap-3">
              <div className="relative">
                {isGroup ? (
                  <Avatar className="size-9">
                    <AvatarImage src="" alt="" />
                    <AvatarFallback className="text-sm bg-primary/10">
                      {activeChat.other_user?.name?.charAt(0).toUpperCase() || 'G'}
                    </AvatarFallback>
                  </Avatar>
                ) : (
                  <Avatar className="size-9">
                    <AvatarImage
                      src={otherUser?.profile_picture_thumbnail || otherUser?.profile_picture || ''}
                      alt={otherUser?.name || 'User'}
                    />
                    <AvatarFallback className="text-sm">
                      {otherUser?.name?.charAt(0).toUpperCase() || '?'}
                    </AvatarFallback>
                  </Avatar>
                )}
                {!isGroup && online && (
                  <span className="absolute bottom-0 right-0 size-2.5 rounded-full border-2 border-background bg-emerald-500" />
                )}
              </div>
              <div>
                <p className="text-sm font-semibold">
                  {isGroup ? activeChat.other_user?.name || 'Group' : (otherUser?.name || 'Unknown')}
                </p>
                <p className="text-xs text-muted-foreground">
                  {isGroup ? (
                    <span className="flex items-center gap-1">
                      <Users className="size-3" />
                      group
                    </span>
                  ) : (
                    online ? 'Online' : 'Offline'
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setSearchOpen((prev) => !prev)}
              className={searchOpen ? 'bg-accent' : ''}
            >
              <Search className="size-4" />
            </Button>
            {isGroup && (
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="ghost" size="icon-sm" />
                  }
                >
                  <MoreHorizontal className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => setLeaveConfirmOpen(true)}
                  >
                    <LogOut className="size-3.5" />
                    Leave Group
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={toggleRightSidebar}
            >
              <Info className="size-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Per-chat search */}
      {searchOpen && activeChatId && (
        <ChatSearch
          chatId={activeChatId}
          onSelectResult={(messageId) => {
            const el = document.getElementById(`message-${messageId}`)
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
          }}
          onClose={() => setSearchOpen(false)}
        />
      )}

      {/* Pinned message bar */}
      {pinnedMessage && (
        <div className="flex items-center gap-2 border-b bg-muted/30 px-4 py-1.5 text-xs text-muted-foreground">
          <Pin className="size-3 shrink-0" />
          <span className="font-medium">Pinned message</span>
          <span className="truncate">— {pinnedMessage.content}</span>
        </div>
      )}

      <MessageList
        messages={messages}
        hasMore={hasMoreMessages}
        loading={loadingMessages}
        typingNames={typingNames}
        onLoadMore={loadMoreMessages}
        onReply={handleReply}
      />

      <ChatInput
        onSend={sendMessage}
        onSendMedia={sendMediaMessage}
        onTypingStart={startTyping}
        onTypingStop={stopTyping}
        replyingTo={replyingTo}
        onCancelReply={() => setReplyingTo(null)}
      />

      <ForwardModal
        open={!!forwardingMessage}
        onOpenChange={(open) => { if (!open) setForwardingMessage(null) }}
        messageId={forwardingMessage?.id || null}
      />

      <Dialog open={leaveConfirmOpen} onOpenChange={setLeaveConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Leave Group</DialogTitle>
            <DialogDescription>
              Are you sure you want to leave this group? You will no longer receive messages from this group.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setLeaveConfirmOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleLeaveGroup}
              disabled={leavingGroup}
            >
              {leavingGroup ? <Loader2 className="size-4 animate-spin" /> : 'Leave'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

'use client'

import { useState, useMemo } from 'react'
import { useChat } from '@/components/providers/chat-provider'
import { useAuth } from '@/components/providers/auth-provider'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Search, Send, Loader2 } from 'lucide-react'

interface ForwardModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  messageId: string | null
}

export function ForwardModal({ open, onOpenChange, messageId }: ForwardModalProps) {
  const { user } = useAuth()
  const { chats, forwardMessage } = useChat()
  const [search, setSearch] = useState('')
  const [sendingId, setSendingId] = useState<string | null>(null)

  const filteredChats = useMemo(() => {
    if (!search.trim()) return chats
    const q = search.toLowerCase()
    return chats.filter((chat) => {
      const name = chat.other_user?.name?.toLowerCase() || ''
      const username = chat.other_user?.username?.toLowerCase() || ''
      return name.includes(q) || username.includes(q)
    })
  }, [chats, search])

  const handleForward = async (targetChatId: string) => {
    if (!messageId) return
    setSendingId(targetChatId)
    forwardMessage(messageId, targetChatId)
    setTimeout(() => {
      setSendingId(null)
      onOpenChange(false)
      setSearch('')
    }, 300)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Forward message</DialogTitle>
        </DialogHeader>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search chats..."
            className="pl-9"
          />
        </div>

        <div className="flex max-h-[300px] flex-col gap-1 overflow-y-auto">
          {filteredChats.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">No chats found</p>
          ) : (
            filteredChats.map((chat) => (
              <button
                key={chat.id}
                onClick={() => handleForward(chat.id)}
                disabled={sendingId === chat.id}
                className="flex items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-muted transition-colors disabled:opacity-50"
              >
                <Avatar className="size-9">
                  <AvatarImage
                    src={chat.other_user?.profile_picture_thumbnail || chat.other_user?.profile_picture || ''}
                    alt={chat.other_user?.name || 'User'}
                  />
                  <AvatarFallback className="text-xs">
                    {chat.other_user?.name?.charAt(0).toUpperCase() || '?'}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {chat.other_user?.name || 'Unknown'}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    @{chat.other_user?.username || 'unknown'}
                  </p>
                </div>
                {sendingId === chat.id ? (
                  <Loader2 className="size-4 animate-spin text-muted-foreground" />
                ) : (
                  <Send className="size-4 shrink-0 text-muted-foreground" />
                )}
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

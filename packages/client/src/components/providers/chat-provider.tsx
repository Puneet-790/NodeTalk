'use client'

import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react'
import type { ChatListItem, ChatMessage, MessageSender } from '@/lib/chat-store'
import type {
  MessageNewPayload,
  MessageEditedPayload,
  MessageDeletedPayload,
  MessagePinnedPayload,
  MessageReactedPayload,
  GroupMemberAddedPayload,
  GroupMemberRemovedPayload,
  GroupUpdatedPayload,
  GroupDeletedPayload,
} from '@nodetalk/shared'
import { api } from '@/lib/api'
import { getSocket } from '@/lib/socket'
import { useAuth } from './auth-provider'

interface ChatContextValue {
  activeChatId: string | null
  chats: ChatListItem[]
  messages: ChatMessage[]
  hasMoreMessages: boolean
  loadingMessages: boolean
  loadingChats: boolean
  replyingTo: { messageId: string; senderName: string; content: string } | null
  forwardingMessage: ChatMessage | null
  setReplyingTo: (reply: { messageId: string; senderName: string; content: string } | null) => void
  setForwardingMessage: (msg: ChatMessage | null) => void
  selectChat: (chatId: string) => Promise<void>
  sendMessage: (content: string) => Promise<void>
  sendMediaMessage: (mediaUrl: string, thumbnailUrl: string | null, mediaType: string) => void
  loadMoreMessages: () => Promise<void>
  markAsRead: (messageId: string) => void
  refreshChats: () => Promise<void>
  editMessage: (messageId: string, content: string) => void
  deleteMessage: (messageId: string, mode: 'me' | 'everyone') => void
  forwardMessage: (messageId: string, targetChatId: string) => void
  pinMessage: (messageId: string) => void
  unpinMessage: (messageId: string) => void
  reactToMessage: (messageId: string, emoji: string) => void
}

const ChatContext = createContext<ChatContextValue>({
  activeChatId: null,
  chats: [],
  messages: [],
  hasMoreMessages: false,
  loadingMessages: false,
  loadingChats: false,
  replyingTo: null,
  forwardingMessage: null,
  setReplyingTo: () => {},
  setForwardingMessage: () => {},
  selectChat: async () => {},
  sendMessage: async () => {},
  sendMediaMessage: () => {},
  loadMoreMessages: async () => {},
  markAsRead: () => {},
  refreshChats: async () => {},
  editMessage: () => {},
  deleteMessage: () => {},
  forwardMessage: () => {},
  pinMessage: () => {},
  unpinMessage: () => {},
  reactToMessage: () => {},
})

export function ChatProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [activeChatId, setActiveChatId] = useState<string | null>(null)
  const [chats, setChats] = useState<ChatListItem[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [hasMoreMessages, setHasMoreMessages] = useState(false)
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [loadingChats, setLoadingChats] = useState(false)
  const [replyingTo, setReplyingTo] = useState<{ messageId: string; senderName: string; content: string } | null>(null)
  const [forwardingMessage, setForwardingMessage] = useState<ChatMessage | null>(null)
  const hasMoreRef = useRef(false)
  const oldestMessageRef = useRef<string | null>(null)
  const activeChatIdRef = useRef<string | null>(null)
  const prevUserIdRef = useRef<string | null>(null)

  useEffect(() => {
    activeChatIdRef.current = activeChatId
  }, [activeChatId])

  const refreshChats = useCallback(async () => {
    if (!user) return
    setLoadingChats(true)
    try {
      const data = await api.get<ChatListItem[]>('/api/chats')
      setChats(data)
    } catch {
    } finally {
      setLoadingChats(false)
    }
  }, [user])

  useEffect(() => {
    if (user && user.id !== prevUserIdRef.current) {
      prevUserIdRef.current = user.id
      refreshChats()
    }
  }, [user, refreshChats])

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return

    const handleNewMessage = (data: MessageNewPayload) => {
      const msg: ChatMessage = { ...data.message, sender: data.sender as unknown as MessageSender, receipt: null }
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev
        return [...prev, msg]
      })

      setChats((prev) =>
        prev.map((chat) => {
          if (chat.id !== msg.chat_id) return chat
          return {
            ...chat,
            last_message: {
              id: msg.id,
              content: msg.content,
              sender_id: msg.sender_id,
              message_type: msg.message_type,
              created_at: msg.created_at,
            },
            unread_count:
              msg.sender_id !== user?.id && msg.chat_id !== activeChatIdRef.current
                ? chat.unread_count + 1
                : chat.unread_count,
          }
        }),
      )
    }

    const handleReceiptDelivered = (data: { message_id: string; user_id: string; delivered_at: string }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === data.message_id
            ? { ...m, receipt: { ...m.receipt!, delivered_at: data.delivered_at } }
            : m,
        ),
      )
    }

    const handleReceiptRead = (data: { message_id: string; user_id: string; read_at: string }) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === data.message_id
            ? { ...m, receipt: { ...m.receipt!, read_at: data.read_at } }
            : m,
        ),
      )
    }

    const handleMessageEdited = (data: MessageEditedPayload) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === data.message_id
            ? { ...m, content: data.content, edited_at: data.edited_at }
            : m,
        ),
      )
    }

    const handleMessageDeleted = (data: MessageDeletedPayload) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === data.message_id
            ? { ...m, is_deleted: true, content: null }
            : m,
        ),
      )
      setChats((prev) =>
        prev.map((chat) => {
          if (chat.last_message?.id === data.message_id) {
            return { ...chat, last_message: null }
          }
          return chat
        }),
      )
    }

    const handleMessagePinned = (data: MessagePinnedPayload) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === data.message_id
            ? { ...m, pinned: data.pinned }
            : m,
        ),
      )
      if (!data.pinned) {
        setMessages((prev) =>
          prev.map((m) =>
            m.pinned && m.id !== data.message_id ? m : m,
          ),
        )
      }
    }

    const handleMessageReacted = (data: MessageReactedPayload) => {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === data.message_id
            ? { ...m, reactions: data.reactions }
            : m,
        ),
      )
    }

    socket.on('message:new', handleNewMessage)
    socket.on('receipt:delivered', handleReceiptDelivered)
    socket.on('receipt:read', handleReceiptRead)
    socket.on('message:edited', handleMessageEdited)
    socket.on('message:deleted', handleMessageDeleted)
    socket.on('message:pinned', handleMessagePinned)
    const handleGroupMemberAdded = (_data: GroupMemberAddedPayload) => {
      refreshChats()
    }

    const handleGroupMemberRemoved = (_data: GroupMemberRemovedPayload) => {
      refreshChats()
    }

    const handleGroupUpdated = (_data: GroupUpdatedPayload) => {
      refreshChats()
    }

    const handleGroupDeleted = (_data: GroupDeletedPayload) => {
      refreshChats()
    }

    socket.on('message:new', handleNewMessage)
    socket.on('receipt:delivered', handleReceiptDelivered)
    socket.on('receipt:read', handleReceiptRead)
    socket.on('message:edited', handleMessageEdited)
    socket.on('message:deleted', handleMessageDeleted)
    socket.on('message:pinned', handleMessagePinned)
    socket.on('message:reacted', handleMessageReacted)
    socket.on('group:member-added', handleGroupMemberAdded)
    socket.on('group:member-removed', handleGroupMemberRemoved)
    socket.on('group:updated', handleGroupUpdated)
    socket.on('group:deleted', handleGroupDeleted)

    return () => {
      socket.off('message:new', handleNewMessage)
      socket.off('receipt:delivered', handleReceiptDelivered)
      socket.off('receipt:read', handleReceiptRead)
      socket.off('message:edited', handleMessageEdited)
      socket.off('message:deleted', handleMessageDeleted)
      socket.off('message:pinned', handleMessagePinned)
      socket.off('message:reacted', handleMessageReacted)
      socket.off('group:member-added', handleGroupMemberAdded)
      socket.off('group:member-removed', handleGroupMemberRemoved)
      socket.off('group:updated', handleGroupUpdated)
      socket.off('group:deleted', handleGroupDeleted)
    }
  }, [user, refreshChats])

  const selectChat = useCallback(async (chatId: string) => {
    const socket = getSocket()
    if (activeChatIdRef.current && activeChatIdRef.current !== chatId) {
      socket?.emit('chat:leave', { chat_id: activeChatIdRef.current })
    }

    setActiveChatId(chatId)
    setMessages([])
    setHasMoreMessages(true)
    hasMoreRef.current = true
    oldestMessageRef.current = null
    setLoadingMessages(true)

    try {
      socket?.emit('chat:join', { chat_id: chatId })

      const msgs = await api.get<ChatMessage[]>(`/api/chats/${chatId}/messages?limit=50`)
      setMessages(msgs)
      hasMoreRef.current = msgs.length >= 50
      setHasMoreMessages(msgs.length >= 50)
      if (msgs.length > 0) {
        oldestMessageRef.current = msgs[0].created_at
      }

      await api.post(`/api/chats/${chatId}/read`)

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === chatId ? { ...chat, unread_count: 0 } : chat,
        ),
      )

      if (msgs.length > 0) {
        for (const msg of msgs) {
          if (msg.sender_id !== user?.id && !msg.receipt?.read_at) {
            socket?.emit('message:read', { message_id: msg.id, chat_id: chatId })
          }
        }
      }
    } catch {
    } finally {
      setLoadingMessages(false)
    }
  }, [user])

  const sendMessage = useCallback(async (content: string) => {
    if (!activeChatId || !content.trim()) return
    const socket = getSocket()
    if (!socket) return

    socket.emit('message:send', {
      chat_id: activeChatId,
      message_type: 'text',
      content: content.trim(),
      reply_to_id: replyingTo?.messageId || null,
    })
    setReplyingTo(null)
  }, [activeChatId, replyingTo])

  const sendMediaMessage = useCallback((mediaUrl: string, thumbnailUrl: string | null, mediaType: string) => {
    if (!activeChatId) return
    const socket = getSocket()
    if (!socket) return

    socket.emit('message:send', {
      chat_id: activeChatId,
      message_type: mediaType as 'text' | 'image' | 'video' | 'document' | 'audio' | 'gif' | 'sticker' | 'system',
      content: null,
      media_url: mediaUrl,
      reply_to_id: replyingTo?.messageId || null,
    })
    setReplyingTo(null)
  }, [activeChatId, replyingTo])

  const loadMoreMessages = useCallback(async () => {
    if (!activeChatId || !hasMoreRef.current || loadingMessages) return
    setLoadingMessages(true)

    try {
      const before = oldestMessageRef.current
      if (!before) {
        setHasMoreMessages(false)
        hasMoreRef.current = false
        return
      }

      const older = await api.get<ChatMessage[]>(
        `/api/chats/${activeChatId}/messages?before=${before}&limit=50`,
      )

      if (older.length === 0 || older.length < 50) {
        hasMoreRef.current = false
        setHasMoreMessages(false)
      }

      if (older.length > 0) {
        oldestMessageRef.current = older[0].created_at
        setMessages((prev) => {
          const existingIds = new Set(prev.map((m) => m.id))
          const newMsgs = older.filter((m) => !existingIds.has(m.id))
          return [...newMsgs, ...prev]
        })
      }
    } catch {
    } finally {
      setLoadingMessages(false)
    }
  }, [activeChatId, loadingMessages])

  const markAsRead = useCallback((messageId: string) => {
    const socket = getSocket()
    if (!socket || !activeChatIdRef.current) return
    socket.emit('message:read', { message_id: messageId, chat_id: activeChatIdRef.current })
  }, [])

  const editMessage = useCallback((messageId: string, content: string) => {
    const socket = getSocket()
    if (!socket || !activeChatIdRef.current) return
    socket.emit('message:edit', {
      message_id: messageId,
      chat_id: activeChatIdRef.current,
      content,
    })
  }, [])

  const deleteMessage = useCallback((messageId: string, mode: 'me' | 'everyone') => {
    const socket = getSocket()
    if (!socket || !activeChatIdRef.current) return
    if (mode === 'me') {
      setMessages((prev) => prev.filter((m) => m.id !== messageId))
    } else {
      socket.emit('message:delete', {
        message_id: messageId,
        chat_id: activeChatIdRef.current,
        mode: 'everyone',
      })
    }
  }, [])

  const forwardMessage = useCallback((messageId: string, targetChatId: string) => {
    const socket = getSocket()
    if (!socket) return
    socket.emit('message:forward', {
      message_id: messageId,
      target_chat_id: targetChatId,
    })
  }, [])

  const pinMessage = useCallback((messageId: string) => {
    const socket = getSocket()
    if (!socket || !activeChatIdRef.current) return
    socket.emit('message:pin', {
      message_id: messageId,
      chat_id: activeChatIdRef.current,
    })
  }, [])

  const unpinMessage = useCallback((messageId: string) => {
    const socket = getSocket()
    if (!socket || !activeChatIdRef.current) return
    socket.emit('message:unpin', {
      message_id: messageId,
      chat_id: activeChatIdRef.current,
    })
  }, [])

  const reactToMessage = useCallback((messageId: string, emoji: string) => {
    const socket = getSocket()
    if (!socket || !activeChatIdRef.current) return
    socket.emit('message:react', {
      message_id: messageId,
      chat_id: activeChatIdRef.current,
      emoji,
    })
  }, [])

  return (
    <ChatContext.Provider
      value={{
        activeChatId,
        chats,
        messages,
        hasMoreMessages,
        loadingMessages,
        loadingChats,
        replyingTo,
        forwardingMessage,
        setReplyingTo,
        setForwardingMessage,
        selectChat,
        sendMessage,
        sendMediaMessage,
        loadMoreMessages,
        markAsRead,
        refreshChats,
        editMessage,
        deleteMessage,
        forwardMessage,
        pinMessage,
        unpinMessage,
        reactToMessage,
      }}
    >
      {children}
    </ChatContext.Provider>
  )
}

export function useChat() {
  return useContext(ChatContext)
}

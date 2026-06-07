'use client'

import { useRef, useEffect, useCallback, useState } from 'react'
import { MessageBubble } from './message-bubble'
import { TypingIndicator } from './typing-indicator'
import { Loader2, ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { ChatMessage } from '@/lib/chat-store'
import { useAuth } from '@/components/providers/auth-provider'

interface MessageListProps {
  messages: ChatMessage[]
  hasMore: boolean
  loading: boolean
  typingNames: string[]
  onLoadMore: () => void
  onReply: (messageId: string, senderName: string, content: string) => void
}

export function MessageList({
  messages,
  hasMore,
  loading,
  typingNames,
  onLoadMore,
  onReply,
}: MessageListProps) {
  const { user } = useAuth()
  const containerRef = useRef<HTMLDivElement>(null)
  const bottomRef = useRef<HTMLDivElement>(null)
  const prevMessageCountRef = useRef(0)
  const isAtBottomRef = useRef(true)
  const [showScrollButton, setShowScrollButton] = useState(false)

  const checkAtBottom = useCallback(() => {
    const el = containerRef.current
    if (!el) return
    const threshold = 100
    const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < threshold
    isAtBottomRef.current = atBottom
    setShowScrollButton(!atBottom)
  }, [])

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  useEffect(() => {
    if (!containerRef.current) return
    const el = containerRef.current

    const handleScroll = () => {
      checkAtBottom()
      if (el.scrollTop < 50 && hasMore && !loading) {
        onLoadMore()
      }
    }

    el.addEventListener('scroll', handleScroll)
    return () => el.removeEventListener('scroll', handleScroll)
  }, [hasMore, loading, onLoadMore, checkAtBottom])

  useEffect(() => {
    const prevCount = prevMessageCountRef.current
    prevMessageCountRef.current = messages.length

    if (messages.length > 0 && prevCount === 0) {
      requestAnimationFrame(() => {
        if (containerRef.current) {
          containerRef.current.scrollTop = containerRef.current.scrollHeight
        }
      })
      return
    }

    if (messages.length > prevCount && isAtBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages.length])

  let lastSenderId = ''
  const userId = user?.id

  return (
    <div className="relative flex-1">
      <div ref={containerRef} className="absolute inset-0 overflow-y-auto overflow-x-hidden py-4">
        {loading && messages.length === 0 ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : messages.length === 0 && !loading ? (
          <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
            No messages yet. Start a conversation!
          </div>
        ) : (
          <>
            {hasMore && (
              <div className="flex justify-center py-2">
                <Loader2 className="size-4 animate-spin text-muted-foreground" />
              </div>
            )}

            {messages.map((msg, idx) => {
              const isOwn = msg.sender_id === userId
              const isSystem = msg.message_type === 'system'

              if (isSystem) {
                return (
                  <div key={msg.id} className="mb-2 flex justify-center">
                    <div className="rounded-full bg-muted/50 px-3 py-1 text-center">
                      <p className="text-[11px] italic text-muted-foreground">{msg.content}</p>
                    </div>
                  </div>
                )
              }

              const showSender = msg.sender_id !== lastSenderId
              if (showSender) {
                lastSenderId = msg.sender_id
              }

              return (
                <div key={msg.id} className="mb-2">
                  <MessageBubble
                    message={msg}
                    isOwn={isOwn}
                    showSender={showSender}
                    onReply={onReply}
                  />
                </div>
              )
            })}

            <div ref={bottomRef} />
          </>
        )}

        <TypingIndicator names={typingNames} />
      </div>

      {showScrollButton && (
        <div className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2">
          <Button
            size="sm"
            variant="secondary"
            className="shadow-md rounded-full"
            onClick={scrollToBottom}
          >
            <ChevronDown className="size-4 mr-1" />
            Go to latest
          </Button>
        </div>
      )}
    </div>
  )
}

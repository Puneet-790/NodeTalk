'use client'

import { useState, useRef, useCallback, type KeyboardEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Send, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { MediaUpload } from './media-upload'

interface ChatInputProps {
  onSend: (content: string) => void
  onSendMedia: (mediaUrl: string, thumbnailUrl: string | null, mediaType: string) => void
  onTypingStart: () => void
  onTypingStop: () => void
  replyingTo: { messageId: string; senderName: string; content: string } | null
  onCancelReply: () => void
}

export function ChatInput({ onSend, onSendMedia, onTypingStart, onTypingStop, replyingTo, onCancelReply }: ChatInputProps) {
  const [input, setInput] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const adjustHeight = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    const lineHeight = 24
    const maxHeight = lineHeight * 4
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`
  }, [])

  const handleChange = useCallback(
    (value: string) => {
      setInput(value)
      adjustHeight()

      onTypingStart()
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current)
      }
      typingTimeoutRef.current = setTimeout(() => {
        onTypingStop()
      }, 3000)
    },
    [adjustHeight, onTypingStart, onTypingStop],
  )

  const handleSend = useCallback(() => {
    const trimmed = input.trim()
    if (!trimmed) return
    onSend(trimmed)
    setInput('')
    onTypingStop()
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }, [input, onSend, onTypingStop])

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault()
        handleSend()
      }
    },
    [handleSend],
  )

  const canSend = input.trim().length > 0

  return (
    <div className="border-t bg-background px-4 py-3">
      {replyingTo && (
        <div className="mb-2 flex items-center gap-2 rounded-lg border-l-2 border-primary bg-muted/50 px-3 py-2 text-sm">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-medium text-primary">
              Replying to {replyingTo.senderName}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {replyingTo.content}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onCancelReply}
            className="shrink-0"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      )}

      <MediaUpload onSend={onSendMedia} />

      <div className="flex items-end gap-2">
        <div className="relative flex-1">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => handleChange(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            rows={1}
            className={cn(
              'min-h-[40px] w-full resize-none rounded-xl border bg-muted/50 px-3 py-2.5 text-sm outline-none',
              'placeholder:text-muted-foreground/50',
              'focus:border-primary/50 focus:ring-1 focus:ring-primary/30',
            )}
          />
        </div>

        <Button
          size="icon"
          onClick={handleSend}
          disabled={!canSend}
          className="mb-px shrink-0"
        >
          <Send className="size-4" />
        </Button>
      </div>
    </div>
  )
}

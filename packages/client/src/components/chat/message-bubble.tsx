'use client'

import { useState, useRef, useCallback, type KeyboardEvent } from 'react'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { MessageStatus } from './message-status'
import { EmojiPicker } from './emoji-picker'
import { MediaMessage } from './media-message'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { ChatMessage } from '@/lib/chat-store'
import { useAuth } from '@/components/providers/auth-provider'
import { useChat } from '@/components/providers/chat-provider'
import {
  Pencil,
  Trash2,
  Forward,
  Pin,
  PinOff,
  SmilePlus,
  MoreHorizontal,
  Check,
  X,
  Reply,
} from 'lucide-react'

interface MessageBubbleProps {
  message: ChatMessage
  isOwn: boolean
  showSender: boolean
  onReply?: (messageId: string, senderName: string, content: string) => void
}

function formatMessageTime(dateStr: string) {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))

  const hours = date.getHours().toString().padStart(2, '0')
  const minutes = date.getMinutes().toString().padStart(2, '0')

  if (diffDays === 0) {
    return `${hours}:${minutes}`
  }

  if (diffDays === 1) {
    return `Yesterday ${hours}:${minutes}`
  }

  return `${date.toLocaleDateString()} ${hours}:${minutes}`
}

export function MessageBubble({ message, isOwn, showSender, onReply }: MessageBubbleProps) {
  const { user } = useAuth()
  const { editMessage, deleteMessage, pinMessage, unpinMessage, reactToMessage, setForwardingMessage } = useChat()

  const [isEditing, setIsEditing] = useState(false)
  const [editContent, setEditContent] = useState(message.content || '')
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const reactButtonRef = useRef<HTMLButtonElement>(null)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [hoveringReaction, setHoveringReaction] = useState<string | null>(null)
  const editRef = useRef<HTMLTextAreaElement>(null)

  const handleEditSave = useCallback(() => {
    const trimmed = editContent.trim()
    if (!trimmed || trimmed === message.content) {
      setIsEditing(false)
      return
    }
    editMessage(message.id, trimmed)
    setIsEditing(false)
  }, [editContent, message.id, message.content, editMessage])

  const handleEditKeyDown = useCallback((e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleEditSave()
    }
    if (e.key === 'Escape') {
      setIsEditing(false)
      setEditContent(message.content || '')
    }
  }, [handleEditSave, message.content])

  const handleDeleteForMe = useCallback(() => {
    deleteMessage(message.id, 'me')
    setShowDeleteDialog(false)
  }, [message.id, deleteMessage])

  const handleDeleteForEveryone = useCallback(() => {
    deleteMessage(message.id, 'everyone')
    setShowDeleteDialog(false)
  }, [message.id, deleteMessage])

  const handleReact = useCallback((emoji: string) => {
    reactToMessage(message.id, emoji)
  }, [message.id, reactToMessage])

  // Check if a user already reacted with a specific emoji
  const userReactedWith = (emoji: string) => {
    const users = message.reactions?.[emoji] || []
    return users.includes(user?.id || '')
  }

  const handleReactionClick = useCallback((emoji: string) => {
    if (userReactedWith(emoji)) {
      // If user already reacted with this emoji, remove it
      reactToMessage(message.id, emoji) // toggle - add again which will switch to it
    } else {
      reactToMessage(message.id, emoji)
    }
  }, [message.id, message.reactions, user?.id, reactToMessage])

  // Deleted message view
  if (message.is_deleted) {
    return (
      <div className={cn('group flex gap-2 px-4', isOwn ? 'flex-row-reverse' : 'flex-row')}>
        {showSender && !isOwn ? (
          <Avatar className="mt-1 size-7 shrink-0">
            <AvatarImage src={message.sender.profile_picture_thumbnail || message.sender.profile_picture || ''} alt={message.sender.name} />
            <AvatarFallback className="text-[10px]">
              {message.sender.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
        ) : (
          <div className="w-7 shrink-0" />
        )}
        <div className={cn('flex max-w-[70%] flex-col', isOwn ? 'items-end' : 'items-start')}>
          <div className={cn('rounded-2xl px-3 py-2 text-sm italic text-muted-foreground', isOwn ? 'bg-primary/10' : 'bg-muted/50')}>
            This message was deleted
          </div>
        </div>
      </div>
    )
  }

  const reactionsEntries = message.reactions ? Object.entries(message.reactions).filter(([, users]) => users.length > 0) : []

  return (
    <div
      className={cn(
        'group relative flex gap-2 px-4',
        isOwn ? 'flex-row-reverse' : 'flex-row',
      )}
    >
      {showSender && !isOwn ? (
        <Avatar className="mt-1 size-7 shrink-0">
          <AvatarImage src={message.sender.profile_picture_thumbnail || message.sender.profile_picture || ''} alt={message.sender.name} />
          <AvatarFallback className="text-[10px]">
            {message.sender.name.charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>
      ) : (
        <div className="w-7 shrink-0" />
      )}

      <div className={cn('flex max-w-[70%] flex-col', isOwn ? 'items-end' : 'items-start')}>
        {showSender && !isOwn && (
          <span className="mb-0.5 text-[11px] font-medium text-muted-foreground">
            {message.sender.name}
          </span>
        )}

        {message.reply_to_id && (
          <div
            className={cn(
              'mb-0.5 max-w-[200px] overflow-hidden rounded-md border-l-2 px-2 py-1 text-xs',
              isOwn ? 'border-primary-foreground/30 bg-primary-foreground/10' : 'border-muted-foreground/30 bg-muted/50',
            )}
          >
            <p className="truncate font-medium text-muted-foreground">Replying to a message</p>
            <p className="truncate text-muted-foreground/70">{message.content || ''}</p>
          </div>
        )}

        <div
          className={cn(
            'relative rounded-2xl px-3 py-2 text-sm',
            isOwn
              ? 'bg-primary text-primary-foreground'
              : 'bg-secondary text-secondary-foreground',
          )}
        >
          {/* Hover actions overlay */}
          {!isEditing && (
            <div className={cn(
              'absolute right-1.5 top-1.5 z-10 flex items-center gap-0.5 rounded-full bg-background/80 p-0.5 shadow-sm backdrop-blur-xs ring-1 ring-foreground/10 transition-opacity',
              showEmojiPicker ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
            )}>
              {onReply && (
                <button
                  onClick={() => onReply(message.id, message.sender.name, message.content || '')}
                  className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  title="Reply"
                >
                  <Reply className="size-3.5" />
                </button>
              )}
              <div className="relative">
                <button
                  ref={reactButtonRef}
                  onClick={() => setShowEmojiPicker((prev) => !prev)}
                  className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                  title="React"
                >
                  <SmilePlus className="size-3.5" />
                </button>
                {showEmojiPicker && (
                  <EmojiPicker
                    onSelect={handleReact}
                    onClose={() => setShowEmojiPicker(false)}
                    triggerRef={reactButtonRef}
                  />
                )}
              </div>
              <button
                onClick={() => setForwardingMessage(message)}
                className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                title="Forward"
              >
                <Forward className="size-3.5" />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger className="flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer">
                  <MoreHorizontal className="size-3.5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" side="top" sideOffset={8}>
                  {isOwn && (
                    <DropdownMenuItem onClick={() => { setIsEditing(true); setEditContent(message.content || '') }}>
                      <Pencil className="size-3.5" />
                      Edit
                    </DropdownMenuItem>
                  )}
                  {message.pinned ? (
                    <DropdownMenuItem onClick={() => unpinMessage(message.id)}>
                      <PinOff className="size-3.5" />
                      Unpin
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem onClick={() => pinMessage(message.id)}>
                      <Pin className="size-3.5" />
                      Pin
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={handleDeleteForMe}>
                    <Trash2 className="size-3.5" />
                    Delete for me
                  </DropdownMenuItem>
                  {isOwn && (
                    <DropdownMenuItem variant="destructive" onClick={() => setShowDeleteDialog(true)}>
                      <Trash2 className="size-3.5" />
                      Delete for everyone
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}

          {/* Forward indicator */}
          {message.is_forwarded && (
            <div className="mb-1 flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider opacity-70">
              <Forward className="size-3" />
              Forwarded
            </div>
          )}

          {/* Edit mode */}
          {isEditing ? (
            <div className="flex flex-col gap-1">
              <textarea
                ref={editRef}
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                onKeyDown={handleEditKeyDown}
                className="min-h-[40px] w-full resize-none rounded-lg border bg-background p-2 text-sm text-foreground outline-none"
                autoFocus
              />
              <div className="flex justify-end gap-1">
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => {
                    setIsEditing(false)
                    setEditContent(message.content || '')
                  }}
                >
                  <X className="size-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={handleEditSave}
                >
                  <Check className="size-3.5" />
                </Button>
              </div>
            </div>
          ) : (
            <>
              {message.media_url ? (
                <MediaMessage
                  mediaUrl={message.media_url}
                  thumbnailUrl={message.media_thumbnail_url || null}
                  messageType={message.message_type}
                  content={message.content}
                  isOwn={isOwn}
                />
              ) : (
                <p className="whitespace-pre-wrap break-words">{message.content}</p>
              )}

              {/* Edited badge */}
              {message.edited_at && (
                <span className="ml-1 text-[10px] opacity-60">(edited)</span>
              )}
            </>
          )}

          <div className={cn('mt-0.5 flex items-center gap-1', isOwn ? 'justify-end' : 'justify-start')}>
            <span
              className={cn(
                'text-[10px] leading-none',
                isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground',
              )}
            >
              {formatMessageTime(message.created_at)}
            </span>
            <MessageStatus
              isOwn={isOwn}
              deliveredAt={message.receipt?.delivered_at}
              readAt={message.receipt?.read_at}
            />
          </div>
        </div>

        {/* Reaction chips */}
        {reactionsEntries.length > 0 && (
          <div className={cn('mt-0.5 flex flex-wrap gap-0.5', isOwn ? 'justify-end' : 'justify-start')}>
            {reactionsEntries.map(([emoji, users]) => (
              <button
                key={emoji}
                onClick={() => handleReactionClick(emoji)}
                onMouseEnter={() => setHoveringReaction(emoji)}
                onMouseLeave={() => setHoveringReaction(null)}
                className={cn(
                  'relative flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-xs transition-colors',
                  userReactedWith(emoji)
                    ? 'border-primary/40 bg-primary/10'
                    : 'border-transparent bg-muted/60 hover:bg-muted',
                )}
              >
                <span className="text-sm">{emoji}</span>
                <span className="text-[10px] font-medium">{users.length}</span>
                {hoveringReaction === emoji && users.length > 0 && (
                  <div className="absolute bottom-full left-1/2 z-50 mb-1 -translate-x-1/2 whitespace-nowrap rounded-md bg-popover px-2 py-1 text-xs shadow-md ring-1 ring-foreground/10">
                    {users.join(', ')}
                  </div>
                )}
              </button>
            ))}
          </div>
        )}

      </div>

      {/* Delete for everyone confirmation dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete message for everyone?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            This will delete the message for all chat participants. This cannot be undone.
          </p>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button variant="destructive" onClick={handleDeleteForEveryone}>
              Delete for everyone
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

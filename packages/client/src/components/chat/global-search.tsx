'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Input } from '@/components/ui/input'
import { useChat } from '@/components/providers/chat-provider'
import { useClickOutside } from '@/hooks/use-click-outside'
import { api } from '@/lib/api'
import { Search, Loader2, X, MessageSquare, Users, Image, ChevronUp, ChevronDown } from 'lucide-react'

interface GlobalSearchUser {
  id: string
  name: string
  username: string
  email: string
  profile_picture: string | null
  profile_picture_thumbnail: string | null
  bio: string
}

interface GlobalSearchMessage {
  id: string
  chat_id: string
  sender_id: string
  message_type: string
  content: string | null
  headline: string | null
  media_url: string | null
  media_thumbnail_url: string | null
  reply_to_id: string | null
  mentions: string[]
  reactions: Record<string, string[]>
  edited_at: string | null
  is_deleted: boolean
  is_forwarded: boolean
  pinned: boolean
  deleted_for_user_ids: string[]
  created_at: string
  sender: {
    id: string
    name: string
    username: string
    profile_picture: string | null
    profile_picture_thumbnail: string | null
  }
}

interface GlobalSearchGroup {
  id: string
  name: string
  photo: string | null
  description: string
  owner_id: string
  member_count: number
}

interface GlobalSearchMedia {
  id: string
  chat_id: string
  sender_id: string
  message_type: string
  content: string | null
  media_url: string | null
  media_thumbnail_url: string | null
  created_at: string
}

interface GlobalSearchResult {
  users: GlobalSearchUser[]
  messages: GlobalSearchMessage[]
  groups: GlobalSearchGroup[]
  media: GlobalSearchMedia[]
}

function SectionHeader({ icon, label, count }: { icon: React.ReactNode; label: string; count: number }) {
  if (count === 0) return null
  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground/60">
      {icon}
      {label}
      <span className="ml-auto text-muted-foreground/40">{count}</span>
    </div>
  )
}

function HighlightedText({ text }: { text: string }) {
  const parts = text.split(/(<mark>|<\/mark>)/g)
  let inMark = false
  const elements: React.ReactNode[] = []
  for (const part of parts) {
    if (part === '<mark>') {
      inMark = true
    } else if (part === '</mark>') {
      inMark = false
    } else {
      elements.push(
        inMark ? <mark key={elements.length} className="rounded bg-yellow-400/30 px-0.5 text-foreground">{part}</mark> : part,
      )
    }
  }
  return <>{elements}</>
}

export function GlobalSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<GlobalSearchResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { chats, selectChat } = useChat()

  useClickOutside(dropdownRef, () => {
    setIsOpen(false)
  })

  const totalCount = results
    ? results.users.length + results.messages.length + results.groups.length + results.media.length
    : 0

  const search = useCallback(async (q: string) => {
    if (q.length < 1) {
      setResults(null)
      setIsOpen(false)
      return
    }

    setLoading(true)
    try {
      const data: GlobalSearchResult = await api.get(`/api/search?q=${encodeURIComponent(q)}`)
      setResults(data)
      setIsOpen(true)
      setSelectedIndex(0)
    } catch {
      setResults(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => search(query), 300)
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
    }
  }, [query, search])

  function getChatName(chatId: string): string {
    const chat = chats.find((c) => c.id === chatId)
    if (!chat) return 'Chat'
    if (chat.chat_type === 'group') return chat.other_user?.name || 'Group'
    return chat.other_user?.name || 'Unknown'
  }

  function handleResultClick(item: { type: string; data: any }) {
    setIsOpen(false)
    setQuery('')

    switch (item.type) {
      case 'user': {
        const chat = chats.find(
          (c) => c.chat_type === 'direct' && c.other_user?.id === item.data.id,
        )
        if (chat) {
          selectChat(chat.id)
        }
        break
      }
      case 'message':
        selectChat(item.data.chat_id)
        break
      case 'group':
        selectChat(item.data.id)
        break
      case 'media':
        selectChat(item.data.chat_id)
        break
    }
  }

  function getAllItems(): { type: string; data: any }[] {
    if (!results) return []
    const items: { type: string; data: any }[] = []
    for (const u of results.users) items.push({ type: 'user', data: u })
    for (const m of results.messages) items.push({ type: 'message', data: m })
    for (const g of results.groups) items.push({ type: 'group', data: g })
    for (const m of results.media) items.push({ type: 'media', data: m })
    return items
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      setIsOpen(false)
      inputRef.current?.blur()
      return
    }

    if (!isOpen || !results) return

    const items = getAllItems()
    if (items.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => Math.min(prev + 1, items.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => Math.max(prev - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const item = items[selectedIndex]
      if (item) handleResultClick(item)
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          placeholder="Search chats, messages, users..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            if (e.target.value.length > 0 && !isOpen) setIsOpen(true)
          }}
          onFocus={() => {
            if (results && results.users.length + results.messages.length + results.groups.length + results.media.length > 0) {
              setIsOpen(true)
            }
          }}
          onKeyDown={handleKeyDown}
          className="h-8 border-sidebar-border bg-sidebar-accent/50 pl-8 pr-8 text-sm placeholder:text-muted-foreground/60 focus-visible:border-sidebar-ring"
        />
        {query && (
          <button
            onClick={() => {
              setQuery('')
              setResults(null)
              setIsOpen(false)
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {isOpen && (loading || (results && totalCount > 0)) && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-80 overflow-y-auto rounded-lg border bg-popover p-1 shadow-lg">
          {loading ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : results ? (
            <div>
              {results.users.length > 0 ? (
                <>
                  <SectionHeader icon={<Users className="size-3" />} label="Users" count={results.users.length} />
                  {results.users.map((u) => {
                    const globalIndex = getAllItems().findIndex((item) => item.type === 'user' && item.data.id === u.id)
                    return (
                      <button
                        key={u.id}
                        onClick={() => handleResultClick({ type: 'user', data: u })}
                        className={`flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-accent/50 ${
                          selectedIndex === globalIndex ? 'bg-accent' : ''
                        }`}
                      >
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">{u.name}</div>
                          <div className="truncate text-xs text-muted-foreground">@{u.username}</div>
                        </div>
                      </button>
                    )
                  })}
                </>
              ) : null}

              {results.messages.length > 0 ? (
                <>
                  <SectionHeader icon={<MessageSquare className="size-3" />} label="Messages" count={results.messages.length} />
                  {results.messages.map((m) => {
                    const globalIndex = getAllItems().findIndex((item) => item.type === 'message' && item.data.id === m.id)
                    return (
                      <button
                        key={m.id}
                        onClick={() => handleResultClick({ type: 'message', data: m })}
                        className={`flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-accent/50 ${
                          selectedIndex === globalIndex ? 'bg-accent' : ''
                        }`}
                      >
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold">
                          {m.sender.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium">{getChatName(m.chat_id)}</span>
                            <span className="shrink-0 text-xs text-muted-foreground">
                              {new Date(m.created_at).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {m.headline ? (
                              <HighlightedText text={m.headline} />
                            ) : (
                              m.content
                            )}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </>
              ) : null}

              {results.groups.length > 0 ? (
                <>
                  <SectionHeader icon={<Users className="size-3" />} label="Groups" count={results.groups.length} />
                  {results.groups.map((g) => {
                    const globalIndex = getAllItems().findIndex((item) => item.type === 'group' && item.data.id === g.id)
                    return (
                      <button
                        key={g.id}
                        onClick={() => handleResultClick({ type: 'group', data: g })}
                        className={`flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-accent/50 ${
                          selectedIndex === globalIndex ? 'bg-accent' : ''
                        }`}
                      >
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                          {g.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">{g.name}</div>
                          <div className="truncate text-xs text-muted-foreground">{g.member_count} members</div>
                        </div>
                      </button>
                    )
                  })}
                </>
              ) : null}

              {results.media.length > 0 ? (
                <>
                  <SectionHeader icon={<Image className="size-3" />} label="Media" count={results.media.length} />
                  {results.media.map((m) => {
                    const globalIndex = getAllItems().findIndex((item) => item.type === 'media' && item.data.id === m.id)
                    return (
                      <button
                        key={m.id}
                        onClick={() => handleResultClick({ type: 'media', data: m })}
                        className={`flex w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-accent/50 ${
                          selectedIndex === globalIndex ? 'bg-accent' : ''
                        }`}
                      >
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted">
                          <Image className="size-4 text-muted-foreground" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium">{getChatName(m.chat_id)}</div>
                          <div className="truncate text-xs text-muted-foreground">
                            {m.content || m.message_type}
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}

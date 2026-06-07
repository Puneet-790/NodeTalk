'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import { Search, X, ChevronUp, ChevronDown, Loader2 } from 'lucide-react'
import type { ChatMessage } from '@/lib/chat-store'

interface ChatSearchProps {
  chatId: string
  onSelectResult: (messageId: string) => void
  onClose: () => void
}

interface SearchResultMessage {
  id: string
  chat_id: string
  sender_id: string
  message_type: string
  content: string | null
  headline: string | null
  created_at: string
  sender: {
    id: string
    name: string
    username: string
    profile_picture: string | null
    profile_picture_thumbnail: string | null
  }
}

export function ChatSearch({ chatId, onSelectResult, onClose }: ChatSearchProps) {
  const [query, setQuery] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [results, setResults] = useState<SearchResultMessage[]>([])
  const [loading, setLoading] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const search = useCallback(async (q: string) => {
    if (q.length < 1) {
      setResults([])
      return
    }

    setLoading(true)
    try {
      const params = new URLSearchParams({ q })
      if (dateFrom) params.set('from', dateFrom)
      if (dateTo) params.set('to', dateTo)

      const data: SearchResultMessage[] = await api.get(`/api/chats/${chatId}/search?${params.toString()}`)
      setResults(data)
      setCurrentIndex(0)
    } catch {
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [chatId, dateFrom, dateTo])

  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current)
    debounceTimer.current = setTimeout(() => search(query), 300)
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
    }
  }, [query, search])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  function handlePrev() {
    setCurrentIndex((prev) => Math.max(0, prev - 1))
  }

  function handleNext() {
    setCurrentIndex((prev) => Math.min(results.length - 1, prev + 1))
  }

  function handleSelect(index: number) {
    const msg = results[index]
    if (msg) {
      onSelectResult(msg.id)
    }
  }

  return (
    <div className="border-b bg-background px-4 py-2">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={inputRef}
            placeholder="Search messages..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-8 border-border bg-muted/50 pl-8 pr-8 text-sm"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        {results.length > 0 && (
          <div className="flex items-center gap-1 text-xs text-muted-foreground whitespace-nowrap">
            <span>
              {results.length > 0 ? currentIndex + 1 : 0} of {results.length} matches
            </span>
            <button
              onClick={handlePrev}
              disabled={currentIndex === 0}
              className="rounded p-1 hover:bg-accent disabled:opacity-30"
            >
              <ChevronUp className="size-3.5" />
            </button>
            <button
              onClick={handleNext}
              disabled={currentIndex >= results.length - 1}
              className="rounded p-1 hover:bg-accent disabled:opacity-30"
            >
              <ChevronDown className="size-3.5" />
            </button>
          </div>
        )}

        <button onClick={onClose} className="rounded p-1 hover:bg-accent">
          <X className="size-4 text-muted-foreground" />
        </button>
      </div>

      <div className="mt-2 flex gap-2">
        <Input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          placeholder="From"
          className="h-7 w-36 border-border bg-muted/50 text-xs"
        />
        <Input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          placeholder="To"
          className="h-7 w-36 border-border bg-muted/50 text-xs"
        />
      </div>

      {loading && query && (
        <div className="flex items-center justify-center py-2">
          <Loader2 className="size-4 animate-spin text-muted-foreground" />
        </div>
      )}

      {results.length > 0 && (
        <div className="mt-2 max-h-40 overflow-y-auto rounded-md border bg-popover">
          {results.map((msg, i) => (
            <button
              key={msg.id}
              onClick={() => handleSelect(i)}
              className={`flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs transition-colors hover:bg-accent/50 ${
                i === currentIndex ? 'bg-accent' : ''
              }`}
            >
              <span className="shrink-0 font-medium text-muted-foreground">
                {msg.sender.name}:
              </span>
              <span className="truncate">
                {msg.headline ? (
                  <HighlightedText text={msg.headline} />
                ) : (
                  msg.content
                )}
              </span>
              <span className="shrink-0 text-muted-foreground/60">
                {new Date(msg.created_at).toLocaleDateString()}
              </span>
            </button>
          ))}
        </div>
      )}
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
        inMark ? <mark key={elements.length} className="rounded bg-yellow-400/30 px-0.5">{part}</mark> : part,
      )
    }
  }
  return <>{elements}</>
}

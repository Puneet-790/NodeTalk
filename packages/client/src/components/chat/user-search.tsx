'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { UserAvatarRow } from './user-avatar-row'
import { api } from '@/lib/api'
import { Search, Loader2, UserPlus, UserCheck, Clock, Shield, X } from 'lucide-react'
import { useClickOutside } from '@/hooks/use-click-outside'

interface SearchUser {
  id: string
  name: string
  username: string
  email: string
  profile_picture: string | null
  profile_picture_thumbnail: string | null
}

type FriendStatus = 'none' | 'friends' | 'pending_sent' | 'pending_received' | 'blocked'

export function UserSearch() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchUser[]>([])
  const [friendStatuses, setFriendStatuses] = useState<Record<string, FriendStatus>>({})
  const [loading, setLoading] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const [sendingIds, setSendingIds] = useState<Set<string>>(new Set())
  const dropdownRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useClickOutside(dropdownRef, () => {
    setIsOpen(false)
  })

  const search = useCallback(async (q: string) => {
    if (q.length < 1) {
      setResults([])
      setFriendStatuses({})
      setIsOpen(false)
      return
    }

    setLoading(true)
    try {
      const users: SearchUser[] = await api.get(`/api/users/search?q=${encodeURIComponent(q)}`)
      setResults(users)
      setIsOpen(true)

      const statuses: Record<string, FriendStatus> = {}
      for (const u of users) {
        try {
          const res = await api.get<{ status: FriendStatus }>(`/api/friends/status/${u.id}`)
          statuses[u.id] = res.status
        } catch {
          statuses[u.id] = 'none'
        }
      }
      setFriendStatuses(statuses)
    } catch {
      setResults([])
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

  async function handleSendRequest(receiverId: string) {
    setSendingIds((prev) => new Set(prev).add(receiverId))
    try {
      await api.post('/api/friends/request', { receiverId })
      setFriendStatuses((prev) => ({ ...prev, [receiverId]: 'pending_sent' }))
    } catch {
    } finally {
      setSendingIds((prev) => {
        const next = new Set(prev)
        next.delete(receiverId)
        return next
      })
    }
  }

  function getActionButton(u: SearchUser) {
    const status = friendStatuses[u.id]
    const isLoading = sendingIds.has(u.id)

    if (isLoading) {
      return (
        <Button variant="ghost" size="icon-sm" disabled>
          <Loader2 className="size-3.5 animate-spin" />
        </Button>
      )
    }

    switch (status) {
      case 'friends':
        return (
          <Button variant="ghost" size="icon-sm" disabled className="text-emerald-500">
            <UserCheck className="size-3.5" />
          </Button>
        )
      case 'pending_sent':
        return (
          <Button variant="ghost" size="icon-sm" disabled className="text-muted-foreground">
            <Clock className="size-3.5" />
          </Button>
        )
      case 'pending_received':
        return (
          <Button variant="ghost" size="icon-sm" disabled className="text-muted-foreground">
            <Clock className="size-3.5" />
          </Button>
        )
      case 'blocked':
        return (
          <Button variant="ghost" size="icon-sm" disabled className="text-destructive">
            <Shield className="size-3.5" />
          </Button>
        )
      default:
        return (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={(e) => {
              e.stopPropagation()
              handleSendRequest(u.id)
            }}
          >
            <UserPlus className="size-3.5" />
          </Button>
        )
    }
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          placeholder="Search users..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            if (e.target.value.length > 0 && !isOpen) setIsOpen(true)
          }}
          onFocus={() => {
            if (results.length > 0 || loading) setIsOpen(true)
          }}
          className="h-8 border-sidebar-border bg-sidebar-accent/50 pl-8 pr-8 text-sm placeholder:text-muted-foreground/60 focus-visible:border-sidebar-ring"
        />
        {query && (
          <button
            onClick={() => {
              setQuery('')
              setResults([])
              setIsOpen(false)
            }}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      {isOpen && (results.length > 0 || loading) && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-lg border bg-popover p-1 shadow-lg">
          {loading ? (
            <div className="flex items-center justify-center py-6">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            results.map((u) => (
              <UserAvatarRow
                key={u.id}
                name={u.name}
                username={u.username}
                avatarUrl={u.profile_picture_thumbnail || u.profile_picture}
                action={getActionButton(u)}
              />
            ))
          )}
        </div>
      )}
    </div>
  )
}

'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/providers/auth-provider'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { TopBar } from '@/components/chat/top-bar'
import { api } from '@/lib/api'
import { Search, Loader2, UserPlus, UserCheck, Clock, Shield, ArrowLeft, X } from 'lucide-react'

interface SearchUser {
  id: string
  name: string
  username: string
  email: string
  profile_picture: string | null
  profile_picture_thumbnail: string | null
}

type FriendStatus = 'none' | 'friends' | 'pending_sent' | 'pending_received' | 'blocked'

export default function SearchPage() {
  const router = useRouter()
  const { user, isLoading: authLoading } = useAuth()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchUser[]>([])
  const [friendStatuses, setFriendStatuses] = useState<Record<string, FriendStatus>>({})
  const [loading, setLoading] = useState(false)
  const [sendingIds, setSendingIds] = useState<Set<string>>(new Set())
  const [searched, setSearched] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const search = useCallback(async (q: string) => {
    if (q.length < 1) {
      setResults([])
      setFriendStatuses({})
      setSearched(false)
      return
    }

    setLoading(true)
    setSearched(true)
    try {
      const users: SearchUser[] = await api.get(`/api/users/search?q=${encodeURIComponent(q)}`)
      setResults(users)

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
        <Button variant="ghost" size="icon-sm" disabled className="cursor-wait">
          <Loader2 className="size-4 animate-spin" />
        </Button>
      )
    }

    switch (status) {
      case 'friends':
        return (
          <Button variant="ghost" size="icon-sm" disabled className="text-emerald-500">
            <UserCheck className="size-4" />
          </Button>
        )
      case 'pending_sent':
        return (
          <Button variant="ghost" size="icon-sm" disabled className="text-amber-500">
            <Clock className="size-4" />
          </Button>
        )
      case 'pending_received':
        return (
          <Button variant="ghost" size="icon-sm" disabled className="text-amber-500">
            <Clock className="size-4" />
          </Button>
        )
      case 'blocked':
        return (
          <Button variant="ghost" size="icon-sm" disabled className="text-destructive">
            <Shield className="size-4" />
          </Button>
        )
      default:
        return (
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 rounded-full border-primary/20 bg-primary/5 text-primary shadow-xs hover:bg-primary/10 hover:text-primary"
            onClick={(e) => {
              e.stopPropagation()
              handleSendRequest(u.id)
            }}
          >
            <UserPlus className="size-3.5" />
            Add
          </Button>
        )
    }
  }

  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (!user) {
    router.push('/login')
    return null
  }

  return (
    <div className="flex h-screen flex-col bg-background">
      <TopBar />
      <main className="flex flex-1 flex-col overflow-hidden">
        <div className="border-b bg-gradient-to-b from-background to-muted/10">
          <div className="mx-auto max-w-2xl px-4 py-8">
            <div className="mb-2 flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => router.push('/')}
                className="shrink-0"
              >
                <ArrowLeft className="size-4" />
              </Button>
              <div>
                <h1 className="text-xl font-semibold tracking-tight">Search People</h1>
                <p className="text-sm text-muted-foreground">
                  Find and connect with other users
                </p>
              </div>
            </div>

            <div className="relative mt-4">
              <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={inputRef}
                placeholder="Search by name, username, or email..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="h-11 border-muted-foreground/20 bg-card pl-10 pr-10 text-base shadow-sm transition-all duration-200 placeholder:text-muted-foreground/50 focus-visible:border-primary/40 focus-visible:ring-4 focus-visible:ring-primary/10"
              />
              {query && (
                <button
                  onClick={() => {
                    setQuery('')
                    setResults([])
                    setSearched(false)
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-2xl px-4 py-6">
            {loading && (
              <div className="flex items-center justify-center py-16">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="size-6 animate-spin text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Searching...</p>
                </div>
              </div>
            )}

            {!loading && searched && query.length > 0 && results.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-muted/50">
                  <Search className="size-6 text-muted-foreground/40" />
                </div>
                <p className="text-lg font-medium">No users found</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try a different search term
                </p>
              </div>
            )}

            {!loading && !searched && (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/5 to-primary/10">
                  <UserPlus className="size-6 text-primary/60" />
                </div>
                <p className="text-lg font-medium">Find people to connect with</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Start typing to search for users
                </p>
              </div>
            )}

            {!loading && results.length > 0 && (
              <div className="space-y-1">
                <p className="px-1 pb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground/60">
                  {results.length} {results.length === 1 ? 'user' : 'users'} found
                </p>
                <div className="rounded-xl border bg-card shadow-xs">
                  {results.map((u, i) => (
                    <div
                      key={u.id}
                      className={`flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/50 ${
                        i < results.length - 1 ? 'border-b' : ''
                      }`}
                    >
                      <Avatar className="size-10 shrink-0 ring-2 ring-background">
                        <AvatarImage src={u.profile_picture_thumbnail || u.profile_picture || undefined} alt={u.name} />
                        <AvatarFallback className="text-sm">{u.name.charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{u.name}</p>
                        <p className="truncate text-xs text-muted-foreground">@{u.username}</p>
                      </div>
                      <div className="shrink-0">{getActionButton(u)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

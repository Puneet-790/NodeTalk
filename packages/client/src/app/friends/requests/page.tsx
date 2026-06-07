'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/providers/auth-provider'
import { TopBar } from '@/components/chat/top-bar'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { Loader2, Check, X, ArrowLeft, UserPlus, Inbox, Send } from 'lucide-react'
import Link from 'next/link'

interface RequestUser {
  id: string
  name: string
  username: string
  profile_picture: string | null
  profile_picture_thumbnail: string | null
}

interface IncomingRequest {
  id: string
  sender_id: string
  sender: RequestUser
  created_at: string
}

interface OutgoingRequest {
  id: string
  receiver_id: string
  receiver: RequestUser
  created_at: string
}

export default function FriendRequestsPage() {
  const router = useRouter()
  const { user, isLoading: authLoading } = useAuth()
  const [incoming, setIncoming] = useState<IncomingRequest[]>([])
  const [outgoing, setOutgoing] = useState<OutgoingRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [processingIds, setProcessingIds] = useState<Set<string>>(new Set())

  async function loadRequests() {
    setLoading(true)
    try {
      const [inc, out] = await Promise.all([
        api.get<IncomingRequest[]>('/api/friends/requests/incoming'),
        api.get<OutgoingRequest[]>('/api/friends/requests/outgoing'),
      ])
      setIncoming(inc)
      setOutgoing(out)
    } catch {
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRequests()
  }, [])

  async function handleAccept(requestId: string) {
    setProcessingIds((prev) => new Set(prev).add(`accept-${requestId}`))
    try {
      await api.post(`/api/friends/accept/${requestId}`)
      setIncoming((prev) => prev.filter((r) => r.id !== requestId))
    } catch {
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev)
        next.delete(`accept-${requestId}`)
        return next
      })
    }
  }

  async function handleReject(requestId: string) {
    setProcessingIds((prev) => new Set(prev).add(`reject-${requestId}`))
    try {
      await api.post(`/api/friends/reject/${requestId}`)
      setIncoming((prev) => prev.filter((r) => r.id !== requestId))
    } catch {
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev)
        next.delete(`reject-${requestId}`)
        return next
      })
    }
  }

  async function handleCancel(requestId: string) {
    setProcessingIds((prev) => new Set(prev).add(`cancel-${requestId}`))
    try {
      await api.delete(`/api/friends/request/${requestId}`)
      setOutgoing((prev) => prev.filter((r) => r.id !== requestId))
    } catch {
    } finally {
      setProcessingIds((prev) => {
        const next = new Set(prev)
        next.delete(`cancel-${requestId}`)
        return next
      })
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
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => router.push('/friends')}
                className="shrink-0"
              >
                <ArrowLeft className="size-4" />
              </Button>
              <div className="flex flex-1 items-center justify-between">
                <div>
                  <h1 className="text-xl font-semibold tracking-tight">Friend Requests</h1>
                  <p className="text-sm text-muted-foreground">
                    {incoming.length} incoming, {outgoing.length} sent
                  </p>
                </div>
                <Link href="/search">
                  <Button variant="outline" size="sm" className="gap-1.5 rounded-full">
                    <UserPlus className="size-3.5" />
                    Find People
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-2xl px-4 py-6">
            {loading && (
              <div className="flex items-center justify-center py-16">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="size-6 animate-spin text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Loading requests...</p>
                </div>
              </div>
            )}

            {!loading && incoming.length === 0 && outgoing.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/5 to-primary/10">
                  <Inbox className="size-6 text-primary/60" />
                </div>
                <p className="text-lg font-medium">No pending requests</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  When someone sends you a friend request, it will appear here
                </p>
                <Link href="/search">
                  <Button className="mt-4 gap-2 rounded-full">
                    <UserPlus className="size-4" />
                    Find People
                  </Button>
                </Link>
              </div>
            )}

            {!loading && incoming.length > 0 && (
              <div className="mb-8">
                <div className="mb-3 flex items-center gap-2">
                  <UserPlus className="size-4 text-muted-foreground" />
                  <h2 className="text-sm font-semibold">Incoming ({incoming.length})</h2>
                </div>
                <div className="rounded-xl border bg-card shadow-xs">
                  {incoming.map((req, i) => (
                    <div
                      key={req.id}
                      className={`flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/50 ${
                        i < incoming.length - 1 ? 'border-b' : ''
                      }`}
                    >
                      <Avatar className="size-10 shrink-0 ring-2 ring-background">
                        <AvatarImage
                          src={req.sender.profile_picture_thumbnail || req.sender.profile_picture || undefined}
                          alt={req.sender.name}
                        />
                        <AvatarFallback className="text-sm">{req.sender.name.charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{req.sender.name}</p>
                        <p className="truncate text-xs text-muted-foreground">@{req.sender.username}</p>
                      </div>
                      <div className="flex shrink-0 gap-1.5">
                        <Button
                          variant="outline"
                          size="icon-sm"
                          onClick={() => handleAccept(req.id)}
                          disabled={processingIds.has(`accept-${req.id}`)}
                          className="rounded-full border-emerald-200 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950"
                        >
                          {processingIds.has(`accept-${req.id}`) ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <Check className="size-3.5" />
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="icon-sm"
                          onClick={() => handleReject(req.id)}
                          disabled={processingIds.has(`reject-${req.id}`)}
                          className="rounded-full border-destructive/20 text-destructive hover:bg-destructive/10"
                        >
                          {processingIds.has(`reject-${req.id}`) ? (
                            <Loader2 className="size-3.5 animate-spin" />
                          ) : (
                            <X className="size-3.5" />
                          )}
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!loading && outgoing.length > 0 && (
              <div>
                <div className="mb-3 flex items-center gap-2">
                  <Send className="size-4 text-muted-foreground" />
                  <h2 className="text-sm font-semibold">Sent ({outgoing.length})</h2>
                </div>
                <div className="rounded-xl border bg-card shadow-xs">
                  {outgoing.map((req, i) => (
                    <div
                      key={req.id}
                      className={`flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/50 ${
                        i < outgoing.length - 1 ? 'border-b' : ''
                      }`}
                    >
                      <Avatar className="size-10 shrink-0 ring-2 ring-background">
                        <AvatarImage
                          src={req.receiver.profile_picture_thumbnail || req.receiver.profile_picture || undefined}
                          alt={req.receiver.name}
                        />
                        <AvatarFallback className="text-sm">{req.receiver.name.charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{req.receiver.name}</p>
                        <p className="truncate text-xs text-muted-foreground">@{req.receiver.username}</p>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancel(req.id)}
                        disabled={processingIds.has(`cancel-${req.id}`)}
                        className="gap-1.5 rounded-full text-muted-foreground"
                      >
                        {processingIds.has(`cancel-${req.id}`) ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <X className="size-3.5" />
                        )}
                        Cancel
                      </Button>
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

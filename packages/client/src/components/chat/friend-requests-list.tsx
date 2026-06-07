'use client'

import { useState, useEffect } from 'react'
import { UserAvatarRow } from './user-avatar-row'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Loader2, Check, X } from 'lucide-react'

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

export function FriendRequestsList() {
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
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

  if (loading) {
    return (
      <div className="flex items-center justify-center py-4">
        <Loader2 className="size-4 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (incoming.length === 0 && outgoing.length === 0) {
    return (
      <p className="px-4 py-3 text-center text-xs text-muted-foreground/60">
        No pending requests
      </p>
    )
  }

  return (
    <div>
      {incoming.length > 0 && (
        <div className="mb-1 px-3 py-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50">
            Incoming ({incoming.length})
          </p>
        </div>
      )}
      {incoming.map((req) => (
        <UserAvatarRow
          key={req.id}
          name={req.sender.name}
          username={req.sender.username}
          avatarUrl={req.sender.profile_picture_thumbnail || req.sender.profile_picture}
          action={
            <div className="flex gap-1">
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={(e) => {
                  e.stopPropagation()
                  handleAccept(req.id)
                }}
                disabled={processingIds.has(`accept-${req.id}`)}
                className="text-emerald-500 hover:text-emerald-600"
              >
                {processingIds.has(`accept-${req.id}`) ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={(e) => {
                  e.stopPropagation()
                  handleReject(req.id)
                }}
                disabled={processingIds.has(`reject-${req.id}`)}
                className="text-destructive hover:text-destructive"
              >
                {processingIds.has(`reject-${req.id}`) ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <X className="size-3.5" />
                )}
              </Button>
            </div>
          }
        />
      ))}

      {outgoing.length > 0 && (
        <div className="mb-1 mt-2 px-3 py-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/50">
            Sent ({outgoing.length})
          </p>
        </div>
      )}
      {outgoing.map((req) => (
        <UserAvatarRow
          key={req.id}
          name={req.receiver.name}
          username={req.receiver.username}
          avatarUrl={req.receiver.profile_picture_thumbnail || req.receiver.profile_picture}
          action={
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={(e) => {
                e.stopPropagation()
                handleCancel(req.id)
              }}
              disabled={processingIds.has(`cancel-${req.id}`)}
              className="text-muted-foreground hover:text-foreground"
            >
              {processingIds.has(`cancel-${req.id}`) ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <X className="size-3.5" />
              )}
            </Button>
          }
        />
      ))}
    </div>
  )
}

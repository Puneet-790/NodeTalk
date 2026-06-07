'use client'

import { useState, useEffect } from 'react'
import { UserAvatarRow } from './user-avatar-row'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Loader2, MoreHorizontal, UserMinus, Shield } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'

interface FriendUser {
  id: string
  name: string
  username: string
  profile_picture: string | null
  profile_picture_thumbnail: string | null
  last_seen: string
  friend_since: string
}

export function FriendsList() {
  const [friends, setFriends] = useState<FriendUser[]>([])
  const [loading, setLoading] = useState(true)
  const [confirmAction, setConfirmAction] = useState<{
    type: 'unfriend' | 'block'
    friend: FriendUser
  } | null>(null)
  const [actionLoading, setActionLoading] = useState(false)

  async function loadFriends() {
    setLoading(true)
    try {
      const data = await api.get<FriendUser[]>('/api/friends')
      setFriends(data)
    } catch {
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFriends()
  }, [])

  async function handleUnfriend(friendId: string) {
    setActionLoading(true)
    try {
      await api.delete(`/api/friends/${friendId}`)
      setFriends((prev) => prev.filter((f) => f.id !== friendId))
      setConfirmAction(null)
    } catch {
    } finally {
      setActionLoading(false)
    }
  }

  async function handleBlock(friendId: string) {
    setActionLoading(true)
    try {
      await api.post('/api/friends/block', { blockedId: friendId })
      setFriends((prev) => prev.filter((f) => f.id !== friendId))
      setConfirmAction(null)
    } catch {
    } finally {
      setActionLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-4">
        <Loader2 className="size-4 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (friends.length === 0) {
    return (
      <p className="px-4 py-3 text-center text-xs text-muted-foreground/60">
        No friends yet
      </p>
    )
  }

  return (
    <>
      {friends.map((friend) => (
        <UserAvatarRow
          key={friend.id}
          name={friend.name}
          username={friend.username}
          avatarUrl={friend.profile_picture_thumbnail || friend.profile_picture}
          action={
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" size="icon-sm" />
                }
              >
                <MoreHorizontal className="size-3.5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation()
                    setConfirmAction({ type: 'unfriend', friend })
                  }}
                >
                  <UserMinus className="size-3.5" />
                  Unfriend
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation()
                    setConfirmAction({ type: 'block', friend })
                  }}
                >
                  <Shield className="size-3.5" />
                  Block
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          }
        />
      ))}

      <Dialog
        open={confirmAction !== null}
        onOpenChange={(open) => { if (!open) setConfirmAction(null) }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmAction?.type === 'unfriend' ? 'Unfriend' : 'Block'} {confirmAction?.friend.name}?
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.type === 'unfriend'
                ? `You will be removed from ${confirmAction?.friend.name}'s friends list.`
                : `${confirmAction?.friend.name} will be blocked and removed from your friends list. They won't be able to send you messages or friend requests.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button
              variant={confirmAction?.type === 'block' ? 'destructive' : 'default'}
              onClick={() => {
                if (!confirmAction) return
                if (confirmAction.type === 'unfriend') {
                  handleUnfriend(confirmAction.friend.id)
                } else {
                  handleBlock(confirmAction.friend.id)
                }
              }}
              disabled={actionLoading}
            >
              {actionLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : confirmAction?.type === 'unfriend' ? (
                'Unfriend'
              ) : (
                'Block'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/providers/auth-provider'
import { TopBar } from '@/components/chat/top-bar'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { api } from '@/lib/api'
import {
  Loader2,
  MoreHorizontal,
  UserMinus,
  Shield,
  Users,
  ArrowLeft,
  UserPlus,
  Search,
  UserCheck,
} from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import Link from 'next/link'

interface FriendUser {
  id: string
  name: string
  username: string
  profile_picture: string | null
  profile_picture_thumbnail: string | null
  last_seen: string
  friend_since: string
}

export default function FriendsPage() {
  const router = useRouter()
  const { user, isLoading: authLoading } = useAuth()
  const [friends, setFriends] = useState<FriendUser[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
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

  const filteredFriends = friends.filter(
    (f) =>
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.username.toLowerCase().includes(searchQuery.toLowerCase()),
  )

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
              <div className="flex flex-1 items-center justify-between">
                <div>
                  <h1 className="text-xl font-semibold tracking-tight">Friends</h1>
                  <p className="text-sm text-muted-foreground">
                    {friends.length} {friends.length === 1 ? 'friend' : 'friends'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Link href="/friends/requests">
                    <Button variant="outline" size="sm" className="gap-1.5 rounded-full">
                      <UserPlus className="size-3.5" />
                      Requests
                    </Button>
                  </Link>
                  <Link href="/search">
                    <Button variant="outline" size="sm" className="gap-1.5 rounded-full">
                      <Search className="size-3.5" />
                      Find People
                    </Button>
                  </Link>
                </div>
              </div>
            </div>

            {friends.length > 0 && (
              <div className="relative mt-4">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  placeholder="Search friends..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm shadow-xs transition-all placeholder:text-muted-foreground/50 focus:border-primary/40 focus:ring-4 focus:ring-primary/10 focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-2xl px-4 py-6">
            {loading && (
              <div className="flex items-center justify-center py-16">
                <div className="flex flex-col items-center gap-3">
                  <Loader2 className="size-6 animate-spin text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">Loading friends...</p>
                </div>
              </div>
            )}

            {!loading && friends.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/5 to-primary/10">
                  <Users className="size-6 text-primary/60" />
                </div>
                <p className="text-lg font-medium">No friends yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Find people to connect with
                </p>
                <Link href="/search">
                  <Button className="mt-4 gap-2 rounded-full">
                    <UserPlus className="size-4" />
                    Find People
                  </Button>
                </Link>
              </div>
            )}

            {!loading && filteredFriends.length === 0 && friends.length > 0 && (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-muted/50">
                  <Search className="size-5 text-muted-foreground/40" />
                </div>
                <p className="text-sm text-muted-foreground">No friends match your search</p>
              </div>
            )}

            {!loading && filteredFriends.length > 0 && (
              <div className="rounded-xl border bg-card shadow-xs">
                {filteredFriends.map((friend, i) => (
                  <div
                    key={friend.id}
                    className={`flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/50 ${
                      i < filteredFriends.length - 1 ? 'border-b' : ''
                    }`}
                  >
                    <Avatar className="size-10 shrink-0 ring-2 ring-background">
                      <AvatarImage
                        src={friend.profile_picture_thumbnail || friend.profile_picture || undefined}
                        alt={friend.name}
                      />
                      <AvatarFallback className="text-sm">{friend.name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{friend.name}</p>
                      <p className="truncate text-xs text-muted-foreground">@{friend.username}</p>
                    </div>
                    <div className="shrink-0">
                      <DropdownMenu>
                        <DropdownMenuTrigger
                          render={
                            <Button variant="ghost" size="icon-sm" className="rounded-full" />
                          }
                        >
                          <MoreHorizontal className="size-4" />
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
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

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
    </div>
  )
}

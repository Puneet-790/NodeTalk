'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/providers/auth-provider'
import { TopBar } from '@/components/chat/top-bar'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { Loader2, Shield, ArrowLeft, ShieldOff, UserX } from 'lucide-react'

interface BlockedUser {
  id: string
  name: string
  username: string
  profile_picture: string | null
  profile_picture_thumbnail: string | null
}

export default function BlockedUsersPage() {
  const router = useRouter()
  const { user, isLoading: authLoading } = useAuth()
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[]>([])
  const [loading, setLoading] = useState(true)
  const [unblockingId, setUnblockingId] = useState<string | null>(null)

  async function loadBlocked() {
    setLoading(true)
    try {
      const data = await api.get<BlockedUser[]>('/api/friends/blocked')
      setBlockedUsers(data)
    } catch {
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadBlocked()
  }, [])

  async function handleUnblock(blockedId: string) {
    setUnblockingId(blockedId)
    try {
      await api.delete(`/api/friends/block/${blockedId}`)
      setBlockedUsers((prev) => prev.filter((u) => u.id !== blockedId))
    } catch {
    } finally {
      setUnblockingId(null)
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
              <div>
                <h1 className="text-xl font-semibold tracking-tight">Blocked Users</h1>
                <p className="text-sm text-muted-foreground">
                  {blockedUsers.length} {blockedUsers.length === 1 ? 'user' : 'users'} blocked
                </p>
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
                  <p className="text-sm text-muted-foreground">Loading blocked users...</p>
                </div>
              </div>
            )}

            {!loading && blockedUsers.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16">
                <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500/5 to-emerald-500/10">
                  <ShieldOff className="size-6 text-emerald-500/60" />
                </div>
                <p className="text-lg font-medium">No blocked users</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  When you block someone, they will appear here
                </p>
              </div>
            )}

            {!loading && blockedUsers.length > 0 && (
              <div className="rounded-xl border bg-card shadow-xs">
                {blockedUsers.map((u, i) => (
                  <div
                    key={u.id}
                    className={`flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-muted/50 ${
                      i < blockedUsers.length - 1 ? 'border-b' : ''
                    }`}
                  >
                    <Avatar className="size-10 shrink-0 ring-2 ring-background opacity-60">
                      <AvatarImage
                        src={u.profile_picture_thumbnail || u.profile_picture || undefined}
                        alt={u.name}
                      />
                      <AvatarFallback className="text-sm">{u.name.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-muted-foreground">{u.name}</p>
                      <p className="truncate text-xs text-muted-foreground/60">@{u.username}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleUnblock(u.id)}
                      disabled={unblockingId === u.id}
                      className="gap-1.5 rounded-full"
                    >
                      {unblockingId === u.id ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <ShieldOff className="size-3.5" />
                      )}
                      Unblock
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

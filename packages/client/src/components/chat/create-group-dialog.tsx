'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Badge } from '@/components/ui/badge'
import { api } from '@/lib/api'
import { Loader2, Search, X, ImagePlus, Users, Check, UserPlus } from 'lucide-react'
import { cn } from '@/lib/utils'

interface FriendUser {
  id: string
  name: string
  username: string
  profile_picture: string | null
  profile_picture_thumbnail: string | null
}

interface CreateGroupDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onGroupCreated?: () => void
}

export function CreateGroupDialog({ open, onOpenChange, onGroupCreated }: CreateGroupDialogProps) {
  const [step, setStep] = useState<'setup' | 'members'>('setup')
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [photo, setPhoto] = useState<string | null>(null)
  const [friends, setFriends] = useState<FriendUser[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (open) {
      setStep('setup')
      setName('')
      setDescription('')
      setPhoto(null)
      setSelectedIds(new Set())
      setSearchQuery('')
      setError('')
      loadFriends()
    }
  }, [open])

  const loadFriends = useCallback(async () => {
    setLoading(true)
    try {
      const data = await api.get<FriendUser[]>('/api/friends')
      setFriends(data)
    } catch {
    } finally {
      setLoading(false)
    }
  }, [])

  const toggleMember = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }

  const filteredFriends = searchQuery
    ? friends.filter(
        (f) =>
          f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          f.username.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : friends

  const selectedFriends = friends.filter((f) => selectedIds.has(f.id))

  const handleCreate = async () => {
    if (!name.trim()) {
      setError('Group name is required')
      return
    }

    setCreating(true)
    setError('')

    try {
      await api.post('/api/groups', {
        name: name.trim(),
        description: description.trim(),
        photo,
        memberIds: Array.from(selectedIds),
      })
      onGroupCreated?.()
      onOpenChange(false)
    } catch (err: any) {
      setError(err.message || 'Failed to create group')
    } finally {
      setCreating(false)
    }
  }

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const formData = new FormData()
    formData.append('file', file)
    formData.append('bucket', 'group-photos')

    try {
      const result = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'}/api/media/upload`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${(await import('@/lib/supabase')).createBrowserClient().auth.getSession()}`,
          },
          body: formData,
        },
      ).then((r) => r.json())

      if (result.url) {
        setPhoto(result.url)
      }
    } catch {
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {step === 'setup' ? 'Create Group' : 'Add Members'}
          </DialogTitle>
          <DialogDescription>
            {step === 'setup'
              ? 'Set up your group and add members'
              : `Selected ${selectedIds.size} member${selectedIds.size !== 1 ? 's' : ''}`}
          </DialogDescription>
        </DialogHeader>

        {step === 'setup' ? (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-3">
              <label className="relative cursor-pointer">
                <Avatar className="size-16">
                  {photo ? (
                    <AvatarImage src={photo} alt="" />
                  ) : (
                    <AvatarFallback className="text-lg bg-muted">
                      <ImagePlus className="size-5 text-muted-foreground" />
                    </AvatarFallback>
                  )}
                </Avatar>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoUpload}
                />
                <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground">
                  +
                </span>
              </label>
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground">Group Name *</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter group name"
                className="mt-1"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground">Description (optional)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What's this group about?"
                className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none resize-none"
                rows={2}
              />
            </div>

            {error && <p className="text-xs text-destructive">{error}</p>}

            <DialogFooter className="gap-2 sm:justify-between">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={() => setStep('members')}>
                Next: Add Members
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search friends..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-8 pl-8"
              />
            </div>

            {selectedFriends.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {selectedFriends.map((f) => (
                  <Badge
                    key={f.id}
                    variant="secondary"
                    className="flex items-center gap-1 pr-1"
                  >
                    <span className="text-xs">{f.name}</span>
                    <button
                      onClick={() => toggleMember(f.id)}
                      className="ml-0.5 rounded-full hover:bg-muted-foreground/20"
                    >
                      <X className="size-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}

            <ScrollArea className="max-h-60">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
              ) : filteredFriends.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  {searchQuery ? 'No friends found' : 'No friends to add'}
                </p>
              ) : (
                <div className="space-y-1">
                  {filteredFriends.map((f) => {
                    const isSelected = selectedIds.has(f.id)
                    return (
                      <button
                        key={f.id}
                        onClick={() => toggleMember(f.id)}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-accent',
                          isSelected && 'bg-accent',
                        )}
                      >
                        <Avatar className="size-8">
                          <AvatarImage
                            src={f.profile_picture_thumbnail || f.profile_picture || ''}
                            alt={f.name}
                          />
                          <AvatarFallback className="text-xs">
                            {f.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{f.name}</p>
                          <p className="text-xs text-muted-foreground truncate">@{f.username}</p>
                        </div>
                        <div
                          className={cn(
                            'flex size-5 items-center justify-center rounded-full border transition-colors',
                            isSelected
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-muted-foreground/30',
                          )}
                        >
                          {isSelected && <Check className="size-3" />}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </ScrollArea>

            <DialogFooter className="gap-2 sm:justify-between">
              <Button variant="outline" onClick={() => setStep('setup')}>
                Back
              </Button>
              <Button onClick={handleCreate} disabled={creating || !name.trim()}>
                {creating ? (
                  <>
                    <Loader2 className="mr-1 size-3.5 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Users className="mr-1 size-3.5" />
                    Create Group
                  </>
                )}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

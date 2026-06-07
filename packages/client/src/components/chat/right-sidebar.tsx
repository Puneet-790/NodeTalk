'use client'

import { useState, useEffect, useCallback } from 'react'
import { useSidebar } from '@/components/providers/sidebar-provider'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/ui/separator'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Sheet,
  SheetContent,
} from '@/components/ui/sheet'
import { useAuth } from '@/components/providers/auth-provider'
import { useChat } from '@/components/providers/chat-provider'
import { MediaGallery } from './media-gallery'
import { api } from '@/lib/api'
import {
  X,
  Shield,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Crown,
  Search,
  Loader2,
  LogOut,
  Trash2,
  Pencil,
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface GroupData {
  id: string
  name: string
  photo: string | null
  description: string
  owner_id: string
  created_at: string
  members: GroupMemberData[]
}

interface GroupMemberData {
  id: string
  group_id: string
  user_id: string
  role: 'owner' | 'admin' | 'member'
  joined_at: string
  user?: {
    id: string
    name: string
    username: string
    profile_picture: string | null
    profile_picture_thumbnail: string | null
  }
}

function RoleBadge({ role }: { role: string }) {
  switch (role) {
    case 'owner':
      return (
        <Badge variant="outline" className="gap-1 border-amber-500/30 text-amber-600 text-[10px] px-1.5 py-0">
          <Crown className="size-2.5" />
          Owner
        </Badge>
      )
    case 'admin':
      return (
        <Badge variant="outline" className="gap-1 border-blue-500/30 text-blue-600 text-[10px] px-1.5 py-0">
          <ShieldCheck className="size-2.5" />
          Admin
        </Badge>
      )
    default:
      return (
        <Badge variant="outline" className="text-[10px] px-1.5 py-0 text-muted-foreground">
          Member
        </Badge>
      )
  }
}

function RightSidebarContent() {
  const { user } = useAuth()
  const { activeChatId, chats, refreshChats } = useChat()
  const { closeRightSidebar } = useSidebar()
  const activeChat = chats.find((c) => c.id === activeChatId)
  const otherUser = activeChat?.other_user

  const [directProfile, setDirectProfile] = useState<{ name: string; username: string; email: string; bio: string; profile_picture: string | null; profile_picture_thumbnail: string | null } | null>(null)
  const [directProfileLoading, setDirectProfileLoading] = useState(false)

  useEffect(() => {
    if (!otherUser || activeChat?.chat_type === 'group') {
      setDirectProfile(null)
      return
    }
    setDirectProfileLoading(true)
    api.get<{ name: string; username: string; email: string; bio: string; profile_picture: string | null; profile_picture_thumbnail: string | null }>(`/api/profile/${otherUser.id}`)
      .then(setDirectProfile)
      .catch(() => setDirectProfile(null))
      .finally(() => setDirectProfileLoading(false))
  }, [otherUser?.id, activeChat?.chat_type])

  const [groupData, setGroupData] = useState<GroupData | null>(null)
  const [groupLoading, setGroupLoading] = useState(false)
  const [memberSearch, setMemberSearch] = useState('')
  const [showAddMember, setShowAddMember] = useState(false)
  const [friends, setFriends] = useState<Array<{ id: string; name: string; username: string; profile_picture: string | null; profile_picture_thumbnail: string | null }>>([])
  const [friendsLoading, setFriendsLoading] = useState(false)
  const [selectedNewMembers, setSelectedNewMembers] = useState<Set<string>>(new Set())
  const [addingMembers, setAddingMembers] = useState(false)
  const [confirmAction, setConfirmAction] = useState<{ type: 'remove' | 'leave' | 'delete'; targetId?: string; targetName?: string } | null>(null)
  const [actionLoading, setActionLoading] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editPhoto, setEditPhoto] = useState<string | null>(null)
  const [savingEdit, setSavingEdit] = useState(false)
  const [promotingId, setPromotingId] = useState<string | null>(null)
  const [demotingId, setDemotingId] = useState<string | null>(null)

  const isGroup = activeChat?.chat_type === 'group'
  const myMembership = groupData?.members.find((m) => m.user_id === user?.id)
  const myRole = myMembership?.role
  const isOwner = myRole === 'owner'
  const isAdmin = myRole === 'admin'

  const loadGroup = useCallback(async () => {
    if (!activeChatId || !isGroup) {
      setGroupData(null)
      return
    }
    setGroupLoading(true)
    try {
      const data = await api.get<GroupData>(`/api/groups/${activeChatId}`)
      setGroupData(data)
      setEditName(data.name)
      setEditDescription(data.description)
      setEditPhoto(data.photo)
    } catch {
      setGroupData(null)
    } finally {
      setGroupLoading(false)
    }
  }, [activeChatId, isGroup])

  useEffect(() => {
    loadGroup()
  }, [loadGroup])

  const loadFriends = useCallback(async () => {
    setFriendsLoading(true)
    try {
      const data = await api.get<Array<{ id: string; name: string; username: string; profile_picture: string | null; profile_picture_thumbnail: string | null }>>('/api/friends')
      setFriends(data)
    } catch {
    } finally {
      setFriendsLoading(false)
    }
  }, [])

  const handleRemoveMember = async (targetId: string) => {
    setActionLoading(true)
    try {
      await api.delete(`/api/groups/${activeChatId}/members/${targetId}`)
      await loadGroup()
      setConfirmAction(null)
    } catch {
    } finally {
      setActionLoading(false)
    }
  }

  const handleLeave = async () => {
    setActionLoading(true)
    try {
      await api.post(`/api/groups/${activeChatId}/leave`)
      setConfirmAction(null)
      closeRightSidebar()
      await refreshChats()
    } catch {
    } finally {
      setActionLoading(false)
    }
  }

  const handleDelete = async () => {
    setActionLoading(true)
    try {
      await api.delete(`/api/groups/${activeChatId}`)
      setConfirmAction(null)
      closeRightSidebar()
      await refreshChats()
    } catch {
    } finally {
      setActionLoading(false)
    }
  }

  const handleAddMembers = async () => {
    if (selectedNewMembers.size === 0) return
    setAddingMembers(true)
    try {
      await api.post(`/api/groups/${activeChatId}/members`, {
        memberIds: Array.from(selectedNewMembers),
      })
      setShowAddMember(false)
      setSelectedNewMembers(new Set())
      await loadGroup()
    } catch {
    } finally {
      setAddingMembers(false)
    }
  }

  const handlePromote = async (targetId: string) => {
    setPromotingId(targetId)
    try {
      await api.post(`/api/groups/${activeChatId}/promote/${targetId}`)
      await loadGroup()
    } catch {
    } finally {
      setPromotingId(null)
    }
  }

  const handleDemote = async (targetId: string) => {
    setDemotingId(targetId)
    try {
      await api.post(`/api/groups/${activeChatId}/demote/${targetId}`)
      await loadGroup()
    } catch {
    } finally {
      setDemotingId(null)
    }
  }

  const handleSaveEdit = async () => {
    setSavingEdit(true)
    try {
      await api.put(`/api/groups/${activeChatId}`, {
        name: editName,
        description: editDescription,
        photo: editPhoto,
      })
      setEditing(false)
      await loadGroup()
    } catch {
    } finally {
      setSavingEdit(false)
    }
  }

  const filteredFriends = memberSearch
    ? friends.filter(
        (f) =>
          !groupData?.members.some((m) => m.user_id === f.id) &&
          (f.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
            f.username.toLowerCase().includes(memberSearch.toLowerCase())),
      )
    : friends.filter((f) => !groupData?.members.some((m) => m.user_id === f.id))

  const filteredMembers = memberSearch
    ? groupData?.members.filter(
        (m) =>
          m.user?.name.toLowerCase().includes(memberSearch.toLowerCase()) ||
          m.user?.username.toLowerCase().includes(memberSearch.toLowerCase()),
      ) || []
    : groupData?.members || []

  const sortedMembers = [...filteredMembers].sort((a, b) => {
    const order = { owner: 0, admin: 1, member: 2 }
    return (order[a.role] ?? 3) - (order[b.role] ?? 3)
  })

  if (!activeChatId) return null

  if (isGroup) {
    return (
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h3 className="text-sm font-semibold">Group Info</h3>
          <Button
            variant="ghost"
            size="icon-xs"
            className="lg:hidden"
            onClick={closeRightSidebar}
          >
            <X className="size-4" />
          </Button>
        </div>

        <ScrollArea className="flex-1">
          {groupLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="size-5 animate-spin text-muted-foreground" />
            </div>
          ) : groupData ? (
            <>
              <div className="flex flex-col items-center px-4 py-6">
                <Avatar className="size-20">
                  <AvatarImage src={groupData.photo || ''} alt="" />
                  <AvatarFallback className="text-2xl">
                    {groupData.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <h2 className="mt-3 text-lg font-semibold">{groupData.name}</h2>
                {groupData.description && (
                  <p className="mt-1 text-center text-sm text-muted-foreground">
                    {groupData.description}
                  </p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  {groupData.members.length} member{groupData.members.length !== 1 ? 's' : ''}
                </p>
              </div>

              {(isOwner || isAdmin) && (
                <div className="px-4 pb-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={() => setEditing(true)}
                  >
                    <Pencil className="mr-1 size-3.5" />
                    Edit Group
                  </Button>
                </div>
              )}

              <Separator />

              <div className="px-4 py-4">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Members
                  </h4>
                  {(isOwner || isAdmin) && (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => {
                        setShowAddMember(true)
                        loadFriends()
                      }}
                    >
                      <UserPlus className="size-3.5" />
                    </Button>
                  )}
                </div>

                <div className="relative mb-3">
                  <Search className="absolute left-2 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search members..."
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    className="h-7 pl-7 text-xs"
                  />
                </div>

                <div className="space-y-1">
                  {sortedMembers.map((m) => {
                    const memberUser = m.user || { id: m.user_id, name: 'Unknown', username: 'unknown', profile_picture: null, profile_picture_thumbnail: null }
                    const isMe = m.user_id === user?.id
                    const canManage = (isOwner || isAdmin) && !isMe && m.role !== 'owner'

                    return (
                      <div
                        key={m.id}
                        className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-accent/50"
                      >
                        <Avatar className="size-7">
                          <AvatarImage src={memberUser.profile_picture_thumbnail || memberUser.profile_picture || ''} alt="" />
                          <AvatarFallback className="text-[10px]">
                            {memberUser.name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-medium">
                            {memberUser.name}
                            {isMe && <span className="text-muted-foreground"> (you)</span>}
                          </p>
                        </div>
                        <RoleBadge role={m.role} />
                        {canManage && (
                          <div className="flex items-center gap-0.5">
                            {isOwner && m.role === 'member' && (
                              <button
                                onClick={() => handlePromote(m.user_id)}
                                disabled={promotingId === m.user_id}
                                className="flex size-6 items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-accent"
                                title="Promote to admin"
                              >
                                {promotingId === m.user_id ? (
                                  <Loader2 className="size-3 animate-spin" />
                                ) : (
                                  <Shield className="size-3" />
                                )}
                              </button>
                            )}
                            {isOwner && m.role === 'admin' && (
                              <button
                                onClick={() => handleDemote(m.user_id)}
                                disabled={demotingId === m.user_id}
                                className="flex size-6 items-center justify-center rounded text-muted-foreground hover:text-foreground hover:bg-accent"
                                title="Demote from admin"
                              >
                                {demotingId === m.user_id ? (
                                  <Loader2 className="size-3 animate-spin" />
                                ) : (
                                  <ShieldCheck className="size-3" />
                                )}
                              </button>
                            )}
                            <button
                              onClick={() =>
                                setConfirmAction({
                                  type: 'remove',
                                  targetId: m.user_id,
                                  targetName: memberUser.name,
                                })
                              }
                              className="flex size-6 items-center justify-center rounded text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                              title="Remove member"
                            >
                              <UserMinus className="size-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              <Separator />

              <div className="px-4 py-4">
                <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Shared Media
                </h4>
                <MediaGallery chatId={activeChatId} />
              </div>

              <Separator />

              <div className="space-y-2 px-4 py-4">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-destructive hover:text-destructive"
                  onClick={() => setConfirmAction({ type: 'leave' })}
                >
                  <LogOut className="mr-1 size-3.5" />
                  Leave Group
                </Button>
                {isOwner && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full text-destructive hover:text-destructive"
                    onClick={() => setConfirmAction({ type: 'delete' })}
                  >
                    <Trash2 className="mr-1 size-3.5" />
                    Delete Group
                  </Button>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
              Group not found
            </div>
          )}
        </ScrollArea>

        {/* Edit group dialog */}
        <Dialog open={editing} onOpenChange={setEditing}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Group</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Group Name</label>
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Description</label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="mt-1 w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none resize-none"
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
              <Button onClick={handleSaveEdit} disabled={savingEdit}>
                {savingEdit ? <Loader2 className="mr-1 size-3.5 animate-spin" /> : null}
                Save
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add members dialog */}
        <Dialog open={showAddMember} onOpenChange={setShowAddMember}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader>
              <DialogTitle>Add Members</DialogTitle>
            </DialogHeader>
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search friends..."
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                className="h-8 pl-8"
              />
            </div>
            <ScrollArea className="max-h-60">
              {friendsLoading ? (
                <div className="flex justify-center py-4">
                  <Loader2 className="size-4 animate-spin" />
                </div>
              ) : filteredFriends.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  No friends to add
                </p>
              ) : (
                <div className="space-y-1">
                  {filteredFriends.map((f) => {
                    const isSelected = selectedNewMembers.has(f.id)
                    return (
                      <button
                        key={f.id}
                        onClick={() => {
                          setSelectedNewMembers((prev) => {
                            const next = new Set(prev)
                            if (next.has(f.id)) next.delete(f.id)
                            else next.add(f.id)
                            return next
                          })
                        }}
                        className={cn(
                          'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-accent',
                          isSelected && 'bg-accent',
                        )}
                      >
                        <Avatar className="size-7">
                          <AvatarImage src={f.profile_picture_thumbnail || f.profile_picture || ''} alt="" />
                          <AvatarFallback className="text-[10px]">{f.name.charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">{f.name}</p>
                        </div>
                        <div className={cn(
                          'flex size-4 items-center justify-center rounded-full border transition-colors',
                          isSelected ? 'border-primary bg-primary text-primary-foreground' : 'border-muted-foreground/30',
                        )}>
                          {isSelected && <span className="text-[8px]">✓</span>}
                        </div>
                      </button>
                    )
                  })}
                </div>
              )}
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setShowAddMember(false); setSelectedNewMembers(new Set()) }}>
                Cancel
              </Button>
              <Button onClick={handleAddMembers} disabled={addingMembers || selectedNewMembers.size === 0}>
                {addingMembers ? <Loader2 className="mr-1 size-3.5 animate-spin" /> : null}
                Add ({selectedNewMembers.size})
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Confirmation dialogs */}
        <Dialog open={confirmAction !== null} onOpenChange={(o) => { if (!o) setConfirmAction(null) }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>
                {confirmAction?.type === 'remove' && `Remove ${confirmAction.targetName}?`}
                {confirmAction?.type === 'leave' && 'Leave Group?'}
                {confirmAction?.type === 'delete' && 'Delete Group?'}
              </DialogTitle>
              <DialogDescription>
                {confirmAction?.type === 'remove' && `This will remove ${confirmAction.targetName} from the group.`}
                {confirmAction?.type === 'leave' && 'Are you sure you want to leave this group?'}
                {confirmAction?.type === 'delete' && 'This will permanently delete the group and all messages. This cannot be undone.'}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setConfirmAction(null)}>Cancel</Button>
              <Button
                variant="destructive"
                onClick={() => {
                  if (confirmAction?.type === 'remove') handleRemoveMember(confirmAction.targetId!)
                  else if (confirmAction?.type === 'leave') handleLeave()
                  else if (confirmAction?.type === 'delete') handleDelete()
                }}
                disabled={actionLoading}
              >
                {actionLoading ? <Loader2 className="size-4 animate-spin" /> : 'Confirm'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    )
  }

  // Direct chat info
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h3 className="text-sm font-semibold">Contact Info</h3>
        <Button
          variant="ghost"
          size="icon-xs"
          className="lg:hidden"
          onClick={closeRightSidebar}
        >
          <X className="size-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="flex flex-col items-center px-4 py-6">
          {directProfileLoading ? (
            <Loader2 className="size-5 animate-spin text-muted-foreground" />
          ) : (
            <>
              <Avatar className="size-20">
                <AvatarImage
                  src={directProfile?.profile_picture_thumbnail || directProfile?.profile_picture || otherUser?.profile_picture_thumbnail || otherUser?.profile_picture || ''}
                  alt=""
                />
                <AvatarFallback className="text-2xl">
                  {((directProfile?.name || otherUser?.name)?.charAt(0) || '?').toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <h2 className="mt-3 text-lg font-semibold">
                {directProfile?.name || otherUser?.name || directProfile?.email || otherUser?.email || 'Unknown'}
              </h2>
              {directProfile?.email && (
                <p className="text-sm text-muted-foreground">{directProfile.email}</p>
              )}
            </>
          )}
        </div>

        <div className="px-4 pb-4">
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Bio
          </h4>
          <p className="text-sm text-muted-foreground">
            {directProfile?.bio || 'No bio yet'}
          </p>
        </div>

        <Separator />

        <div className="px-4 py-4">
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Shared Media
          </h4>
          <MediaGallery chatId={activeChatId} />
        </div>

        <Separator />

        <div className="px-4 py-4">
          <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Group Information
          </h4>
          <p className="text-center text-sm text-muted-foreground">
            No group selected
          </p>
        </div>
      </ScrollArea>
    </div>
  )
}

export function RightSidebar() {
  const { isRightSidebarOpen, closeRightSidebar } = useSidebar()

  return (
    <>
      <aside className="hidden w-72 shrink-0 border-l bg-background lg:block">
        <RightSidebarContent />
      </aside>

      <Sheet open={isRightSidebarOpen} onOpenChange={(open) => !open && closeRightSidebar()}>
        <SheetContent side="right" className="w-72 p-0" showCloseButton={false}>
          <RightSidebarContent />
        </SheetContent>
      </Sheet>
    </>
  )
}

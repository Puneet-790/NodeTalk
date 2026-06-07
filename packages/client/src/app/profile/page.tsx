'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/components/providers/auth-provider'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { Calendar, Mail, User, AtSign, FileText, Pencil } from 'lucide-react'
import { api } from '@/lib/api'

interface Profile {
  id: string
  name: string
  username: string
  email: string
  bio: string
  profile_picture: string | null
  profile_picture_thumbnail: string | null
  created_at: string
  last_seen: string
}

export default function ProfilePage() {
  const { user, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (authLoading || !user) return

    async function fetchProfile() {
      try {
        const data = await api.get<Profile>(`/api/profile/${user!.id}`)
        setProfile(data)
      } catch (err: any) {
        setError(err.message || 'Failed to fetch profile')
      } finally {
        setIsLoading(false)
      }
    }

    fetchProfile()
  }, [user, authLoading, router])

  if (authLoading || isLoading) {
    return (
      <main className="flex flex-1 items-center justify-center p-4">
        <Card size="sm" className="w-full max-w-md">
          <CardHeader>
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            <Skeleton className="size-24 rounded-full" />
            <div className="w-full space-y-3">
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
              <Skeleton className="h-5 w-full" />
            </div>
          </CardContent>
        </Card>
      </main>
    )
  }

  if (error || !profile) {
    return (
      <main className="flex flex-1 items-center justify-center p-4">
        <p className="text-destructive">{error || 'Profile not found'}</p>
      </main>
    )
  }

  const initials = profile.name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  const createdDate = new Date(profile.created_at).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card size="sm" className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Your account information</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-5">
          <Avatar className="size-24">
            <AvatarImage src={profile.profile_picture_thumbnail || profile.profile_picture || undefined} alt={profile.name} />
            <AvatarFallback className="text-2xl">{initials}</AvatarFallback>
          </Avatar>

          <div className="w-full space-y-3">
            <div className="flex items-center gap-3">
              <User className="size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Name</p>
                <p className="text-sm font-medium">{profile.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <AtSign className="size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Username</p>
                <p className="text-sm font-medium">@{profile.username}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Mail className="size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="text-sm font-medium">{profile.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <FileText className="size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Bio</p>
                <p className="text-sm">{profile.bio || 'No bio yet'}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Member since</p>
                <p className="text-sm font-medium">{createdDate}</p>
              </div>
            </div>
          </div>
        </CardContent>
        <CardFooter className="justify-end">
          <Link href="/profile/edit">
            <Button variant="outline" size="sm">
              <Pencil className="size-3.5" />
              Edit Profile
            </Button>
          </Link>
        </CardFooter>
      </Card>
    </main>
  )
}

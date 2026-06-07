'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/components/providers/auth-provider'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { ArrowLeft, Upload, Check, X, Loader2 } from 'lucide-react'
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
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

export default function EditProfilePage() {
  const { user, session, isLoading: authLoading } = useAuth()
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [profile, setProfile] = useState<Profile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [bio, setBio] = useState('')
  const [originalUsername, setOriginalUsername] = useState('')

  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null)
  const [usernameChecking, setUsernameChecking] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [pictureFile, setPictureFile] = useState<File | null>(null)
  const [picturePreview, setPicturePreview] = useState<string | null>(null)
  const [pictureUploading, setPictureUploading] = useState(false)
  const [pictureError, setPictureError] = useState('')

  useEffect(() => {
    if (authLoading || !user) return

    async function fetchProfile() {
      try {
        const data = await api.get<Profile>(`/api/profile/${user!.id}`)
        setProfile(data)
        setName(data.name)
        setUsername(data.username)
        setOriginalUsername(data.username)
        setBio(data.bio || '')
      } catch (err: any) {
        setError(err.message || 'Failed to fetch profile')
      } finally {
        setIsLoading(false)
      }
    }

    fetchProfile()
  }, [user, authLoading, router])

  const debouncedCheck = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const checkUsername = useCallback(
    (value: string) => {
      if (debouncedCheck.current) clearTimeout(debouncedCheck.current)

      if (!value || value === originalUsername) {
        setUsernameAvailable(null)
        setUsernameChecking(false)
        return
      }

      if (value.length < 3) {
        setUsernameAvailable(null)
        setUsernameChecking(false)
        return
      }

      setUsernameChecking(true)
      debouncedCheck.current = setTimeout(async () => {
        try {
          const data = await api.get<{ available: boolean }>(`/api/profile/username-check?username=${encodeURIComponent(value)}`)
          setUsernameAvailable(data.available)
        } catch {
          setUsernameAvailable(null)
        } finally {
          setUsernameChecking(false)
        }
      }, 500)
    },
    [originalUsername],
  )

  function handleUsernameChange(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '')
    setUsername(value)
    checkUsername(value)
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setPictureError('')

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!allowedTypes.includes(file.type)) {
      setPictureError('Only JPG, PNG, and WEBP files are allowed.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setPictureError('File size must be under 5MB.')
      return
    }

    setPictureFile(file)
    setPicturePreview(URL.createObjectURL(file))
  }

  async function handlePictureUpload() {
    if (!pictureFile) return

    setPictureUploading(true)
    setPictureError('')

    const token = session?.access_token || ''

    const formData = new FormData()
    formData.append('picture', pictureFile)

    try {
      const res = await fetch(`${API_URL}/api/profile/picture`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Upload failed')
      }

      const updatedProfile = await res.json()
      setProfile(updatedProfile)
      setPictureFile(null)
      setPicturePreview(null)
      setSuccess('Profile picture updated!')
    } catch (err: any) {
      setPictureError(err.message)
    } finally {
      setPictureUploading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!name.trim()) {
      setError('Name is required.')
      return
    }

    if (!username.trim()) {
      setError('Username is required.')
      return
    }

    if (username.length < 3) {
      setError('Username must be at least 3 characters.')
      return
    }

    if (usernameAvailable === false) {
      setError('Username is already taken.')
      return
    }

    setSaving(true)

    const token = session?.access_token || ''

    try {
      const res = await fetch(`${API_URL}/api/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim(),
          bio: bio.trim(),
        }),
      })

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || 'Failed to update profile')
      }

      setOriginalUsername(username.trim())
      setSuccess('Profile updated successfully!')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  if (authLoading || isLoading) {
    return (
      <main className="flex flex-1 items-center justify-center p-4">
        <Card size="sm" className="w-full max-w-md">
          <CardHeader>
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-56" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="size-20 rounded-full mx-auto" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-20 w-full" />
          </CardContent>
        </Card>
      </main>
    )
  }

  if (!profile) {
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

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card size="sm" className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Link href="/profile">
              <Button variant="ghost" size="icon-sm">
                <ArrowLeft className="size-4" />
              </Button>
            </Link>
            <div>
              <CardTitle>Edit Profile</CardTitle>
              <CardDescription>Update your personal information</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col items-center gap-3">
              <Avatar className="size-20">
                <AvatarImage
                  src={picturePreview || profile.profile_picture_thumbnail || profile.profile_picture || undefined}
                  alt={name}
                />
                <AvatarFallback className="text-xl">{initials}</AvatarFallback>
              </Avatar>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="size-3.5" />
                  {picturePreview ? 'Change' : 'Upload'}
                </Button>
                {picturePreview && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handlePictureUpload}
                    disabled={pictureUploading}
                  >
                    {pictureUploading ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Check className="size-3.5" />
                    )}
                    Save Picture
                  </Button>
                )}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleFileSelect}
              />
              {pictureError && (
                <p className="text-xs text-destructive">{pictureError}</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="name" className="text-sm font-medium">
                Name
              </label>
              <Input
                id="name"
                type="text"
                placeholder="Your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="username" className="text-sm font-medium">
                Username
              </label>
              <div className="relative">
                <Input
                  id="username"
                  type="text"
                  placeholder="username"
                  value={username}
                  onChange={handleUsernameChange}
                  required
                  minLength={3}
                  className={
                    usernameChecking
                      ? ''
                      : usernameAvailable === true
                        ? 'border-green-500'
                        : usernameAvailable === false
                          ? 'border-destructive'
                          : ''
                  }
                />
                <span className="absolute right-2.5 top-1/2 -translate-y-1/2">
                  {usernameChecking ? (
                    <Loader2 className="size-4 animate-spin text-muted-foreground" />
                  ) : usernameAvailable === true ? (
                    <Check className="size-4 text-green-500" />
                  ) : usernameAvailable === false ? (
                    <X className="size-4 text-destructive" />
                  ) : null}
                </span>
              </div>
              {usernameAvailable === false && (
                <p className="text-xs text-destructive">This username is taken.</p>
              )}
              {usernameAvailable === true && (
                <p className="text-xs text-green-500">Username is available!</p>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="bio" className="text-sm font-medium">
                Bio
              </label>
              <textarea
                id="bio"
                placeholder="Tell us about yourself..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                maxLength={500}
                className="h-20 w-full min-w-0 resize-none rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80"
              />
              <p className="text-xs text-muted-foreground text-right">{bio.length}/500</p>
            </div>

            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}
            {success && (
              <p className="text-sm text-green-500">{success}</p>
            )}

            <div className="flex gap-2">
              <Link href="/profile" className="flex-1">
                <Button type="button" variant="outline" className="w-full">
                  Cancel
                </Button>
              </Link>
              <Button type="submit" disabled={saving} className="flex-1">
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </main>
  )
}

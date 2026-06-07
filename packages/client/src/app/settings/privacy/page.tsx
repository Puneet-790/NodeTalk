'use client'

import { useEffect, useState, useCallback } from 'react'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Shield, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { api } from '@/lib/api'

type PrivacyValue = 'everyone' | 'friends' | 'nobody'

interface PrivacySettings {
  who_can_message: PrivacyValue
  who_can_see_profile_picture: PrivacyValue
  who_can_see_last_seen: PrivacyValue
  who_can_see_online_status: PrivacyValue
  who_can_add_to_groups: PrivacyValue
}

const SETTINGS: {
  key: keyof PrivacySettings
  label: string
  description: string
  confirmNobody?: string
}[] = [
  {
    key: 'who_can_message',
    label: 'Who can message me',
    description: 'Controls who can send you direct messages',
    confirmNobody: 'Switching to "Nobody" means no one can message you directly. Are you sure?',
  },
  {
    key: 'who_can_see_profile_picture',
    label: 'Who can see my profile picture',
    description: 'Controls who can view your profile photo',
  },
  {
    key: 'who_can_see_last_seen',
    label: 'Who can see my last seen',
    description: 'Controls who can see when you were last active',
  },
  {
    key: 'who_can_see_online_status',
    label: 'Who can see my online status',
    description: 'Controls who can see if you are currently online',
  },
  {
    key: 'who_can_add_to_groups',
    label: 'Who can add me to groups',
    description: 'Controls who can add you to group conversations',
  },
]

const OPTIONS: { value: PrivacyValue; label: string }[] = [
  { value: 'everyone', label: 'Everyone' },
  { value: 'friends', label: 'My Friends' },
  { value: 'nobody', label: 'Nobody' },
]

function SegmentedControl({
  value,
  onChange,
  name,
}: {
  value: PrivacyValue
  onChange: (value: PrivacyValue) => void
  name: string
}) {
  return (
    <div className="inline-flex rounded-lg border bg-muted/30 p-0.5" role="radiogroup">
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          role="radio"
          aria-checked={value === opt.value}
          name={name}
          onClick={() => onChange(opt.value)}
          className={cn(
            'rounded-md px-3 py-1.5 text-xs font-medium transition-all',
            value === opt.value
              ? 'bg-background text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

export default function PrivacyPage() {
  const [settings, setSettings] = useState<PrivacySettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)

  useEffect(() => {
    api.get<PrivacySettings>('/api/privacy')
      .then(setSettings)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const handleChange = useCallback(async (key: keyof PrivacySettings, value: PrivacyValue) => {
    const setting = SETTINGS.find((s) => s.key === key)
    if (setting?.confirmNobody && value === 'nobody') {
      const confirmed = window.confirm(setting.confirmNobody)
      if (!confirmed) return
    }

    setSaving(key)
    try {
      await api.put('/api/privacy', { key, value })
      setSettings((prev) => prev ? { ...prev, [key]: value } : prev)
    } catch {
    } finally {
      setSaving(null)
    }
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <Card size="sm" className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="size-5" />
          Privacy Settings
        </CardTitle>
        <CardDescription>
          Control who can see your information and contact you.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {SETTINGS.map((setting, i) => (
            <div key={setting.key}>
              {i > 0 && <Separator className="mb-6" />}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">{setting.label}</p>
                  <p className="text-xs text-muted-foreground">{setting.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  {saving === setting.key && (
                    <Loader2 className="size-3.5 animate-spin text-muted-foreground" />
                  )}
                  <SegmentedControl
                    name={setting.key}
                    value={settings?.[setting.key] || 'everyone'}
                    onChange={(value) => handleChange(setting.key, value)}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

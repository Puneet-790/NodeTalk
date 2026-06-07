'use client'

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { User } from 'lucide-react'

export default function SettingsPage() {
  return (
    <Card size="sm" className="mx-auto max-w-lg">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <User className="size-5" />
          Account Settings
        </CardTitle>
        <CardDescription>
          Manage your account preferences.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          Select a section from the sidebar to adjust your settings.
        </p>
      </CardContent>
    </Card>
  )
}

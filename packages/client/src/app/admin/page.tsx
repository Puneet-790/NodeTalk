'use client'

import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { Users, MessageSquare, Layers, Activity } from 'lucide-react'

interface DashboardStats {
  totalUsers: number
  activeUsers: number
  messagesSent: number
  groupsCreated: number
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get<DashboardStats>('/api/admin/dashboard')
      .then(setStats)
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const cards = [
    {
      label: 'Total Users',
      value: stats?.totalUsers ?? 0,
      icon: Users,
      color: 'text-blue-500',
    },
    {
      label: 'Active Users (24h)',
      value: stats?.activeUsers ?? 0,
      icon: Activity,
      color: 'text-green-500',
    },
    {
      label: 'Messages Sent',
      value: stats?.messagesSent ?? 0,
      icon: MessageSquare,
      color: 'text-purple-500',
    },
    {
      label: 'Groups Created',
      value: stats?.groupsCreated ?? 0,
      icon: Layers,
      color: 'text-orange-500',
    },
  ]

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <Card key={card.label}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                  <Icon className={cn('size-4', card.color)} />
                  {card.label}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <Skeleton className="h-8 w-20" />
                ) : (
                  <p className="text-3xl font-bold">{card.value.toLocaleString()}</p>
                )}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

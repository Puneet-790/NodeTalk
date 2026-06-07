'use client'

import { Check, CheckCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MessageStatusProps {
  isOwn: boolean
  deliveredAt?: string | null
  readAt?: string | null
}

export function MessageStatus({ isOwn, deliveredAt, readAt }: MessageStatusProps) {
  if (!isOwn) return null

  if (readAt) {
    return (
      <CheckCheck className="size-3.5 text-blue-500" />
    )
  }

  if (deliveredAt) {
    return (
      <CheckCheck className="size-3.5 text-muted-foreground/60" />
    )
  }

  return (
    <Check className="size-3.5 text-muted-foreground/40" />
  )
}

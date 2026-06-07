'use client'

import { useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { ChevronDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface SidebarSectionProps {
  title: string
  icon?: ReactNode
  defaultOpen?: boolean
  badge?: number
  children: ReactNode
}

export function SidebarSection({
  title,
  icon,
  defaultOpen = true,
  badge,
  children,
}: SidebarSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)

  return (
    <div className="px-3">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:bg-accent/50"
      >
        <ChevronDown
          className={cn(
            'size-3 transition-transform',
            !isOpen && '-rotate-90',
          )}
        />
        {icon}
        <span>{title}</span>
        {badge !== undefined && badge > 0 && (
          <Badge variant="default" className="ml-auto size-5 rounded-full p-0 text-[10px]">
            {badge}
          </Badge>
        )}
      </button>
      {isOpen && <div className="mt-0.5">{children}</div>}
    </div>
  )
}

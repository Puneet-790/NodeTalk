'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Shield, User, Bell } from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { href: '/settings/privacy', label: 'Privacy', icon: Shield },
  { href: '/settings', label: 'Account', icon: User },
]

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()

  return (
    <main className="flex flex-1">
      <aside className="hidden w-56 shrink-0 border-r bg-muted/30 p-4 md:block">
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>
      </aside>
      <div className="flex-1 overflow-auto p-6">
        {children}
      </div>
    </main>
  )
}

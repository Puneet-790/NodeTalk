'use client'

import { useAuth } from '@/components/providers/auth-provider'
import { TopBar } from '@/components/chat/top-bar'
import { LeftSidebar } from '@/components/chat/left-sidebar'
import { RightSidebar } from '@/components/chat/right-sidebar'
import { ChatWindow } from '@/components/chat/chat-window'
import { useChat } from '@/components/providers/chat-provider'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export default function Home() {
  const { user, isLoading } = useAuth()
  const { activeChatId } = useChat()

  if (isLoading) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </main>
    )
  }

  if (!user) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center">
        <h1 className="text-4xl font-bold">NodeTalk</h1>
        <p className="mt-2 text-muted-foreground">Real-time messaging app</p>
        <div className="mt-6 flex gap-3">
          <Link href="/login">
            <Button variant="outline">Sign In</Button>
          </Link>
          <Link href="/signup">
            <Button>Sign Up</Button>
          </Link>
        </div>
      </main>
    )
  }

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <div className="flex flex-1 overflow-hidden">
        <LeftSidebar />
        <ChatWindow />
        {activeChatId && <RightSidebar />}
      </div>
    </div>
  )
}

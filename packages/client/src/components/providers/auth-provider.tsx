'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { createBrowserClient } from '@/lib/supabase'
import { connectSocket, disconnectSocket } from '@/lib/socket'

type AuthContextValue = {
  user: User | null
  session: Session | null
  isLoading: boolean
  signOut: () => Promise<void>
  refreshSession: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  session: null,
  isLoading: true,
  signOut: async () => {},
  refreshSession: async () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  async function refreshSession() {
    const supabase = createBrowserClient()
    const { data } = await supabase.auth.getSession()
    setSession(data.session)
    setUser(data.session?.user ?? null)
    setIsLoading(false)

    if (data.session?.access_token) {
      connectSocket(data.session.access_token)
    }
  }

  useEffect(() => {
    const supabase = createBrowserClient()

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setUser(data.session?.user ?? null)
      setIsLoading(false)

      if (data.session?.access_token) {
        connectSocket(data.session.access_token)
      }
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
      setUser(newSession?.user ?? null)
      setIsLoading(false)

      if (newSession?.access_token) {
        connectSocket(newSession.access_token)
      } else {
        disconnectSocket()
      }
    })

    return () => {
      subscription.unsubscribe()
      disconnectSocket()
    }
  }, [])

  async function signOut() {
    const supabase = createBrowserClient()
    await supabase.auth.signOut()
    disconnectSocket()
    setUser(null)
    setSession(null)
  }

  return (
    <AuthContext.Provider value={{ user, session, isLoading, signOut, refreshSession }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

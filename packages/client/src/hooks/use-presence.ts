'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { getSocket } from '@/lib/socket'
import type { PresenceUpdatePayload } from '@nodetalk/shared'

type PresenceState = {
  online: boolean
  lastSeen: string | null
}

const presenceStore = new Map<string, PresenceState>()
let presenceListeners = new Set<() => void>()
const defaultPresence: PresenceState = { online: false, lastSeen: null }

function notifyPresenceListeners() {
  const current = presenceListeners
  current.forEach((fn) => fn())
}

function subscribeToPresence(callback: () => void) {
  presenceListeners = new Set(presenceListeners).add(callback)
  return () => {
    const next = new Set(presenceListeners)
    next.delete(callback)
    presenceListeners = next
  }
}

function getPresenceSnapshot(userId: string) {
  return presenceStore.get(userId) ?? defaultPresence
}

let presenceListenerSetup = false

function setupPresenceListener() {
  if (presenceListenerSetup) return
  presenceListenerSetup = true

  const socket = getSocket()
  if (!socket) return

  socket.on('presence:update', (data: PresenceUpdatePayload) => {
    presenceStore.set(data.user_id, {
      online: data.status === 'online',
      lastSeen: data.last_seen,
    })
    notifyPresenceListeners()
  })
}

export function usePresence(userId: string | null) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!userId) return

    const socket = getSocket()
    if (!socket) {
      const check = setInterval(() => {
        if (getSocket()) {
          clearInterval(check)
          setupPresenceListener()
          setReady(true)
        }
      }, 200)
      return () => clearInterval(check)
    }

    setupPresenceListener()
    setReady(true)

    socket.emit('presence:get-status', { user_ids: [userId] }, (statuses) => {
      const status = statuses[userId]
      if (status) {
        presenceStore.set(userId, {
          online: status === 'online',
          lastSeen: null,
        })
        notifyPresenceListeners()
      }
    })
  }, [userId])

  const presence = useSyncExternalStore(
    subscribeToPresence,
    () => (userId ? getPresenceSnapshot(userId) : defaultPresence),
    () => (userId ? getPresenceSnapshot(userId) : defaultPresence),
  )

  if (!userId) return defaultPresence
  return presence
}

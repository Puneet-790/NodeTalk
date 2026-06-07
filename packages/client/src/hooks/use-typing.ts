'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { getSocket } from '@/lib/socket'
import type { TypingUpdatePayload } from '@nodetalk/shared'

export function useTyping(chatId: string | null) {
  const [typingUsers, setTypingUsers] = useState<Map<string, boolean>>(new Map())
  const lastTypingEmit = useRef<Record<string, number>>({})
  const typingTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

  useEffect(() => {
    if (!chatId) return

    const socket = getSocket()
    if (!socket) return

    const handler = (data: TypingUpdatePayload) => {
      if (data.chat_id !== chatId) return

      if (data.is_typing) {
        setTypingUsers((prev) => {
          const next = new Map(prev)
          next.set(data.user_id, true)
          return next
        })

        if (typingTimers.current[data.user_id]) {
          clearTimeout(typingTimers.current[data.user_id])
        }

        typingTimers.current[data.user_id] = setTimeout(() => {
          setTypingUsers((prev) => {
            const next = new Map(prev)
            next.delete(data.user_id)
            return next
          })
          delete typingTimers.current[data.user_id]
        }, 4000)
      } else {
        setTypingUsers((prev) => {
          const next = new Map(prev)
          next.delete(data.user_id)
          return next
        })
        if (typingTimers.current[data.user_id]) {
          clearTimeout(typingTimers.current[data.user_id])
          delete typingTimers.current[data.user_id]
        }
      }
    }

    socket.on('typing:update', handler)

    return () => {
      socket.off('typing:update', handler)
      Object.values(typingTimers.current).forEach(clearTimeout)
      typingTimers.current = {}
    }
  }, [chatId])

  const startTyping = useCallback(() => {
    if (!chatId) return
    const socket = getSocket()
    if (!socket) return

    const now = Date.now()
    const last = lastTypingEmit.current[chatId] || 0
    if (now - last < 3000) return
    lastTypingEmit.current[chatId] = now

    socket.emit('typing:start', { chat_id: chatId })
  }, [chatId])

  const stopTyping = useCallback(() => {
    if (!chatId) return
    const socket = getSocket()
    if (!socket) return

    socket.emit('typing:stop', { chat_id: chatId })
  }, [chatId])

  return { typingUsers, startTyping, stopTyping }
}

'use client'

import { createContext, useContext, useState, useCallback, useEffect, useRef, type ReactNode } from 'react'
import type { Notification as NotificationType } from '@nodetalk/shared'
import { api } from '@/lib/api'
import { getSocket } from '@/lib/socket'
import { useAuth } from './auth-provider'
import { showToast } from '@/components/ui/toast'
import { playNotificationSound } from '@/lib/notification-sound'

interface NotificationContextValue {
  notifications: NotificationType[]
  unreadCount: number
  loading: boolean
  markAsRead: (id: string) => Promise<void>
  markAllAsRead: () => Promise<void>
  fetchNotifications: () => Promise<void>
  fetchUnreadCount: () => Promise<void>
}

const NotificationContext = createContext<NotificationContextValue>({
  notifications: [],
  unreadCount: 0,
  loading: false,
  markAsRead: async () => {},
  markAllAsRead: async () => {},
  fetchNotifications: async () => {},
  fetchUnreadCount: async () => {},
})

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [notifications, setNotifications] = useState<NotificationType[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(false)
  const activeChatIdRef = useRef<string | null>(null)

  const fetchNotifications = useCallback(async () => {
    if (!user) return
    setLoading(true)
    try {
      const data = await api.get<NotificationType[]>('/api/notifications?page=1&limit=20')
      setNotifications(data)
    } catch {
    } finally {
      setLoading(false)
    }
  }, [user])

  const fetchUnreadCount = useCallback(async () => {
    if (!user) return
    try {
      const data = await api.get<{ count: number }>('/api/notifications/unread-count')
      setUnreadCount(data.count)
    } catch {
    }
  }, [user])

  useEffect(() => {
    if (user) {
      fetchNotifications()
      fetchUnreadCount()
    }
  }, [user, fetchNotifications, fetchUnreadCount])

  useEffect(() => {
    const socket = getSocket()
    if (!socket) return

    const handleNotification = (data: { notification_id: string; type: string; message: string; data: Record<string, unknown> }) => {
      const newNotif: NotificationType = {
        id: data.notification_id,
        user_id: user?.id || '',
        type: data.type,
        message: data.message,
        data: data.data as Record<string, unknown>,
        is_read: false,
        created_at: new Date().toISOString(),
      }

      setNotifications((prev) => [newNotif, ...prev].slice(0, 20))
      setUnreadCount((prev) => prev + 1)

      const showToastFor = ['new_message', 'friend_request', 'friend_request_accepted', 'group_invite', 'mention']
      if (showToastFor.includes(data.type)) {
        showToast(data.message, data.type, () => {
          if (data.data && data.data.chat_id && typeof data.data.chat_id === 'string') {
            window.dispatchEvent(new CustomEvent('navigate-to-chat', { detail: { chatId: data.data.chat_id } }))
          }
        })

        if (data.type === 'new_message') {
          playNotificationSound()
        }
      }
    }

    socket.on('notification:new', handleNotification)

    return () => {
      socket.off('notification:new', handleNotification)
    }
  }, [user])

  const markAsRead = useCallback(async (id: string) => {
    try {
      await api.post(`/api/notifications/${id}/read`)
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
      )
      setUnreadCount((prev) => Math.max(0, prev - 1))
    } catch {
    }
  }, [])

  const markAllAsRead = useCallback(async () => {
    try {
      await api.post('/api/notifications/read-all')
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
      setUnreadCount(0)
    } catch {
    }
  }, [])

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        markAsRead,
        markAllAsRead,
        fetchNotifications,
        fetchUnreadCount,
      }}
    >
      {children}
    </NotificationContext.Provider>
  )
}

export function useNotifications() {
  return useContext(NotificationContext)
}

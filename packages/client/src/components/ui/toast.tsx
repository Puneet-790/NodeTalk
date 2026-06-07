'use client'

import { useState, useEffect, useCallback, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { X } from 'lucide-react'

interface Toast {
  id: string
  message: string
  type?: string
  onClick?: () => void
}

let addToastFn: ((toast: Omit<Toast, 'id'>) => void) | null = null

export function showToast(message: string, type?: string, onClick?: () => void) {
  addToastFn?.({ message, type, onClick })
}

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: string) => void }) {
  const [visible, setVisible] = useState(false)
  const [removing, setRemoving] = useState(false)

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true))
    const timer = setTimeout(() => {
      setRemoving(true)
      setTimeout(() => onRemove(toast.id), 300)
    }, 4000)
    return () => clearTimeout(timer)
  }, [toast.id, onRemove])

  return (
    <div
      role="alert"
      className={cn(
        'pointer-events-auto flex cursor-pointer items-center gap-2 rounded-lg border bg-popover px-4 py-3 text-sm text-popover-foreground shadow-lg transition-all duration-300',
        visible && !removing ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0',
      )}
      onClick={() => {
        toast.onClick?.()
        setRemoving(true)
        setTimeout(() => onRemove(toast.id), 300)
      }}
    >
      <span className="flex-1">{toast.message}</span>
      <button
        onClick={(e) => {
          e.stopPropagation()
          setRemoving(true)
          setTimeout(() => onRemove(toast.id), 300)
        }}
        className="shrink-0 rounded-md p-0.5 text-muted-foreground hover:text-foreground"
      >
        <X className="size-3.5" />
      </button>
    </div>
  )
}

export function ToastContainer() {
  const [toasts, setToasts] = useState<Toast[]>([])

  const addToast = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
    setToasts((prev) => [...prev, { ...toast, id }])
  }, [])

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  useEffect(() => {
    addToastFn = addToast
    return () => {
      addToastFn = null
    }
  }, [addToast])

  return (
    <div className="pointer-events-none fixed right-4 top-4 z-[100] flex w-80 flex-col gap-2">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
      ))}
    </div>
  )
}

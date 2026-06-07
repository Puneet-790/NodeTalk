'use client'

import { useRef, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useClickOutside } from '@/hooks/use-click-outside'

const EMOJIS = [
  '👍', '❤️', '😂', '😮', '😢', '😡',
  '🎉', '🔥', '💯', '✅', '❌', '⭐',
  '👀', '🙏', '💀', '🤣', '🥺', '😍',
  '🤔', '💪', '🚀', '👎', '😭', '🤯',
  '🥳', '😤', '💩', '✨', '🫡', '🙄',
]

interface EmojiPickerProps {
  onSelect: (emoji: string) => void
  onClose: () => void
  triggerRef: React.RefObject<HTMLButtonElement | null>
}

export function EmojiPicker({ onSelect, onClose, triggerRef }: EmojiPickerProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [style, setStyle] = useState<React.CSSProperties>({})

  useClickOutside(ref, onClose)

  useLayoutEffect(() => {
    if (!triggerRef.current) return

    const btn = triggerRef.current.getBoundingClientRect()
    const pickerWidth = 240
    const pickerHeight = 224
    const spaceAbove = btn.top
    const spaceBelow = window.innerHeight - btn.bottom
    const openUpward = spaceAbove >= pickerHeight || spaceAbove > spaceBelow

    let left = btn.right - pickerWidth
    left = Math.min(left, window.innerWidth - pickerWidth - 8)
    left = Math.max(8, left)

    if (openUpward) {
      setStyle({
        position: 'fixed',
        top: btn.top - pickerHeight - 4,
        left,
      })
    } else {
      setStyle({
        position: 'fixed',
        top: btn.bottom + 4,
        left,
      })
    }
  }, [triggerRef])

  if (typeof window === 'undefined') return null

  return createPortal(
    <div ref={ref} style={style} className="z-50">
      <div className="grid w-[240px] grid-cols-6 gap-1 rounded-xl border bg-popover p-2 shadow-lg">
        {EMOJIS.map((emoji) => (
          <button
            key={emoji}
            onClick={() => {
              onSelect(emoji)
              onClose()
            }}
            className="flex size-8 items-center justify-center rounded-lg text-lg hover:bg-muted transition-colors"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>,
    document.body,
  )
}

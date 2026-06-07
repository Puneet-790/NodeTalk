'use client'

import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api'
import { Lightbox } from './lightbox'
import { cn } from '@/lib/utils'
import { ImageIcon, Film, FileIcon, Loader2 } from 'lucide-react'

interface MediaItem {
  id: string
  chat_id: string
  sender_id: string
  message_type: string
  content: string | null
  media_url: string | null
  media_thumbnail_url: string | null
  created_at: string
}

interface MediaGalleryProps {
  chatId: string | null
}

const TABS = [
  { key: 'all', label: 'All' },
  { key: 'image', label: 'Images' },
  { key: 'video', label: 'Videos' },
  { key: 'document', label: 'Docs' },
  { key: 'audio', label: 'Audio' },
  { key: 'gif', label: 'GIFs' },
] as const

export function MediaGallery({ chatId }: MediaGalleryProps) {
  const [media, setMedia] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('all')
  const [lightboxIndex, setLightboxIndex] = useState(-1)

  const fetchMedia = useCallback(async () => {
    if (!chatId) return
    setLoading(true)
    try {
      const data = await api.get<MediaItem[]>(
        `/api/chats/${chatId}/media${activeTab !== 'all' ? `?type=${activeTab}` : ''}`,
      )
      setMedia(data)
    } catch {
      setMedia([])
    } finally {
      setLoading(false)
    }
  }, [chatId, activeTab])

  useEffect(() => {
    fetchMedia()
  }, [fetchMedia])

  const images = media
    .filter((m) => m.message_type === 'image' || m.message_type === 'gif')
    .map((m) => m.media_url || '')

  if (!chatId) return null

  return (
    <div>
      {/* Filter tabs */}
      <div className="flex flex-wrap gap-1 pb-2">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              'shrink-0 rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
              activeTab === tab.key
                ? 'bg-primary text-primary-foreground'
                : 'bg-muted text-muted-foreground hover:bg-muted/80',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Media grid */}
      {loading ? (
        <div className="flex justify-center py-4">
          <Loader2 className="size-5 animate-spin text-muted-foreground" />
        </div>
      ) : media.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">No media found</p>
      ) : (
        <div className="grid grid-cols-3 gap-1">
          {media.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                if (item.message_type === 'image' || item.message_type === 'gif') {
                  const idx = images.indexOf(item.media_url || '')
                  if (idx >= 0) setLightboxIndex(idx)
                } else if (item.media_url) {
                  window.open(item.media_url, '_blank')
                }
              }}
              className="group relative aspect-square overflow-hidden rounded-md bg-muted"
            >
              {(item.message_type === 'image' || item.message_type === 'gif') && item.media_url ? (
                <div className="relative size-full">
                  <img
                    src={item.media_thumbnail_url || item.media_url}
                    alt=""
                    className="size-full object-cover"
                    loading="lazy"
                  />
                  {item.message_type === 'gif' && (
                    <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1 py-0.5 text-[10px] font-semibold text-white">
                      GIF
                    </span>
                  )}
                </div>
              ) : item.message_type === 'video' ? (
                <div className="relative size-full">
                  {item.media_thumbnail_url ? (
                    <img
                      src={item.media_thumbnail_url}
                      alt=""
                      className="size-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center bg-muted" />
                  )}
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex size-8 items-center justify-center rounded-full bg-black/50">
                      <Film className="size-4 text-white" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex size-full items-center justify-center bg-muted">
                  <FileIcon className="size-6 text-muted-foreground" />
                </div>
              )}
              <div className="absolute inset-0 bg-black/0 transition-colors group-hover:bg-black/10" />
            </button>
          ))}
        </div>
      )}

      {lightboxIndex >= 0 && images.length > 0 && (
        <Lightbox
          images={images}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(-1)}
          onPrev={() => setLightboxIndex((i) => Math.max(0, i - 1))}
          onNext={() => setLightboxIndex((i) => Math.min(images.length - 1, i + 1))}
        />
      )}
    </div>
  )
}

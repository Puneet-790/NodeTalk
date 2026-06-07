'use client'

import { useState } from 'react'
import { FileIcon, FileText, Music, Download, ImageIcon } from 'lucide-react'
import { Lightbox } from './lightbox'
import { cn } from '@/lib/utils'

interface MediaMessageProps {
  mediaUrl: string
  thumbnailUrl: string | null
  messageType: string
  content: string | null
  isOwn: boolean
}

function getFileExtension(url: string): string {
  const parts = url.split('?')[0].split('.')
  return parts.length > 1 ? parts.pop()!.toUpperCase() : 'FILE'
}

function getFileName(url: string): string {
  const parts = url.split('?')[0].split('/')
  return parts[parts.length - 1] || 'File'
}

export function MediaMessage({ mediaUrl, thumbnailUrl, messageType, content, isOwn }: MediaMessageProps) {
  const [lightboxOpen, setLightboxOpen] = useState(false)

  if (messageType === 'sticker') {
    return (
      <div className={cn(isOwn ? 'flex justify-end' : 'flex justify-start')}>
        <img
          src={mediaUrl}
          alt="Sticker"
          className="size-32 object-contain"
        />
      </div>
    )
  }

  if (messageType === 'gif') {
    return (
      <div>
        <div className="relative inline-block">
          <img
            src={mediaUrl}
            alt="GIF"
            className="max-w-[300px] rounded-lg"
            loading="lazy"
          />
          <span className="absolute bottom-1.5 right-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[11px] font-semibold text-white">
            GIF
          </span>
        </div>
        {content && (
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">{content}</p>
        )}
      </div>
    )
  }

  if (messageType === 'image') {
    return (
      <div>
        <button onClick={() => setLightboxOpen(true)} className="block">
          <img
            src={thumbnailUrl || mediaUrl}
            alt=""
            className="max-w-[300px] max-h-[300px] rounded-lg object-cover cursor-pointer hover:opacity-90 transition-opacity"
            loading="lazy"
          />
        </button>
        {content && (
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">{content}</p>
        )}
        {lightboxOpen && (
          <Lightbox
            images={[mediaUrl]}
            currentIndex={0}
            onClose={() => setLightboxOpen(false)}
            onPrev={() => {}}
            onNext={() => {}}
          />
        )}
      </div>
    )
  }

  if (messageType === 'video') {
    return (
      <div>
        <video
          src={mediaUrl}
          controls
          preload="metadata"
          playsInline
          className="max-w-[300px] max-h-[400px] rounded-lg bg-black"
        >
          Your browser does not support the video tag.
        </video>
        {content && (
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">{content}</p>
        )}
      </div>
    )
  }

  if (messageType === 'audio') {
    return (
      <div className="min-w-[260px]">
        <div className="flex items-center gap-3 rounded-lg bg-muted/50 p-3">
          <Music className="size-8 shrink-0 text-muted-foreground" />
          <div className="flex-1 min-w-0">
            <audio src={mediaUrl} controls className="w-full h-9" />
          </div>
        </div>
        {content && (
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">{content}</p>
        )}
      </div>
    )
  }

  if (messageType === 'document') {
    const ext = getFileExtension(mediaUrl)
    return (
      <div className="min-w-[260px]">
        <a
          href={mediaUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-lg bg-muted/50 p-3 hover:bg-muted transition-colors"
        >
          <div className="flex size-10 items-center justify-center rounded bg-background text-xs font-bold text-muted-foreground">
            {ext}
          </div>
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-medium">{getFileName(mediaUrl)}</p>
            <p className="text-xs text-muted-foreground">Click to download</p>
          </div>
          <Download className="size-4 shrink-0 text-muted-foreground" />
        </a>
        {content && (
          <p className="mt-1 whitespace-pre-wrap break-words text-sm">{content}</p>
        )}
      </div>
    )
  }

  return null
}

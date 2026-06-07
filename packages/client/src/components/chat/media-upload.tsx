'use client'

import { useState, useRef, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Paperclip, X, FileIcon, ImageIcon, Film, Music, FileText, FileImage } from 'lucide-react'
import { createBrowserClient } from '@/lib/supabase'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000'

interface SelectedFile {
  id: string
  file: File
  preview: string | null
  progress: number
  uploading: boolean
}

interface MediaUploadProps {
  onSend: (url: string, thumbnailUrl: string | null, mediaType: string) => void
}

const ALLOWED_TYPES = [
  'image/jpeg', 'image/png', 'image/webp',
  'video/mp4', 'video/quicktime',
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'audio/mpeg', 'audio/wav',
  'image/gif',
]

export function MediaUpload({ onSend }: MediaUploadProps) {
  const [files, setFiles] = useState<SelectedFile[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || [])
    const newFiles: SelectedFile[] = selected.map((file) => {
      let preview: string | null = null
      if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
        preview = URL.createObjectURL(file)
      }
      return {
        id: Math.random().toString(36).substring(2),
        file,
        preview,
        progress: 0,
        uploading: false,
      }
    })
    setFiles((prev) => [...prev, ...newFiles])
    if (fileInputRef.current) fileInputRef.current.value = ''
  }, [])

  const removeFile = useCallback((id: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id))
  }, [])

  const getAccessToken = useCallback(async () => {
    const supabase = createBrowserClient()
    const { data } = await supabase.auth.getSession()
    return data.session?.access_token ?? null
  }, [])

  const uploadAndSend = useCallback(async (selectedFile: SelectedFile) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === selectedFile.id ? { ...f, uploading: true, progress: 0 } : f)),
    )

    const formData = new FormData()
    formData.append('file', selectedFile.file)

    const xhr = new XMLHttpRequest()

    xhr.upload.addEventListener('progress', (e) => {
      if (e.lengthComputable) {
        const progress = Math.round((e.loaded / e.total) * 100)
        setFiles((prev) =>
          prev.map((f) => (f.id === selectedFile.id ? { ...f, progress } : f)),
        )
      }
    })

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const data = JSON.parse(xhr.responseText)
        onSend(data.url, data.thumbnailUrl || null, data.mediaType)
        setFiles((prev) => prev.filter((f) => f.id !== selectedFile.id))
      } else {
        setFiles((prev) =>
          prev.map((f) => (f.id === selectedFile.id ? { ...f, uploading: false, progress: 0 } : f)),
        )
      }
    })

    xhr.addEventListener('error', () => {
      setFiles((prev) =>
        prev.map((f) => (f.id === selectedFile.id ? { ...f, uploading: false, progress: 0 } : f)),
      )
    })

    const token = await getAccessToken()
    xhr.open('POST', `${API_URL}/api/media/upload`)
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    xhr.send(formData)
  }, [onSend, getAccessToken])

  const handleSendAll = useCallback(() => {
    for (const f of files) {
      if (!f.uploading) {
        uploadAndSend(f)
      }
    }
  }, [files, uploadAndSend])

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  const getFileIcon = (type: string) => {
    if (type === 'image/gif') return <FileImage className="size-5" />
    if (type.startsWith('image/')) return <ImageIcon className="size-5" />
    if (type.startsWith('video/')) return <Film className="size-5" />
    if (type.startsWith('audio/')) return <Music className="size-5" />
    if (type === 'application/pdf') return <FileText className="size-5" />
    return <FileIcon className="size-5" />
  }

  const getFileTypeLabel = (type: string): string => {
    if (type === 'image/gif') return 'GIF'
    if (type.startsWith('image/')) return 'Image'
    if (type.startsWith('video/')) return 'Video'
    if (type.startsWith('audio/')) return 'Audio'
    if (type === 'application/pdf') return 'PDF'
    if (type.includes('wordprocessingml')) return 'Word'
    if (type.includes('spreadsheetml')) return 'Sheet'
    if (type.includes('presentationml')) return 'Slides'
    return 'File'
  }

  return (
    <>
      {files.length > 0 && (
        <div className="flex flex-wrap gap-2 border-b bg-muted/30 px-4 py-2">
          {files.map((f) => (
            <div
              key={f.id}
              className="relative flex items-center gap-2 rounded-lg border bg-background p-2 pr-8"
            >
              {f.preview && f.file.type.startsWith('image/') ? (
                <img src={f.preview} alt="" className="size-10 rounded object-cover" />
              ) : f.preview && f.file.type.startsWith('video/') ? (
                <video src={f.preview} className="size-10 rounded object-cover" />
              ) : (
                <div className="flex size-10 items-center justify-center rounded bg-muted">
                  {getFileIcon(f.file.type)}
                </div>
              )}
              <div className="min-w-0 max-32">
                <p className="truncate text-xs font-medium">{f.file.name}</p>
                <p className="text-[10px] text-muted-foreground">
                  {getFileTypeLabel(f.file.type)} · {formatSize(f.file.size)}
                </p>
              </div>
              {f.uploading && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 overflow-hidden bg-muted">
                  <div
                    className="h-full bg-primary transition-[width] duration-300 ease-out"
                    style={{ width: `${f.progress}%` }}
                  />
                </div>
              )}
              <button
                onClick={() => removeFile(f.id)}
                className="absolute right-1 top-1 flex size-4 items-center justify-center rounded-full bg-muted hover:bg-muted-foreground/20"
                disabled={f.uploading}
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
          <div className="flex items-center">
            <Button size="sm" onClick={handleSendAll} disabled={files.every((f) => f.uploading)}>
              Send {files.length > 1 ? `(${files.length})` : ''}
            </Button>
          </div>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_TYPES.join(',')}
        multiple
        className="hidden"
        onChange={handleFileSelect}
      />

      <Button
        size="icon"
        variant="ghost"
        onClick={() => fileInputRef.current?.click()}
        className="mb-px shrink-0"
      >
        <Paperclip className="size-4" />
      </Button>
    </>
  )
}

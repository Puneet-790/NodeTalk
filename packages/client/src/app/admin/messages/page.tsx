'use client'

import { useState } from 'react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Search, Clock } from 'lucide-react'

interface MessageEdit {
  id: string
  message_id: string
  old_content: string
  edited_at: string
}

export default function AdminMessages() {
  const [messageId, setMessageId] = useState('')
  const [edits, setEdits] = useState<MessageEdit[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)

  const handleSearch = async () => {
    if (!messageId.trim()) return
    setLoading(true)
    setSearched(true)
    try {
      const result = await api.get<MessageEdit[]>(`/api/admin/messages/${messageId}/edits`)
      setEdits(result)
    } catch {
      setEdits([])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Message Edit History</h1>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-sm font-medium">Enter Message ID</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <Input
              placeholder="Paste a message ID to view its edit history..."
              value={messageId}
              onChange={(e) => setMessageId(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
            <Button onClick={handleSearch} disabled={loading}>
              <Search className="size-4" />
              Search
            </Button>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : searched ? (
        edits.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No edit history found for this message.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {edits.map((edit) => (
              <Card key={edit.id}>
                <CardContent className="py-4">
                  <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                    <Clock className="size-3" />
                    {new Date(edit.edited_at).toLocaleString()}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="mb-1 text-xs font-medium text-muted-foreground">Previous content</p>
                      <p className="text-sm">{edit.old_content || '(empty)'}</p>
                    </div>
                    <div className="rounded-lg bg-muted/50 p-3">
                      <p className="mb-1 text-xs font-medium text-muted-foreground">Current content</p>
                      <p className="text-sm">{/* Current content not stored in edit entry - see message directly */}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Enter a message ID above to view its edit history.
          </CardContent>
        </Card>
      )}
    </div>
  )
}

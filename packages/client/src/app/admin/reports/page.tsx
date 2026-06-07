'use client'

import { useEffect, useState, useCallback } from 'react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { ChevronLeft, ChevronRight, AlertTriangle } from 'lucide-react'

interface ReportUser {
  id: string
  name: string
  username: string
  email: string
  profile_picture: string | null
}

interface Report {
  id: string
  reporter_id: string
  reported_user_id: string
  reason: string
  status: string
  created_at: string
  reporter: ReportUser
  reported: ReportUser
}

export default function AdminReports() {
  const [reports, setReports] = useState<Report[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [confirmAction, setConfirmAction] = useState<{ reportId: string; action: 'resolve' | 'dismiss' | 'ban-user' } | null>(null)

  const limit = 20
  const totalPages = Math.ceil(total / limit)

  const fetchReports = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) })
      const result = await api.get<{ reports: Report[]; total: number }>(`/api/admin/reports?${params}`)
      setReports(result.reports)
      setTotal(result.total)
    } catch {
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => {
    fetchReports()
  }, [fetchReports])

  const handleAction = async () => {
    if (!confirmAction) return
    const { reportId, action } = confirmAction
    try {
      await api.post(`/api/admin/reports/${reportId}/${action}`)
      setConfirmAction(null)
      fetchReports()
    } catch {
    }
  }

  const statusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'outline'> = {
      pending: 'default',
      resolved: 'secondary',
      dismissed: 'outline',
    }
    return <Badge variant={variants[status] || 'default'}>{status}</Badge>
  }

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Reports</h1>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="space-y-2 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Reporter</th>
                    <th className="px-4 py-3 font-medium">Reported User</th>
                    <th className="px-4 py-3 font-medium">Reason</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map((report) => (
                    <tr key={report.id} className="border-b last:border-0">
                      <td className="px-4 py-3">
                        <p className="font-medium">{report.reporter?.name || 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">@{report.reporter?.username || 'unknown'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{report.reported?.name || 'Unknown'}</p>
                        <p className="text-xs text-muted-foreground">@{report.reported?.username || 'unknown'}</p>
                      </td>
                      <td className="max-w-[200px] truncate px-4 py-3 text-muted-foreground">
                        {report.reason}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(report.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">{statusBadge(report.status)}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-1">
                          {report.status === 'pending' && (
                            <>
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => setConfirmAction({ reportId: report.id, action: 'resolve' })}
                              >
                                Resolve
                              </Button>
                              <Button
                                variant="secondary"
                                size="xs"
                                onClick={() => setConfirmAction({ reportId: report.id, action: 'dismiss' })}
                              >
                                Dismiss
                              </Button>
                              <Button
                                variant="destructive"
                                size="xs"
                                onClick={() => setConfirmAction({ reportId: report.id, action: 'ban-user' })}
                              >
                                Ban User
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
        <div className="flex items-center justify-between border-t px-4 py-3">
          <p className="text-sm text-muted-foreground">
            {total} total reports
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="xs"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages || 1}
            </span>
            <Button
              variant="outline"
              size="xs"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      </Card>

      <Dialog open={!!confirmAction} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-5 text-destructive" />
              Confirm {confirmAction?.action === 'ban-user' ? 'Ban User' : confirmAction?.action}
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.action === 'resolve' && 'Mark this report as resolved.'}
              {confirmAction?.action === 'dismiss' && 'Dismiss this report.'}
              {confirmAction?.action === 'ban-user' && 'Ban the reported user and resolve this report.'}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button
              variant={confirmAction?.action === 'dismiss' ? 'secondary' : 'destructive'}
              onClick={handleAction}
            >
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

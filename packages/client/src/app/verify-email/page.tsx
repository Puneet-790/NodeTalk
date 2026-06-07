'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createBrowserClient } from '@/lib/supabase'
import { resendVerificationEmail } from '@/lib/auth'
import { Mail, CheckCircle } from 'lucide-react'

export default function VerifyEmailPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [resending, setResending] = useState(false)
  const [resent, setResent] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const supabase = createBrowserClient()
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user.email_confirmed_at) {
        router.push('/')
      }
      if (session?.user.email) {
        setEmail(session.user.email)
      }
    })
  }, [router])

  async function handleResend() {
    if (!email) {
      setError('No email address found. Please sign up again.')
      return
    }

    setResending(true)
    setError('')
    const { error: resendError } = await resendVerificationEmail(email)
    setResending(false)

    if (resendError) {
      setError(resendError.message)
      return
    }

    setResent(true)
  }

  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card size="sm" className="w-full max-w-sm">
        <CardHeader>
          <div className="flex justify-center mb-2">
            {resent ? (
              <CheckCircle className="h-12 w-12 text-green-500" />
            ) : (
              <Mail className="h-12 w-12 text-primary" />
            )}
          </div>
          <CardTitle className="text-center">Check your email</CardTitle>
          <CardDescription className="text-center">
            {resent
              ? 'Verification email resent! Please check your inbox.'
              : 'We sent a verification link to your email. Click the link to activate your account.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {error && (
            <p className="text-sm text-destructive text-center">{error}</p>
          )}
          <Button
            variant="outline"
            onClick={handleResend}
            disabled={resending || resent}
          >
            {resending ? 'Sending...' : resent ? 'Email Sent' : "Didn't receive? Resend"}
          </Button>
          <p className="text-xs text-center text-muted-foreground">
            Already verified?{' '}
            <button
              type="button"
              onClick={() => router.push('/login')}
              className="font-medium text-foreground hover:underline"
            >
              Sign in
            </button>
          </p>
        </CardContent>
      </Card>
    </main>
  )
}

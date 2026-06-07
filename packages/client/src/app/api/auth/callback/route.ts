import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/'

  if (code) {
    let response = NextResponse.redirect(`${origin}${next}`)

    const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value)
          })
          response = NextResponse.redirect(`${origin}${next}`)
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options)
          })
        },
      },
    })

    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      if (session?.user) {
        const user = session.user
        const { data: existingProfile } = await supabase
          .from('users')
          .select('id')
          .eq('id', user.id)
          .maybeSingle()

        if (!existingProfile) {
          const name = user.user_metadata?.full_name || user.email?.split('@')[0] || 'User'
          const emailPrefix = (user.email || 'user').split('@')[0]
          const sanitized = emailPrefix.toLowerCase().replace(/[^a-z0-9]/g, '') || 'user'
          let username = sanitized

          const { data: existingUsername } = await supabase
            .from('users')
            .select('id')
            .eq('username', username)
            .maybeSingle()

          if (existingUsername) {
            const suffix = Math.random().toString(36).substring(2, 6)
            username = `${sanitized}${suffix}`
          }

          await supabase.from('users').insert({
            id: user.id,
            name,
            username,
            email: user.email || '',
            bio: '',
          })
        }
      }

      return response
    }
  }

  return NextResponse.redirect(`${origin}?error=auth_code_error`)
}

import { createBrowserClient as createBrowserSupabaseClient } from '@supabase/ssr'
import { createServerClient as createServerSupabaseClient } from '@supabase/ssr'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

export function createBrowserClient() {
  return createBrowserSupabaseClient(supabaseUrl, supabaseAnonKey)
}

export function createServerComponentClient(
  getAllCookies: () => { name: string; value: string }[],
  setAllCookies: (
    cookies: { name: string; value: string; options: Record<string, unknown> }[],
  ) => void,
) {
  return createServerSupabaseClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return getAllCookies()
      },
      setAll(cookiesToSet: { name: string; value: string; options: Record<string, unknown> }[]) {
        setAllCookies(cookiesToSet)
      },
    },
  })
}

export function createRouteHandlerClient(cookieString: string) {
  const cookies = cookieString
    ? cookieString.split('; ').filter(Boolean).map((c) => {
        const [name, ...rest] = c.split('=')
        return { name: name?.trim() || '', value: decodeURIComponent(rest.join('=') || '') }
      })
    : []

  return createServerSupabaseClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookies
      },
      setAll() {
      },
    },
  })
}

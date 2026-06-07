import { createBrowserClient } from './supabase'

export async function signUp(email: string, password: string, name: string) {
  const supabase = createBrowserClient()
  return supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
    },
  })
}

export async function signIn(email: string, password: string) {
  const supabase = createBrowserClient()
  return supabase.auth.signInWithPassword({ email, password })
}

export async function signInWithGoogle() {
  const supabase = createBrowserClient()
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/api/auth/callback`,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  })
  return { data, error }
}

export async function signOut() {
  const supabase = createBrowserClient()
  return supabase.auth.signOut()
}

export async function getSession() {
  const supabase = createBrowserClient()
  return supabase.auth.getSession()
}

export async function getUser() {
  const supabase = createBrowserClient()
  return supabase.auth.getUser()
}

export async function sendPasswordResetEmail(email: string) {
  const supabase = createBrowserClient()
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  })
}

export async function resendVerificationEmail(email: string) {
  const supabase = createBrowserClient()
  return supabase.auth.resend({
    type: 'signup',
    email,
  })
}

export function onAuthStateChange(
  callback: (event: string, session: unknown) => void,
) {
  const supabase = createBrowserClient()
  return supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session)
  })
}

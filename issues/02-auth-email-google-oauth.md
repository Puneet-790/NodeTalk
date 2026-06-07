## What to build

Implement user authentication using Supabase Auth. Build signup page (email + password + name + optional profile picture), login page, Google OAuth button, forgot/reset password flow, and email verification gate. Integrate `@supabase/ssr` for Next.js App Router session hydration. Add middleware that checks for an active session and verified email on every request, redirecting unverified users to a verification page and unauthenticated users to login. Wrap Supabase Auth in a deep module (`packages/server/src/auth.ts` and `packages/client/src/lib/auth.ts`) that exposes `signUp`, `signIn`, `signInWithGoogle`, `signOut`, `getSession`, `sendPasswordResetEmail`. Write unit tests for the auth wrapper module that verify correct Supabase API calls.

UI must be polished and responsive: form validation with clear error messages, loading states on submit buttons, mobile-friendly layout, accessible labels.

## Acceptance criteria

- [ ] User can sign up with email + password and full name
- [ ] User receives verification email and cannot access the app until verified
- [ ] User can sign in with Google OAuth (name, email, profile picture auto-fetched)
- [ ] User can log in with email + password
- [ ] User can reset password via email link
- [ ] User can log out
- [ ] "Remember Me" persists session across browser restarts
- [ ] Auth middleware redirects unauthenticated users to /login and unverified users to /verify-email
- [ ] Auth module unit tests pass
- [ ] All pages are responsive and polished (loading states, error states, mobile-friendly)

## Blocked by

- [01-monorepo-scaffold-supabase-setup](./01-monorepo-scaffold-supabase-setup.md)

## Status
Pending

## What to build

Build the admin panel as a protected Next.js route group at `/admin`. This covers the admin middleware, dashboard, user management, reports viewer, system monitoring, and message edit history viewer.

**Middleware**: Next.js middleware checks `is_admin` flag on the user's Supabase profile row. Non-admins get a 404 response (not a redirect — hides the admin panel's existence).

**Dashboard** (`/admin`): Statistics cards showing:
- Total Users (count from `users` table)
- Active Users (users with `last_seen` in the last 24 hours)
- Messages Sent (total count from `messages` table, with trend arrow comparing to previous period)
- Groups Created (total count from `groups` table)

Each card has a small sparkline chart (use a lightweight chart library like recharts or a simple SVG sparkline).

**User Management** (`/admin/users`): Paginated table of all users with columns: name, username, email, profile picture (small thumbnail), status (active/banned/suspended), created date. Actions: Ban (sets `banned_at`), Suspend (sets `suspended_at` + `suspended_until`), Reactivate (clears ban/suspend). Search/filter bar.

**Reports** (`/admin/reports`): Paginated list from `reports` table showing reporter, reported user, reason, timestamp, status (pending/resolved/dismissed). Actions: mark as resolved, dismiss, ban reported user.

**System Monitoring** (`/admin/monitoring`): Server health (Express process: CPU usage, memory usage, uptime via `os` and `process` modules), Storage usage (Supabase Storage bucket sizes via admin API).

**Message Edit History** (`/admin/messages/:id/edits`): Given a message ID (from a report or direct lookup), show all entries from `message_edits` table: timestamp of edit, old content, current content. Simple chronological list with diff highlighting (or just side-by-side old vs new).

Write integration tests: admin middleware blocks non-admin, dashboard queries return correct counts, user ban prevents login (check via auth middleware).

UI must be polished: clean admin dashboard layout with sidebar navigation, responsive tables with sorting, loading skeletons, inline search/filter, confirmation dialogs for destructive actions (ban, suspend).

## Acceptance criteria

- [ ] `/admin` returns 404 for non-admin users (no redirect)
- [ ] Admin user can access `/admin` and see dashboard with 4 stat cards with sparklines
- [ ] Admin can view paginated user list with search/filter
- [ ] Admin can ban, suspend, and reactivate users
- [ ] Banned/suspended users cannot log in or access the app
- [ ] Admin can view reports list with resolve/dismiss/ban actions
- [ ] Admin can view server health (CPU, memory, uptime) and storage usage
- [ ] Admin can look up a message ID and view its full edit history
- [ ] All integration tests pass
- [ ] UI polished: admin sidebar, responsive tables, loading states, confirmation dialogs

## Blocked by

- [01-monorepo-scaffold-supabase-setup](./01-monorepo-scaffold-supabase-setup.md) (needs the app scaffold)
- [08-message-features-edit-delete-reply-forward-pin-react](./08-message-features-edit-delete-reply-forward-pin-react.md) (for message edit history viewer)

## Status
Pending

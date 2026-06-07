## What to build

Scaffold the entire monorepo foundation. Set up npm workspaces with three packages (`client`, `server`, `shared`), configure TypeScript across all packages, install and configure Next.js with Tailwind CSS and ShadCN UI in `packages/client`, and Express + Socket.IO with TypeScript in `packages/server`. Initialize a Supabase project with all database tables (users, friend_requests, friends, chats, chat_participants, messages, message_receipts, message_edits, groups, group_members, blocked_users, notifications, user_privacy, user_settings, reports, sticker_packs) and indexes (messages.chat_id + created_at, messages.content GIN, friend_requests.sender_id + receiver_id, notifications.user_id + is_read). Configure shared TypeScript types package with all database row shapes and Socket.IO event payload interfaces. Set up ESLint and Prettier at the root. Ensure `npm run dev` from root starts both Next.js dev server and Express server concurrently. Verify both servers boot without errors.

## Acceptance criteria

- [ ] Root `package.json` with npm workspaces (`packages/*`) and concurrently script to run both servers
- [ ] `packages/client` boots `next dev` without errors, Tailwind + ShadCN UI renders correctly
- [ ] `packages/server` boots Express + Socket.IO without errors
- [ ] `packages/shared` compiles TypeScript types and is importable by both client and server
- [ ] Supabase project configured locally and all SQL migration files exist in a `supabase/migrations` directory
- [ ] All 16 tables and 4 indexes from the schema are defined in the initial migration
- [ ] Base ESLint + Prettier config at root
- [ ] Both servers can be started with a single `npm run dev`

## Blocked by

None - can start immediately

## Status
Pending

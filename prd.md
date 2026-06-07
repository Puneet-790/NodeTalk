# NodeTalk — Product Requirements Document

## Problem Statement

Users lack a modern, real-time messaging web app that combines WhatsApp's intuitive 1:1 and group chat experience with Telegram's flexibility in permissions, privacy controls, and group management. Existing solutions are either mobile-only, lack granular privacy controls, or require users to trust centralized platforms with their communication data. NodeTalk aims to fill this gap with a web-first, feature-rich chat application built on modern infrastructure.

## Solution

NodeTalk is a full-featured real-time messaging web application accessible from any browser. It provides:

- Secure authentication via email or Google OAuth with mandatory email verification
- 1:1 and group messaging with text, emoji, images, videos, documents, audio, GIFs, and stickers
- Friend management with search, requests, blocking, and granular privacy controls
- Real-time message delivery (sent/delivered/read ticks), typing indicators, and online presence
- Message editing with version history, deletion, forwarding, replies, pinning, and emoji reactions
- Group chats up to 250 members with owner/admin/member role hierarchy
- In-app notifications for messages, friend requests, group invites, and mentions
- Global and per-chat search with date filters
- An admin panel for user management, reports, and system monitoring
- Dark/light theme toggle

## User Stories

### Authentication & Onboarding

1. As a new user, I want to sign up with my email and password, so that I can create an account.
2. As a new user, I want to verify my email via an OTP, so that I can prove I own the email address.
3. As a new user, I want to sign up with Google OAuth, so that I can skip manual registration.
4. As a returning user, I want to log in with my email and password, so that I can access my account.
5. As a returning user, I want to log in with Google, so that I can access my account quickly.
6. As a user, I want the option to "Remember Me" on login, so that I don't have to re-enter credentials.
7. As a user, I want to reset my password via email OTP if I forget it, so that I can regain access.
8. As a user, I want to log out of my account, so that I can secure my session on shared devices.
9. As a user, I should not be able to access the app until my email is verified, so that the system ensures authentic signups.

### Profile Management

10. As a user, I want to set my display name, username, and profile picture during signup, so that others can identify me.
11. As a user, I want to edit my profile (name, username, bio), so that I can keep my information current.
12. As a user, I want to change my profile picture with an upload, so that I can update how I appear to others.
13. As a user, I want to change my password, so that I can maintain account security.
14. As a user, I want to see my own profile with my details, so that I can review my information.

### Friend Management

15. As a user, I want to search for other users by username, email, or phone number, so that I can find people I know.
16. As a user, I want to send a friend request to another user, so that I can connect with them.
17. As a user, I want to cancel a pending friend request I sent, so that I can retract it if I change my mind.
18. As a user, I want to see a list of incoming friend requests, so that I can review who wants to connect.
19. As a user, I want to accept an incoming friend request, so that I can start chatting with that person.
20. As a user, I want to reject an incoming friend request, so that I can decline unwanted connections.
21. As a user, I want to see my friends list with their profile pictures, names, and online status, so that I can quickly find and message them.
22. As a user, I want to unfriend someone, so that I can remove them from my connections.
23. As a user, I want to block another user, so that they cannot send me messages, friend requests, or see my online status.
24. As a user, I want to unblock a user I previously blocked, so that I can restore communication.
25. As a user, I want to search for friends and send/receive friend requests regardless of others' privacy settings, so that the friend system remains open.

### 1:1 Chat

26. As a user, I want to start a direct chat with a friend, so that I can send them messages.
27. As a user, I want to send text messages in real-time, so that I can communicate instantly.
28. As a user, I want to send emoji in messages, so that I can express emotions.
29. As a user, I want to send images, videos, and audio files in chat, so that I can share media.
30. As a user, I want to send documents (PDF, DOCX, XLSX, PPTX) in chat, so that I can share files.
31. As a user, I want to send GIFs in chat, so that I can react playfully.
32. As a user, I want to send stickers from built-in packs, so that I can express myself visually.
33. As a user, I want to see upload progress when sending media, so that I know the file is being sent.
34. As a user, I want to see when my message is sent (single tick), delivered (double tick), and read (blue tick), so that I know its status.
35. As a user, I want to see when the other person is typing, so that I know a reply is coming.
36. As a user, I want to see if my friend is online, offline, or their last seen time, so that I know their availability.
37. As a user, I want to edit a message I sent and see "(edited)" on it, so that I can correct mistakes.
38. As a user, I want to delete a message for myself only, so that I can clean my own view.
39. As a user, I want to delete a message for everyone, so that I can remove something I regret sending.
40. As a user, I want to forward a message to another chat, so that I can share information easily.
41. As a user, I want to reply to a specific message, so that conversations stay organized.
42. As a user, I want to copy a message's text, so that I can paste it elsewhere.
43. As a user, I want to pin a message in a chat, so that important information stays visible.
44. As a user, I want to react to a message with an emoji, so that I can acknowledge it without typing.

### Group Chats

45. As a user, I want to create a group with a name, photo, and description, so that I can start a group conversation.
46. As a user, I want to add friends to a group I own or admin, so that the group grows.
47. As a user, I want to remove members from a group I own or admin, so that I can moderate the group.
48. As a user, I want to promote a member to admin, so that they can help manage the group.
49. As a user, I want to demote an admin back to member, so that I can adjust permissions.
50. As a user, I want to leave a group, so that I stop receiving its messages.
51. As a group owner, I want to delete the group, so that it is permanently removed.
52. As a user, I want to send text, media, files, replies, and reactions in a group, so that I can participate fully.
53. As a user, I want to mention another group member with @username, so that they get notified.
54. As a user, I want to see when someone joins or leaves a group, so that I know group membership changes.
55. As a user, I want the group to have a maximum of 250 members, so that performance stays reliable.

### Homepage & Navigation

56. As a user, I want to land on a chat homepage after login, so that I can immediately see my conversations.
57. As a user, I want a left sidebar showing my recent chats, friends list, groups, friend requests, and blocked users, so that I can navigate easily.
58. As a user, I want to search for users directly from the sidebar, so that I can find people quickly.
59. As a user, I want a main chat area that shows the active chat with full message history, so that I can read and send messages.
60. As a user, I want a right sidebar showing the user's info, shared media, and group details, so that I can access context without leaving the chat.

### Notifications

61. As a user, I want to receive in-app notifications for new messages, so that I don't miss conversations.
62. As a user, I want to receive in-app notifications for friend requests and their acceptance, so that I know about connection changes.
63. As a user, I want to receive in-app notifications for group invites, so that I don't miss group additions.
64. As a user, I want to receive in-app notifications when I'm @mentioned in a group, so that I see relevant messages.
65. As a user, I want to see unread badge counters on chats, so that I know which conversations have new activity.
66. As a user, I want sound alerts for new messages, so that I'm aware even if I'm looking away.

### Search

67. As a user, I want to search globally across all users, messages, groups, and media, so that I can find anything quickly.
68. As a user, I want to search within a specific chat, so that I can find past messages in that conversation.
69. As a user, I want to filter chat message search by date, so that I can narrow down results.

### Privacy & Settings

70. As a user, I want to control who can message me (Everyone / My Friends / Nobody), so that I can prevent unwanted messages.
71. As a user, I want to control who can see my profile picture, so that I can protect my privacy.
72. As a user, I want to control who can see my last seen timestamp, so that I can keep my activity private.
73. As a user, I want to control who can see my online status, so that I can appear offline to certain people.
74. As a user, I want to control who can add me to groups, so that I don't get added to unwanted groups.
75. As a user, I want to toggle between dark and light theme, so that I can use the app comfortably in any lighting.
76. As a user, I want to configure notification preferences (which notifications I receive), so that I'm not overwhelmed.

### Admin Panel

77. As an admin, I want to see a dashboard with total users, active users, messages sent, and groups created, so that I can monitor platform health.
78. As an admin, I want to view a list of all users, so that I can manage them.
79. As an admin, I want to ban a user, so that they cannot access the platform.
80. As an admin, I want to suspend a user, so that I can temporarily restrict access.
81. As an admin, I want to view abuse and spam reports, so that I can moderate the platform.
82. As an admin, I want to see server health and storage usage, so that I can plan capacity.
83. As an admin, I want to view the edit history of any message, so that I can investigate disputes.

## Implementation Decisions

### Architecture

1. **Monorepo with npm workspaces** — a single repository with `packages/client` (Next.js), `packages/server` (Express + Socket.IO), and `packages/shared` (TypeScript types). Shared types eliminate drift between Socket.IO event payloads, database shapes, and API contracts.

2. **Hybrid Next.js + Express** — Next.js App Router serves SSR pages (auth, settings, profile, admin) and REST API routes (profile CRUD, search, admin endpoints). A separate Express server owns all Socket.IO real-time code (messaging, presence, typing, notifications). This avoids Socket.IO's long-lived connections conflicting with Vercel's serverless function model.

3. **Supabase as backend platform** — managed PostgreSQL, Auth (email OTP + Google OAuth + password reset), Storage (media files with thumbnails), and Row-Level Security (future) under one account. The Express server uses the Supabase JS client for DB queries and admin API calls.

### Module Interfaces

4. **Auth Module** — wraps `@supabase/supabase-js` and `@supabase/ssr` for Next.js. Exposes:
   - `signUp(email, password, name)` → `{ user, session }`
   - `signInWithGoogle()` → redirects to OAuth
   - `signIn(email, password)` → `{ user, session }`
   - `signOut()` → void
   - `getSession()` → `Session | null`
   - `sendPasswordResetEmail(email)` → void
   - Next.js middleware that checks session and email verification, redirects unverified users to a verification page.

5. **User Profile Module** — CRUD over the `users` table. Exposes:
   - `getProfile(userId)` → `UserProfile`
   - `updateProfile(userId, fields)` → `UserProfile`
   - `updateProfilePicture(userId, file)` → `{ url, thumbnailUrl }` — uploads to Supabase Storage, generates 200x200 thumbnail via Sharp, stores both URLs.
   - `isUsernameAvailable(username)` → `boolean`
   - On signup (Supabase Auth trigger or first-login hook), creates a row in the `users` table with a generated unique username.

6. **Friend Management Module** — state machine for friend requests:
   - States: `none → pending_sent → friends` or `none → pending_received → friends` or `none → blocked`
   - `searchUsers(query)` → `UserProfile[]`
   - `sendFriendRequest(fromUserId, toUserId)` → `FriendRequest`
   - `cancelFriendRequest(requestId)` → void
   - `acceptFriendRequest(requestId)` → void — also creates a direct `chats` row + `chat_participants` rows for both users
   - `rejectFriendRequest(requestId)` → void
   - `getFriends(userId)` → `UserProfile[]`
   - `unfriend(userId, friendId)` → void
   - `blockUser(blockerId, blockedId)` → void — also removes any friend connection and rejects pending requests
   - `unblockUser(blockerId, blockedId)` → void

7. **Messaging Module** — core message operations on the `messages` + `message_receipts` + `message_edits` tables.
   - `sendMessage(chatId, senderId, type, content, mediaUrl?, replyToId?)` → `Message` — also inserts `message_receipts` rows for all chat participants and emits socket event
   - `editMessage(messageId, newContent)` → `Message` — archives old content to `message_edits`, updates `content` and `edited_at`
   - `deleteForMe(messageId, userId)` → void — marks a `message_receipts.read_at` or adds a user-level deletion marker
   - `deleteForEveryone(messageId)` → void — sets `is_deleted = true`
   - `forwardMessage(messageId, targetChatId)` → `Message`
   - `pinMessage(messageId)` / `unpinMessage(messageId)` → void
   - `reactToMessage(messageId, userId, emoji)` → void — upserts into JSONB `reactions` column
   - `getMessages(chatId, before?, limit?)` → `Message[]` — paginated, includes sender profile

8. **Message Receipts** — separate `message_receipts` table, one row per message per recipient:
   - On message insert via Socket.IO: for each online recipient, set `delivered_at` immediately and emit socket event. For offline recipients, set `delivered_at` when they come online and fetch pending messages.
   - On message read (user scrolls to or taps message): set `read_at` and emit socket event to sender.

9. **Real-Time Gateway (Socket.IO)** — single namespace, room-based:
   - Each user joins a personal room: `user:<userId>`
   - Each chat (direct or group) is a room: `chat:<chatId>`
   - **Events emitted by client:**
     - `message:send` → server persists + broadcasts `message:new` to `chat:<chatId>` + delivers via `user:<recipientId>`
     - `message:read` → server updates receipt + broadcasts to sender
     - `typing:start` / `typing:stop` → server broadcasts to `chat:<chatId>`
     - `presence:online` / `presence:offline` → server broadcasts to all friends
   - **Events emitted by server:**
     - `message:new`, `message:edited`, `message:deleted`, `message:pinned`
     - `typing:update` (userId + isTyping)
     - `presence:update` (userId + status + lastSeen)
     - `receipt:delivered`, `receipt:read`
     - `notification:new`

10. **Group Module** — role enforcement:
    - `createGroup(ownerId, name, photo?, description?, memberIds[])` → `Group`
    - `addMembers(groupId, actorId, newMemberIds)` → void — actor must be owner/admin
    - `removeMember(groupId, actorId, targetId)` → void — actor must be owner/admin, owner cannot be removed
    - `promoteToAdmin(groupId, ownerId, targetId)` → void — only owner
    - `demoteFromAdmin(groupId, ownerId, targetId)` → void — only owner
    - `leaveGroup(groupId, userId)` → void — if owner leaves, transfer ownership or delete group
    - `deleteGroup(groupId, ownerId)` → void — only owner
    - Soft cap of 250 members enforced on add

11. **Media Upload Module** — thin wrapper over Supabase Storage:
    - `uploadFile(bucket, path, file)` → `{ url: string }`
    - `uploadImage(bucket, path, file)` → `{ url: string, thumbnailUrl: string }` — runs Sharp resize to 200x200
    - Validates MIME type against allowed list, enforces max file size (50 MB default)

12. **Notification Module** — CRUD on `notifications` table + real-time push via Socket.IO:
    - `createNotification(userId, type, message)` → inserts row + emits `notification:new` to `user:<userId>` room
    - `markAsRead(notificationId)` → void
    - `getUnreadCount(userId)` → number
    - Notification triggers: friend request received/accepted, new message (if user is offline or app not focused), group invite, @mention

13. **Search Module** — PostgreSQL full-text search:
    - `searchUsers(query, currentUserId)` → `UserProfile[]`
    - `searchMessages(chatId, query, dateFrom?, dateTo?)` → `Message[]`
    - `searchGlobal(query, currentUserId)` → `{ users, messages, groups, media }` — aggregated results with type discriminators
    - Uses Postgres `to_tsvector` / `to_tsquery` on `users.name`, `users.username`, `messages.content`, `groups.name`

14. **Privacy Module** — key-value store in `user_privacy` table:
    - `getPrivacySettings(userId)` → `PrivacySettings`
    - `updatePrivacySetting(userId, key, value)` → void
    - `canMessage(senderId, recipientId)` → `boolean` — checks recipient's `who_can_message` setting
    - `canSeeProfilePicture(viewerId, targetId)` → `boolean`
    - `canSeeLastSeen(viewerId, targetId)` → `boolean`
    - `canSeeOnlineStatus(viewerId, targetId)` → `boolean`
    - `canAddToGroup(inviterId, targetId)` → `boolean`
    - Privacy enforcement is done server-side in the Express APIs and Socket.IO event handlers. The client never directly enforces privacy — it always queries server-authorized data.

15. **Admin Panel Module** — Next.js route group at `/admin` with middleware:
    - Middleware reads `is_admin` flag from Supabase profile; redirects non-admins to 404
    - Dashboard queries aggregate counts from `users`, `messages`, `groups` tables
    - User management: `banUser(userId)`, `suspendUser(userId, duration)`, `listUsers(page, limit)`
    - Reports: `getAbuseReports()`, `getSpamReports()` — read from a `reports` table
    - System monitoring: `getServerHealth()` (Express process metrics), `getStorageUsage()` (Supabase Storage API)
    - Edit history: `getMessageEdits(messageId)` → queries `message_edits` table

16. **Settings Module** — simple:
    - `getSettings(userId)` → `{ theme, notificationPrefs }`
    - `updateSettings(userId, fields)` → void
    - Theme preference stored on `users` table or a `user_settings` table; applied via Tailwind `dark:` class on `<html>` element

### Schema Decisions

17. **Tables** (all in Supabase PostgreSQL):
    - `users` — extends Supabase Auth users with app-specific fields
    - `friend_requests` — tracks request lifecycle
    - `friends` — symmetric friendship pairs
    - `chats` — polymorphic: `chat_type = 'direct' | 'group'`
    - `chat_participants` — membership for both direct and group chats
    - `messages` — single table for all message types, nullable media columns
    - `message_receipts` — per-recipient delivery/read tracking
    - `message_edits` — version history for edited messages
    - `groups` — group metadata
    - `group_members` — role-scoped membership
    - `blocked_users` — block list
    - `notifications` — in-app notification queue
    - `user_privacy` — key-value privacy settings
    - `user_settings` — theme, notification prefs
    - `reports` — abuse/spam reports (admin)
    - `sticker_packs` — seeded built-in sticker metadata

18. **Indexes** on `messages.chat_id + created_at` (chat history pagination), `messages.content` (GIN index for full-text search), `friend_requests.sender_id + receiver_id`, `notifications.user_id + is_read`.

## Testing Decisions

### Testing Philosophy

A good test validates **external behavior, not implementation details**. Each test should:
- Set up the minimal realistic state
- Execute one user-facing action (send a message, accept a friend request, search users)
- Assert on the observable result (message appears in chat history, friend list updates, search returns correct results)
- Mock external services (Supabase Auth, Supabase Storage) but test real database interactions via a test PostgreSQL instance

### Modules to Test

| Module | Test Level | Why |
|---|---|---|
| Friend Management | Unit + Integration | State machine logic (request lifecycle transitions) is error-prone. Encapsulated behind a clean interface — ideal for isolated testing with a real DB. |
| Messaging Module | Unit + Integration | Core domain logic — send, edit, delete, react, receipts. Each operation has clear preconditions and postconditions. |
| Privacy Module | Unit | Purely logic-based — given settings X, does `canMessage(a,b)` return the right boolean? No DB needed, just pure function tests. |
| Media Upload Module | Unit | File validation logic (MIME type check, size check, thumbnail generation). Mock Supabase Storage. |
| Search Module | Integration | Full-text search queries need real Postgres `tsvector` indexes to validate correctness. |
| Real-Time Gateway | Integration | Socket.IO event routing — does a message sent to `chat:<id>` reach all participants? Does a read receipt reach the sender? |

### Prior Art

Since the codebase is greenfield, there is no prior test pattern to follow. The tests should follow standard patterns for their level:
- **Unit tests**: Vitest (already in Next.js/Vite ecosystem), pure functions, no mocks unless crossing an I/O boundary
- **Integration tests**: Vitest + a test PostgreSQL database (via `pg-tmp` or Supabase local CLI), real queries against real tables
- **Socket.IO tests**: `socket.io-client` + `socket.io` in the same process, `exposeStart` pattern to avoid needing a real port

### What Not to Test

- Supabase Auth behavior (it's a third-party service — trust it works)
- UI component rendering (React Testing Library snapshot tests for this kind of app yield low ROI; prefer E2E tests via Playwright for critical paths)
- Exact Tailwind class names or color values

## Out of Scope

- Phone + SMS OTP signup (requires Twilio, deferred)
- Voice / video calls (requires WebRTC infrastructure, listed as future enhancement)
- Screen sharing
- End-to-end encryption (significant engineering effort, deferred)
- Message scheduling
- Stories / Status (like WhatsApp Status)
- AI chat assistant
- Multi-device sync
- Message translation
- Channel / broadcast features (Telegram-style)
- Telegram-style bots API
- Browser push notifications (Service Workers + Web Push API)
- Custom sticker upload
- Custom accent colors / themes
- Language preferences (i18n)

## Further Notes

- The monorepo should be scaffolded with a root `package.json` using npm workspaces pointing to `packages/*`. Shared TypeScript configurations (`tsconfig.base.json`) and ESLint configs should live at the root.
- Supabase local development: use `supabase start` for a local PostgreSQL instance during development. The `supabase` CLI manages migrations, types generation, and local Edge Functions if needed.
- The Express server should use `node:cluster` or a simple PM2 config for production to utilize multiple CPU cores for Socket.IO connections.
- File size limits, group caps, and rate limits should be environment-configurable via environment variables, not hardcoded.
- All Socket.IO events should be strongly typed using the `packages/shared` types to prevent client-server contract drift. Use `zod` or similar for runtime validation of event payloads on the server.

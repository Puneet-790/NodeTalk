## What to build

Build the in-app notification system end-to-end. This covers the `notifications` table CRUD, real-time notification push via Socket.IO, notification UI components, unread badge counters, and sound alerts.

**Notification Triggers** (auto-create when these events occur):
- New message from a user (only if recipient is offline or chat is not focused — detect via socket room presence)
- Friend request received
- Friend request accepted
- Group invite
- @mention in a group message

**Notification Module** on the server:
- `createNotification(userId, type, message, data?)` → inserts into `notifications`, emits `notification:new` to `user:<userId>` socket room
- `markAsRead(notificationId)` → sets `is_read = true`
- `markAllAsRead(userId)` → sets all unread to read
- `getNotifications(userId, page, limit)` → paginated list
- `getUnreadCount(userId)` → count of unread

**Notification UI**:
- Bell icon in top bar / header with unread badge count
- Dropdown panel on bell click showing recent notifications (last 20), each with type icon, message text, timestamp, click to navigate (to chat, friend request, etc.)
- Toast notifications: brief slide-in notification at top-right for real-time events (auto-dismiss after 4 seconds)
- Sound alert: short notification sound on new message (togglable in settings, default on)
- Unread badge on chat items in left sidebar (count of unread messages per chat)
- Unread badge on Friend Requests section

**Sound**: Use the Web Audio API or a simple `<audio>` element with a short notification chime. Sound only plays when app tab is focused but chat is not the active chat (or app is backgrounded and later focused). Controlled by a "Sound notifications" toggle in settings.

Write integration tests: create notification → verify DB insert + socket emit → verify client receives → mark as read → verify unread count updates.

UI must be polished: notification bell with animated badge, smooth dropdown, toast slide-in animation, sound that doesn't play for own messages.

## Acceptance criteria

- [ ] Notification created automatically for new messages (when recipient offline/not in chat)
- [ ] Notification created automatically for incoming friend requests
- [ ] Notification created automatically for accepted friend requests
- [ ] Notification created automatically for group invites
- [ ] Notification created automatically for @mentions
- [ ] Bell icon shows accurate unread badge count
- [ ] Notification dropdown shows recent notifications with correct details
- [ ] Clicking a notification navigates to the relevant chat/request
- [ ] Toasts slide in for real-time events and auto-dismiss
- [ ] Sound plays for new messages (togglable in settings)
- [ ] Chat items show unread message count badge
- [ ] friend Requests section shows unread count badge
- [ ] Mark as read works (individual and all)
- [ ] All integration tests pass
- [ ] UI polished: animated badges, smooth dropdown/slide-in, responsive

## Blocked by

- [06-socketio-server-online-presence](./06-socketio-server-online-presence.md) (needs socket rooms for real-time push)
- [07-1-1-text-messaging](./07-1-1-text-messaging.md) (needs messaging for message notifications)

## Status
Pending

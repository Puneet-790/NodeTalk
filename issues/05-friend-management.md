## What to build

Build the complete friend management system end-to-end. Implement user search (by username, email, or phone) with debounced input. Build the friend request lifecycle state machine:

- Send friend request → creates `friend_requests` row (status: pending)
- Cancel friend request (sender only, while pending)
- Incoming requests appear in left sidebar with accept/reject buttons
- Accept → creates `friends` rows (symmetric pair: user_id + friend_id), creates a `chats` row (type: direct) with `chat_participants` for both users, deletes the request
- Reject → updates request status to rejected

Build friend list in left sidebar showing profile picture, name, and online/offline status (status comes from Socket.IO presence, placeholder initially). Build unfriend and block/unblock actions. Blocking removes any friend connection and prevents future interaction. Search and friend requests work regardless of privacy settings.

Friend request notifications appear in-app (via notifications table, integrated with Socket.IO later — for now just insert and show on page refresh).

Expose a `FriendManagement` module on the server with all operations. Write unit + integration tests covering the full state machine: send → cancel, send → accept → friends, send → reject, block → unblock, duplicate request prevention, self-request prevention.

UI must be polished: search with results dropdown, request badges, confirmation dialogs for unfriend/block, smooth list transitions.

## Acceptance criteria

- [ ] User can search other users by username, email, or phone with debounced results
- [ ] User can send, cancel, accept, and reject friend requests
- [ ] Accepting a request creates a direct chat and friend connection
- [ ] Friend list shows name, profile picture, and online status placeholder
- [ ] User can unfriend a friend (removes both directions)
- [ ] User can block another user (removes friend connection, prevents messages/requests)
- [ ] User can unblock a previously blocked user
- [ ] Blocked user appears in blocked list, cannot send requests or messages
- [ ] Friend module state machine tests pass (all transitions)
- [ ] UI polished: search dropdown, request badges, confirmation dialogs, responsive

## Blocked by

- [01-monorepo-scaffold-supabase-setup](./01-monorepo-scaffold-supabase-setup.md)

## Status
Pending

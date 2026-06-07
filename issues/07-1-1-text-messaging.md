## What to build

Build the core 1:1 text messaging experience end-to-end, the heart of the app. Implement chat creation (auto-created when the first message is sent or when a friend request is accepted — already handling the latter in slice 05, handle the former here). Implement message sending and receiving via Socket.IO:

- User types message → client emits `message:send` with `{ chatId, content, replyToId? }`
- Server validates: user is participant, chat exists, not blocked by recipient, respects privacy (recipient's `who_can_message` setting)
- Server inserts into `messages` table, inserts `message_receipts` rows for each participant
- Server emits `message:new` to `chat:<chatId>` room
- For each online recipient: set `delivered_at` immediately, emit `receipt:delivered` to sender's `user:<id>` room
- For offline recipients: `delivered_at` set when they come online and fetch pending messages

Implement paginated message history: load older messages on scroll (infinite scroll or "load more" button), newest first.

Implement message status UI: single tick (sent, no receipt), double tick (delivered), blue tick (read). When recipient views the message, emit `receipt:read`.

Implement typing indicator UI: "Friend is typing..." shown below friend's name when `typing:update` received.

Update friend list online status to use real Socket.IO presence data.

Write unit + integration tests for the messaging module: send message, receive message, delivery receipt, read receipt, privacy enforcement.

UI must be polished: chat bubbles (sender right-aligned, receiver left-aligned), timestamps, smooth scroll-to-bottom on new messages, typing indicator animation, responsive.

## Acceptance criteria

- [ ] User can send a text message to a friend via the chat input
- [ ] Recipient receives the message in real-time via Socket.IO
- [ ] Messages are persisted and survive page reload
- [ ] Message history loads with pagination (scroll up loads older)
- [ ] Single tick appears immediately on sent message
- [ ] Double tick appears when recipient is online (delivered)
- [ ] Blue tick appears when recipient opens the chat (read)
- [ ] Typing indicator displays "username is typing..." in real-time
- [ ] Online/offline status shows correctly from Socket.IO presence
- [ ] Privacy enforcement: blocked user cannot send messages, "who can message me" respected
- [ ] Chat bubbles are polished (sender/receiver styling, timestamps, responsive)
- [ ] Messaging module unit + integration tests pass

## Blocked by

- [05-friend-management](./05-friend-management.md) (needs friend list and chats table)
- [06-socketio-server-online-presence](./06-socketio-server-online-presence.md) (needs Socket.IO infrastructure)

## Status
Pending

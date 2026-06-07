## What to build

Add all advanced message features on top of the existing 1:1 messaging infrastructure.

**Edit**: Edit UI appears as pencil icon on hover. Server inserts old content into `message_edits` table, updates `content` and `edited_at`. Shows "(edited)" badge. Admin can view edit history (available via admin panel slice, but expose a `getMessageEdits(messageId)` query now).

**Delete for Me**: Soft-delete on the client side — add a `deleted_for` array column (or a separate `deleted_messages` table) to hide message from the deleting user's view.

**Delete for Everyone**: Sets `is_deleted = true` on the message, replaces content with "This message was deleted", broadcasts `message:deleted` to chat room.

**Reply**: On reply click, scrolls the input to show "Replying to [name]" bar. Server links `reply_to_id`. UI shows quoted original message above the reply bubble, truncated.

**Forward**: Forward modal opens after selecting a message → pick target chat → server copies message content to target chat with a "Forwarded" indicator. Works across both 1:1 and group chats.

**Pin**: Pin icon in context menu. Server sets `pinned = true` / `false`. Pinned messages show at top of chat with a pin icon. Only one pinned message per chat initially.

**React**: Emoji picker on hover/context menu. Server upserts into JSONB `reactions` column. UI shows reaction chips below the message with count and who reacted (on hover). Max 20 unique reactions per message, one reaction per user per message (last one wins).

Write tests for each feature: edit creates history entry, delete for everyone soft-deletes, reply links correctly, forward copies content, pin sets flag, reactions upsert correctly.

All features must be polished: smooth animations, clear visual indicators, confirmation dialogs for destructive actions, mobile-friendly touch targets.

## Acceptance criteria

- [ ] Edit: user can edit their own message, "(edited)" appears, edit history stored in `message_edits`
- [ ] Delete for Me: message disappears from sender's view but remains for others
- [ ] Delete for Everyone: message replaced with "This message was deleted" for all
- [ ] Reply: quoted original message shown above reply, `reply_to_id` linked
- [ ] Forward: user can forward a message to another chat, "Forwarded" indicator shown
- [ ] Pin: user can pin/unpin a message, pinned message displayed at top
- [ ] React: user can react with emoji, reaction chips show count + who reacted
- [ ] All features are socket-broadcasted to other participants in real-time
- [ ] All feature tests pass
- [ ] UI polished: hover actions, animations, confirmation dialogs, mobile-friendly

## Blocked by

- [07-1-1-text-messaging](./07-1-1-text-messaging.md)

## Status
Pending

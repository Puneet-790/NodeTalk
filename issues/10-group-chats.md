## What to build

Build the complete group chat system end-to-end. This slice touches schema (groups, group_members), server logic (role enforcement), Socket.IO (group rooms, join/leave events), and UI (group creation flow, group info panel, member management).

**Create Group**: Modal or page with group name (required), photo (optional, upload to Supabase Storage), description (optional), and member selection from friends list. Creates `groups` row + `group_members` rows (creator as owner).

**Role Enforcement**:
- Owner: full permissions — promote/demote admins, delete group
- Admin: add/remove members, edit group name/photo/description
- Member: send messages, leave group
- Maximum 250 member soft cap enforced on add

**Group Messaging**: Works exactly like 1:1 messaging but broadcast to `chat:<groupId>` room. Supports text, media, replies, reactions (all from existing infrastructure). @mentions trigger notification for mentioned users.

**Member Management UI**: Members tab in right sidebar showing members grouped by role. Owner/admin see add/remove buttons. Context menu (or long-press on mobile) for promote/demote.

**Group Events**: Server emits `group:user-joined` and `group:user-left` to `chat:<groupId>` room. System messages (e.g., "Alice added Bob", "Charlie left") appear in chat as special non-editable messages.

**Leave/Delete**: Members can leave (owner must transfer ownership or confirm deletion if sole owner). Owner can delete group (removes all messages and members).

Write tests covering all role-based operations: member cannot remove others, admin can add/remove, only owner can promote/demote/delete, 250-member cap enforced. Use a helper that creates a group with an owner + two members + one admin as test fixtures.

UI must be polished: group creation wizard, member avatars in sidebar, role badges (Owner/Admin), inline search in member picker, confirmation dialogs for removal/deletion, responsive on mobile.

## Acceptance criteria

- [ ] User can create a group with name, optional photo, description, and friends as initial members
- [ ] Group appears in left sidebar under Groups section
- [ ] Group messaging works (text, media, replies, reactions, mentions)
- [ ] @mentions trigger notifications for mentioned users
- [ ] Owner can promote members to admin and demote admins
- [ ] Admin can add/remove members and edit group info
- [ ] Member can only send messages and leave
- [ ] 250-member soft cap enforced with error message
- [ ] Member can leave the group (owner triggers ownership transfer if sole owner)
- [ ] Owner can delete the group (removes all data)
- [ ] System messages appear for join/leave/promote/demote events
- [ ] Right sidebar shows members with role badges, add/remove controls based on role
- [ ] All role enforcement tests pass
- [ ] UI polished: creation wizard, member picker, role badges, confirmation dialogs

## Blocked by

- [06-socketio-server-online-presence](./06-socketio-server-online-presence.md) (needs Socket.IO rooms for group broadcast)
- [07-1-1-text-messaging](./07-1-1-text-messaging.md) (messaging infrastructure)

## Status
Pending

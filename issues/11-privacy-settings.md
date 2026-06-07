## What to build

Build the privacy settings system end-to-end. This slice covers the settings UI, the `user_privacy` table operations, and server-side enforcement in both REST APIs and Socket.IO event handlers.

**Settings UI**: Privacy section in Settings page with 5 toggle controls, each with 3 options (Everyone / My Friends / Nobody):
- Who can message me
- Who can see my profile picture
- Who can see my last seen
- Who can see my online status
- Who can add me to groups

Each control is a radio group or segmented control with clear description of what each option means. Defaults applied on signup:
| Setting | Default |
|---|---|
| Who can message me | Everyone |
| Who can see my profile picture | Everyone |
| Who can see my last seen | My Friends |
| Who can see my online status | Everyone |
| Who can add me to groups | My Friends |

**Server-Side Enforcement Module** (`packages/server/src/privacy.ts`):
```
canMessage(senderId, recipientId) → boolean
canSeeProfilePicture(viewerId, targetId) → boolean  
canSeeLastSeen(viewerId, targetId) → boolean
canSeeOnlineStatus(viewerId, targetId) → boolean
canAddToGroup(inviterId, targetId) → boolean
```

Each function reads the target user's setting from `user_privacy` table, resolves "friends" status via `friends` table, and returns boolean.

**Enforcement Points**:
- Socket.IO `message:send` → check `canMessage` before inserting
- Profile picture fetch → check `canSeeProfilePicture`
- Last seen / online status fetch → check respective setting
- Group add member → check `canAddToGroup`

Note: friend search and friend request sending/receiving are unaffected by privacy settings (per spec).

Write pure unit tests for the privacy module: for each setting, test all 3 values × 2 relationship states (friend vs non-friend) = 6 combinations per setting, 30 total test cases.

UI must be polished: clear layout with descriptions, instant save (no submit button — save on change), confirmation on switching to "Nobody" for messaging.

## Acceptance criteria

- [ ] Privacy settings UI shows all 5 controls with correct current values
- [ ] Changing a setting persists immediately (no save button)
- [ ] Defaults applied correctly for new users
- [ ] `canMessage` blocks non-friends when set to "My Friends" or "Nobody"
- [ ] `canSeeProfilePicture` hides profile picture for non-friends/non-everyone
- [ ] `canSeeLastSeen` hides last seen appropriately
- [ ] `canSeeOnlineStatus` hides online status appropriately
- [ ] `canAddToGroup` prevents unwanted group additions
- [ ] Friend search and requests work regardless of privacy settings
- [ ] All 30 privacy enforcement test cases pass
- [ ] UI polished: segmented controls, descriptions, instant save, mobile-friendly

## Blocked by

- [05-friend-management](./05-friend-management.md) (needs friends table for "My Friends" resolution)
- [07-1-1-text-messaging](./07-1-1-text-messaging.md) (needs message sending code for enforcement integration)

## Status
Pending

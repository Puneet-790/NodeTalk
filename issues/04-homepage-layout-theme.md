## What to build

Build the main chat homepage layout that users see after login. Implement a three-column responsive layout:
- **Left sidebar**: placeholder sections for Search Users, Friends List, Recent Chats, Groups, Friend Requests, Blocked Users, Settings
- **Main area**: chat window placeholder with empty state ("Select a chat to start messaging")
- **Right sidebar**: placeholders for User Info, Shared Media, Group Information (collapsible on mobile)

Implement dark/light theme toggle using Tailwind CSS `dark:` variant. Persist theme preference to Supabase (`user_settings` table). Default follows system preference via `prefers-color-scheme`. Toggle available from a settings icon or top bar. Write integration tests for theme persistence and responsive breakpoints.

All three panels collapse/expand appropriately on mobile (sidebar becomes overlay/drawer, main area takes full width). Include smooth transitions for panel state changes. Polish: subtle borders, proper spacing, hover states on sidebar items.

## Acceptance criteria

- [ ] Three-column layout renders correctly on desktop (sidebar | chat | info)
- [ ] Left sidebar slides in as overlay on mobile, main area fills full width
- [ ] Right sidebar collapses on tablet/mobile, accessible via a toggle
- [ ] Empty state displays when no chat is selected
- [ ] Theme toggle switches between dark and light modes
- [ ] Theme preference persists across page reloads
- [ ] Default theme matches system preference
- [ ] All breakpoints tested and functional
- [ ] Layout is polished (spacing, borders, hover states, transitions)

## Blocked by

- [01-monorepo-scaffold-supabase-setup](./01-monorepo-scaffold-supabase-setup.md)

## Status
Pending

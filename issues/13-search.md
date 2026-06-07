## What to build

Build the search system end-to-end using PostgreSQL full-text search. This covers global search (across all users, messages, groups, media) and per-chat search with date filters.

**Database Setup**: Add GIN indexes for full-text search:
- `users`: `to_tsvector('english', coalesce(name, '') || ' ' || coalesce(username, ''))`
- `messages`: `to_tsvector('english', coalesce(content, ''))`
- `groups`: `to_tsvector('english', coalesce(name, '') || ' ' || coalesce(description, ''))`

**Search Module** on the server:
- `searchUsers(query, currentUserId, limit?)` → `UserProfile[]`
- `searchMessages(chatId, query, dateFrom?, dateTo?, before?, limit?)` → `Message[]` (per-chat)
- `searchGlobal(query, currentUserId)` → `{ users: UserProfile[], messages: MessageResult[], groups: GroupResult[], media: MediaResult[] }`

All searches:
- Use `plainto_tsquery` for simple user input handling
- Rank results by `ts_rank`
- Exclude blocked users and users who blocked the searcher
- Respect privacy settings (e.g., users who set "who can message me = nobody" still appear in search but show limited profile)

**Search UI**:
- **Global search**: Search bar at top of left sidebar. As user types (debounced, 300ms), show dropdown results grouped by type (Users, Messages, Groups, Media) with appropriate icons and previews. Click a result to navigate.
- **Per-chat search**: Search icon/bar inside the active chat. Toggles inline search mode with up/down arrows to navigate results and date filter controls (date picker for from/to). Matched text highlighted in message previews.

**Highlighting**: Return `ts_headline()` output for message content to show highlighted matching fragments in search results.

Write integration tests with real Postgres tsvector indexes: insert test data → verify search returns correct results → verify ranking → verify blocked users excluded → verify date filters work.

UI must be polished: search bar with clear button, quick keyboard navigation (Escape to close, arrow keys to navigate results), highlighted matching text, mobile-friendly search overlay.

## Acceptance criteria

- [ ] Global search returns users, messages, groups, media matching the query
- [ ] Results grouped by type with type icons
- [ ] Per-chat search returns only messages within that chat
- [ ] Per-chat search supports date range filters (from/to)
- [ ] Matched text highlighted in search results (ts_headline)
- [ ] Results ranked by relevance
- [ ] Blocked users and users who blocked the searcher excluded
- [ ] Privacy settings respected in search results
- [ ] Debounced input (300ms) with loading indicator
- [ ] Keyboard navigation (Escape, arrow keys) works in search results
- [ ] All integration tests pass
- [ ] UI polished: search bar, results dropdown, highlights, mobile-friendly overlay

## Blocked by

- [07-1-1-text-messaging](./07-1-1-text-messaging.md) (needs messages in DB to search)

## Status
Pending

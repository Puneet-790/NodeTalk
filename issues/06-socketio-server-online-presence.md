## What to build

Set up the Express + Socket.IO server for all real-time communication. Implement JWT-based socket authentication middleware (verify Supabase JWT on connection). Implement room management:
- Each user joins `user:<userId>` on connection
- Each chat (direct or group) will later be a `chat:<chatId>` room

Implement online presence:
- On socket connect: mark user online, broadcast `presence:update` to all friends (friend list lookup via DB)
- On socket disconnect: mark user offline, update `last_seen`, broadcast to friends
- On client request: return list of online friend IDs

Implement typing indicator plumbing:
- Client emits `typing:start` / `typing:stop` with `{ chatId }`
- Server validates user is a participant of the chat, then broadcasts to `chat:<chatId>`

Define all Socket.IO event types in `packages/shared` with strict TypeScript interfaces. Use `zod` for runtime validation of all incoming event payloads on the server.

Write integration tests: two socket clients connect → one goes online → other receives presence update → one types → other receives typing event.

## Acceptance criteria

- [ ] Express server starts and Socket.IO listens on configured port
- [ ] Socket connection requires valid Supabase JWT (rejects invalid/missing tokens)
- [ ] On connect, user joins `user:<userId>` room and online status broadcast to friends
- [ ] On disconnect, user marked offline and `last_seen` updated, broadcast sent
- [ ] Typing start/stop events broadcast correctly to chat participants
- [ ] All event payloads have TypeScript definitions in `packages/shared`
- [ ] Incoming event payloads validated with zod
- [ ] Socket.IO integration tests pass

## Blocked by

- [01-monorepo-scaffold-supabase-setup](./01-monorepo-scaffold-supabase-setup.md)

## Status
Pending

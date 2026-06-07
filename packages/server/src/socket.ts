import { Server } from 'socket.io';
import { z } from 'zod';
import type { ClientToServerEvents, ServerToClientEvents } from '@nodetalk/shared';
import { supabase } from './supabase';
import { getFriends } from './friends';
import { canMessage, canSeeOnlineStatus, canSeeLastSeen } from './privacy';
import { createNotification } from './notifications';
import {
  sendMessage,
  isChatParticipant,
  isBlocked,
  getUserPrivacy,
  getChatParticipants,
  markAsRead,
  editMessage,
  deleteForEveryone,
  forwardMessage,
  pinMessage,
  unpinMessage,
  reactToMessage,
} from './messages';

const connectedUsers = new Map<string, Set<string>>();

const typingThrottle = new Map<string, number>();

const chatJoinSchema = z.object({ chat_id: z.string() });
const chatLeaveSchema = z.object({ chat_id: z.string() });
const typingStartSchema = z.object({ chat_id: z.string() });
const typingStopSchema = z.object({ chat_id: z.string() });
const presenceGetStatusSchema = z.object({ user_ids: z.array(z.string()) });

const messageSendSchema = z.object({
  chat_id: z.string(),
  message_type: z.string().optional().default('text'),
  content: z.string().nullable().optional(),
  media_url: z.string().nullable().optional(),
  reply_to_id: z.string().nullable().optional(),
  mentions: z.array(z.string()).optional(),
});

const messageReadSchema = z.object({
  message_id: z.string(),
  chat_id: z.string(),
});

const messageEditSchema = z.object({
  message_id: z.string(),
  chat_id: z.string(),
  content: z.string(),
});

const messageDeleteSchema = z.object({
  message_id: z.string(),
  chat_id: z.string(),
  mode: z.enum(['me', 'everyone']),
});

const messageForwardSchema = z.object({
  message_id: z.string(),
  target_chat_id: z.string(),
});

const messagePinSchema = z.object({
  message_id: z.string(),
  chat_id: z.string(),
});

const messageReactSchema = z.object({
  message_id: z.string(),
  chat_id: z.string(),
  emoji: z.string(),
});

export function setupSocket(io: Server<ClientToServerEvents, ServerToClientEvents>) {
  io.use(async (socket, next) => {
    const token =
      (socket.handshake.auth.token as string | undefined) ||
      (socket.handshake.query.token as string | undefined);

    if (!token) {
      return next(new Error('Authentication required'));
    }

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data.user) {
      return next(new Error('Invalid or expired token'));
    }

    socket.data.userId = data.user.id;
    next();
  });

  io.on('connection', async (socket) => {
    const userId = socket.data.userId as string;

    if (!connectedUsers.has(userId)) {
      connectedUsers.set(userId, new Set());
    }
    connectedUsers.get(userId)!.add(socket.id);

    socket.join(`user:${userId}`);

    const now = new Date().toISOString();
    await supabase.from('users').update({ last_seen: now }).eq('id', userId);

    try {
      const friends = await getFriends(userId);
      for (const friend of friends) {
        io.to(`user:${friend.id}`).emit('presence:update', {
          user_id: userId,
          status: 'online',
          last_seen: now,
        });
      }
    } catch {
      // silently fail
    }

    socket.on('chat:join', async (data) => {
      const parsed = chatJoinSchema.safeParse(data);
      if (!parsed.success) return;

      const { chat_id } = parsed.data;
      const participant = await isChatParticipant(userId, chat_id);
      if (!participant) return;

      socket.join(`chat:${chat_id}`);

      const { data: chatMessages } = await supabase
        .from('messages')
        .select('id')
        .eq('chat_id', chat_id);

      if (chatMessages && chatMessages.length > 0) {
        const chatMessageIds = chatMessages.map((m) => m.id);

        const { data: undelivered } = await supabase
          .from('message_receipts')
          .select('id, message_id')
          .eq('user_id', userId)
          .is('delivered_at', null)
          .in('message_id', chatMessageIds);

        if (undelivered && undelivered.length > 0) {
          const deliveredAt = new Date().toISOString();
          const messageIds = undelivered.map((r) => r.message_id);
          const receiptIds = undelivered.map((r) => r.id);

          await supabase
            .from('message_receipts')
            .update({ delivered_at: deliveredAt })
            .in('id', receiptIds);

          for (const messageId of messageIds) {
            socket.emit('receipt:delivered', {
              message_id: messageId,
              user_id: userId,
              delivered_at: deliveredAt,
            });
          }
        }
      }
    });

    socket.on('chat:leave', async (data) => {
      const parsed = chatLeaveSchema.safeParse(data);
      if (!parsed.success) return;

      const { chat_id } = parsed.data;
      socket.leave(`chat:${chat_id}`);
    });

    socket.on('typing:start', async (data) => {
      const parsed = typingStartSchema.safeParse(data);
      if (!parsed.success) return;

      const { chat_id } = parsed.data;
      const participant = await isChatParticipant(userId, chat_id);
      if (!participant) return;

      const throttleKey = `${userId}:${chat_id}`;
      const now = Date.now();
      const last = typingThrottle.get(throttleKey) || 0;
      if (now - last < 500) return;
      typingThrottle.set(throttleKey, now);

      socket.to(`chat:${chat_id}`).emit('typing:update', {
        user_id: userId,
        chat_id,
        is_typing: true,
      });
    });

    socket.on('typing:stop', async (data) => {
      const parsed = typingStopSchema.safeParse(data);
      if (!parsed.success) return;

      const { chat_id } = parsed.data;
      const participant = await isChatParticipant(userId, chat_id);
      if (!participant) return;

      socket.to(`chat:${chat_id}`).emit('typing:update', {
        user_id: userId,
        chat_id,
        is_typing: false,
      });
    });

    socket.on('message:send', async (data) => {
      const parsed = messageSendSchema.safeParse(data);
      if (!parsed.success) return;

      const { chat_id, message_type, content, media_url, reply_to_id } = parsed.data;

      const participant = await isChatParticipant(userId, chat_id);
      if (!participant) return;

      const participantIds = await getChatParticipants(chat_id);

      const { data: chatInfo } = await supabase
        .from('chats')
        .select('chat_type')
        .eq('id', chat_id)
        .single();

      if (chatInfo?.chat_type === 'direct' && participantIds.length === 2) {
        const otherUserId = participantIds.find((id) => id !== userId);
        if (otherUserId) {
          const blocked = await isBlocked(userId, otherUserId);
          if (blocked) return;

          const allowed = await canMessage(userId, otherUserId);
          if (!allowed) return;
        }
      }

      try {
        const message = await sendMessage(chat_id, userId, content || null, reply_to_id || null, message_type, media_url || null);

        io.to(`chat:${chat_id}`).emit('message:new', {
          message,
          sender: message.sender,
        });

        const now = new Date().toISOString();
        const senderName = message.sender?.name || 'Someone';

        for (const pid of participantIds) {
          if (pid === userId) continue;

          const userSockets = connectedUsers.get(pid);
          if (userSockets && userSockets.size > 0) {
            await supabase
              .from('message_receipts')
              .update({ delivered_at: now })
              .eq('message_id', message.id)
              .eq('user_id', pid);

            io.to(`user:${userId}`).emit('receipt:delivered', {
              message_id: message.id,
              user_id: pid,
              delivered_at: now,
            });
          } else {
            await createNotification(
              pid,
              'new_message',
              `New message from ${senderName}`,
              { chat_id, message_id: message.id, sender_id: userId },
            );
          }

          if (parsed.data.mentions && parsed.data.mentions.length > 0 && parsed.data.mentions.includes(pid)) {
            const mentionText = content ? (content.length > 100 ? content.slice(0, 100) + '...' : content) : 'a message';
            await createNotification(
              pid,
              'mention',
              `${senderName} mentioned you: ${mentionText}`,
              { chat_id, message_id: message.id, sender_id: userId },
            );
          }
        }
      } catch (err: any) {
        socket.emit('message:error', { error: err.message || 'Failed to send message' });
      }
    });

    socket.on('message:read', async (data) => {
      const parsed = messageReadSchema.safeParse(data);
      if (!parsed.success) return;

      const { message_id, chat_id } = parsed.data;

      const participant = await isChatParticipant(userId, chat_id);
      if (!participant) return;

      try {
        const receipt = await markAsRead(message_id, userId);
        if (receipt) {
          io.to(`chat:${chat_id}`).emit('receipt:read', {
            message_id,
            user_id: userId,
            read_at: receipt.read_at,
          });
        }
      } catch {
        // silently fail
      }
    });

    // === EDIT ===
    socket.on('message:edit', async (data) => {
      const parsed = messageEditSchema.safeParse(data);
      if (!parsed.success) return;

      const { message_id, chat_id, content } = parsed.data;

      const participant = await isChatParticipant(userId, chat_id);
      if (!participant) return;

      try {
        const updated = await editMessage(message_id, userId, content);
        io.to(`chat:${chat_id}`).emit('message:edited', {
          message_id,
          chat_id,
          content: updated.content,
          edited_at: updated.edited_at || new Date().toISOString(),
        });
      } catch (err: any) {
        socket.emit('message:error', { error: err.message || 'Failed to edit message' });
      }
    });

    // === DELETE ===
    socket.on('message:delete', async (data) => {
      const parsed = messageDeleteSchema.safeParse(data);
      if (!parsed.success) return;

      const { message_id, chat_id, mode } = parsed.data;

      const participant = await isChatParticipant(userId, chat_id);
      if (!participant) return;

      try {
        if (mode === 'everyone') {
          await deleteForEveryone(message_id, userId);
          io.to(`chat:${chat_id}`).emit('message:deleted', {
            message_id,
            chat_id,
          });
        } else {
          // delete for me is handled client-side via filtering
        }
      } catch (err: any) {
        socket.emit('message:error', { error: err.message || 'Failed to delete message' });
      }
    });

    // === FORWARD ===
    socket.on('message:forward', async (data) => {
      const parsed = messageForwardSchema.safeParse(data);
      if (!parsed.success) return;

      const { message_id, target_chat_id } = parsed.data;

      const participant = await isChatParticipant(userId, target_chat_id);
      if (!participant) return;

      try {
        const forwarded = await forwardMessage(message_id, target_chat_id, userId);
        io.to(`chat:${target_chat_id}`).emit('message:new', {
          message: forwarded,
          sender: forwarded.sender,
        });
      } catch (err: any) {
        socket.emit('message:error', { error: err.message || 'Failed to forward message' });
      }
    });

    // === PIN ===
    socket.on('message:pin', async (data) => {
      const parsed = messagePinSchema.safeParse(data);
      if (!parsed.success) return;

      const { message_id, chat_id } = parsed.data;

      const participant = await isChatParticipant(userId, chat_id);
      if (!participant) return;

      try {
        await pinMessage(message_id, chat_id);
        io.to(`chat:${chat_id}`).emit('message:pinned', {
          message_id,
          chat_id,
          pinned: true,
        });
      } catch (err: any) {
        socket.emit('message:error', { error: err.message || 'Failed to pin message' });
      }
    });

    socket.on('message:unpin', async (data) => {
      const parsed = messagePinSchema.safeParse(data);
      if (!parsed.success) return;

      const { message_id, chat_id } = parsed.data;

      const participant = await isChatParticipant(userId, chat_id);
      if (!participant) return;

      try {
        await unpinMessage(message_id);
        io.to(`chat:${chat_id}`).emit('message:pinned', {
          message_id,
          chat_id,
          pinned: false,
        });
      } catch (err: any) {
        socket.emit('message:error', { error: err.message || 'Failed to unpin message' });
      }
    });

    // === REACT ===
    socket.on('message:react', async (data) => {
      const parsed = messageReactSchema.safeParse(data);
      if (!parsed.success) return;

      const { message_id, chat_id, emoji } = parsed.data;

      const participant = await isChatParticipant(userId, chat_id);
      if (!participant) return;

      try {
        const updated = await reactToMessage(message_id, userId, emoji);
        io.to(`chat:${chat_id}`).emit('message:reacted', {
          message_id,
          chat_id,
          reactions: updated.reactions as Record<string, string[]>,
        });
      } catch (err: any) {
        socket.emit('message:error', { error: err.message || 'Failed to react to message' });
      }
    });

    socket.on('presence:get-status', async (data, callback) => {
      const parsed = presenceGetStatusSchema.safeParse(data);
      if (!parsed.success) return;

      const statuses: Record<string, 'online' | 'offline'> = {};
      for (const uid of parsed.data.user_ids) {
        const canSeeOnline = await canSeeOnlineStatus(userId, uid);
        if (!canSeeOnline) {
          statuses[uid] = 'offline';
          continue;
        }
        const sockets = connectedUsers.get(uid);
        statuses[uid] = sockets && sockets.size > 0 ? 'online' : 'offline';
      }
      callback(statuses);
    });

    socket.on('disconnect', async () => {
      const userSockets = connectedUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);
        if (userSockets.size === 0) {
          connectedUsers.delete(userId);

          const disconnectTime = new Date().toISOString();
          await supabase.from('users').update({ last_seen: disconnectTime }).eq('id', userId);

          try {
            const friends = await getFriends(userId);
            for (const friend of friends) {
              io.to(`user:${friend.id}`).emit('presence:update', {
                user_id: userId,
                status: 'offline',
                last_seen: disconnectTime,
              });
            }
          } catch {
            // silently fail
          }
        }
      }
    });
  });
}

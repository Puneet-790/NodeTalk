import { supabase } from './supabase';
import type { Message } from '@nodetalk/shared';

export interface MessageWithSender extends Message {
  sender: {
    id: string;
    name: string;
    username: string;
    profile_picture: string | null;
    profile_picture_thumbnail: string | null;
  };
  receipt: {
    delivered_at: string | null;
    read_at: string | null;
  } | null;
}

export interface ChatListItem {
  id: string;
  chat_type: 'direct' | 'group';
  other_user: {
    id: string;
    name: string;
    username: string;
    profile_picture: string | null;
    profile_picture_thumbnail: string | null;
    last_seen: string;
  } | null;
  last_message: {
    id: string;
    content: string | null;
    sender_id: string;
    message_type: string;
    created_at: string;
  } | null;
  unread_count: number;
  created_at: string;
}

export async function isChatParticipant(userId: string, chatId: string): Promise<boolean> {
  const { data } = await supabase
    .from('chat_participants')
    .select('id')
    .eq('chat_id', chatId)
    .eq('user_id', userId)
    .maybeSingle();
  return !!data;
}

export async function getChatParticipants(chatId: string): Promise<string[]> {
  const { data } = await supabase
    .from('chat_participants')
    .select('user_id')
    .eq('chat_id', chatId);
  return (data || []).map((p) => p.user_id);
}

export async function isBlocked(senderId: string, recipientId: string): Promise<boolean> {
  const { data } = await supabase
    .from('blocked_users')
    .select('id')
    .or(
      `and(blocker_id.eq.${senderId},blocked_id.eq.${recipientId}),and(blocker_id.eq.${recipientId},blocked_id.eq.${senderId})`,
    )
    .maybeSingle();
  return !!data;
}

export async function getUserPrivacy(
  userId: string,
  key: string,
): Promise<string | null> {
  const { data } = await supabase
    .from('user_privacy')
    .select('setting_value')
    .eq('user_id', userId)
    .eq('setting_key', key)
    .maybeSingle();
  return data?.setting_value ?? null;
}

export async function sendMessage(
  chatId: string,
  senderId: string,
  content: string | null,
  replyToId?: string | null,
  messageType: string = 'text',
  mediaUrl?: string | null,
): Promise<MessageWithSender> {
  const { data: message, error } = await supabase
    .from('messages')
    .insert({
      chat_id: chatId,
      sender_id: senderId,
      content,
      reply_to_id: replyToId || null,
      message_type: messageType,
      media_url: mediaUrl || null,
    })
    .select()
    .single();

  if (error || !message) {
    throw new Error(error?.message || 'Failed to send message');
  }

  const participantIds = await getChatParticipants(chatId);
  const receipts = participantIds
    .filter((id) => id !== senderId)
    .map((userId) => ({
      message_id: message.id,
      user_id: userId,
    }));
  receipts.push({ message_id: message.id, user_id: senderId });

  if (receipts.length > 0) {
    const { error: receiptErr } = await supabase
      .from('message_receipts')
      .insert(receipts);
    if (receiptErr) {
      await supabase.from('messages').delete().eq('id', message.id);
      throw new Error('Failed to create message receipts');
    }
  }

  const { data: sender } = await supabase
    .from('users')
    .select('id, name, username, profile_picture, profile_picture_thumbnail')
    .eq('id', senderId)
    .single();

  return {
    ...message,
    sender: sender!,
    receipt: null,
  };
}

export async function getMessages(
  chatId: string,
  userId: string,
  before?: string,
  limit: number = 50,
): Promise<MessageWithSender[]> {
  let query = supabase
    .from('messages')
    .select(
      `*, sender:sender_id(id, name, username, profile_picture, profile_picture_thumbnail)`,
    )
    .eq('chat_id', chatId)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false })
    .limit(limit + 1);

  if (before) {
    query = query.lt('created_at', before);
  }

  const { data: messages, error } = await query;
  if (error) throw error;

  const messageIds = (messages || []).map((m: any) => m.id);

  let receiptMap: Record<string, { delivered_at: string | null; read_at: string | null }> = {};
  if (messageIds.length > 0) {
    const { data: receipts } = await supabase
      .from('message_receipts')
      .select('message_id, delivered_at, read_at')
      .eq('user_id', userId)
      .in('message_id', messageIds);

    if (receipts) {
      for (const r of receipts) {
        receiptMap[r.message_id] = {
          delivered_at: r.delivered_at,
          read_at: r.read_at,
        };
      }
    }
  }

  const hasMore = (messages || []).length > limit;
  const resultMessages = hasMore ? (messages || []).slice(0, limit) : (messages || []);

  return resultMessages
    .map((m: any) => ({
      ...m,
      sender: m.sender || { id: m.sender_id, name: 'Unknown', username: 'unknown', profile_picture: null, profile_picture_thumbnail: null },
      receipt: receiptMap[m.id] || null,
    }))
    .reverse();
}

export async function markAsRead(messageId: string, userId: string) {
  const { data, error } = await supabase
    .from('message_receipts')
    .update({ read_at: new Date().toISOString() })
    .eq('message_id', messageId)
    .eq('user_id', userId)
    .is('read_at', null)
    .select()
    .single();

  if (error && error.code !== 'PGRST116') throw error;
  return data;
}

export async function markChatAsRead(chatId: string, userId: string) {
  const { data: unreadMessages } = await supabase
    .from('messages')
    .select('id')
    .eq('chat_id', chatId)
    .neq('sender_id', userId)
    .eq('is_deleted', false);

  if (!unreadMessages || unreadMessages.length === 0) return;

  const messageIds = unreadMessages.map((m) => m.id);

  const now = new Date().toISOString();
  const { error } = await supabase
    .from('message_receipts')
    .update({ read_at: now })
    .eq('user_id', userId)
    .in('message_id', messageIds)
    .is('read_at', null);

  if (error && error.code !== 'PGRST116') throw error;
}

export async function getOrCreateDirectChat(
  user1Id: string,
  user2Id: string,
): Promise<string> {
  const { data: cp1 } = await supabase
    .from('chat_participants')
    .select('chat_id')
    .eq('user_id', user1Id);

  if (cp1 && cp1.length > 0) {
    const chatIds1 = cp1.map((c) => c.chat_id);

    const { data: cp2 } = await supabase
      .from('chat_participants')
      .select('chat_id')
      .eq('user_id', user2Id)
      .in('chat_id', chatIds1);

    if (cp2 && cp2.length > 0) {
      const commonIds = cp2.map((c) => c.chat_id);

      const { data: chats } = await supabase
        .from('chats')
        .select('id')
        .eq('chat_type', 'direct')
        .in('id', commonIds);

      if (chats && chats.length > 0) {
        return chats[0].id;
      }
    }
  }

  const { data: chat, error: chatErr } = await supabase
    .from('chats')
    .insert({ chat_type: 'direct' })
    .select()
    .single();

  if (chatErr) throw chatErr;

  const { error: p1Err } = await supabase
    .from('chat_participants')
    .insert({ chat_id: chat.id, user_id: user1Id });
  if (p1Err) throw p1Err;

  const { error: p2Err } = await supabase
    .from('chat_participants')
    .insert({ chat_id: chat.id, user_id: user2Id });
  if (p2Err) throw p2Err;

  return chat.id;
}

export async function getUserChats(userId: string): Promise<ChatListItem[]> {
  const { data: participants } = await supabase
    .from('chat_participants')
    .select('chat_id')
    .eq('user_id', userId);

  if (!participants || participants.length === 0) return [];

  const chatIds = participants.map((p) => p.chat_id);

  const { data: chats } = await supabase
    .from('chats')
    .select('*')
    .in('id', chatIds)
    .order('created_at', { ascending: false });

  if (!chats) return [];

  const result: ChatListItem[] = [];

  for (const chat of chats) {
    let otherUser: any = null;

    if (chat.chat_type === 'group') {
      const { data: group } = await supabase
        .from('groups')
        .select('id, name, photo')
        .eq('id', chat.id)
        .single();

      if (group) {
        otherUser = {
          id: group.id,
          name: group.name,
          username: '',
          profile_picture: group.photo,
          profile_picture_thumbnail: group.photo,
          last_seen: chat.created_at,
        };
      }
    } else {
      const { data: otherParticipants } = await supabase
        .from('chat_participants')
        .select('user:user_id(id, name, username, profile_picture, profile_picture_thumbnail, last_seen)')
        .eq('chat_id', chat.id)
        .neq('user_id', userId);

      otherUser =
        otherParticipants && otherParticipants.length > 0
          ? (otherParticipants[0] as any).user
          : null;
    }

    const { data: lastMessages } = await supabase
      .from('messages')
      .select('id, content, sender_id, message_type, created_at')
      .eq('chat_id', chat.id)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false })
      .limit(1);

    const lastMessage = lastMessages && lastMessages.length > 0 ? lastMessages[0] : null;

    const { data: unreadMessages } = await supabase
      .from('messages')
      .select('id')
      .eq('chat_id', chat.id)
      .neq('sender_id', userId)
      .eq('is_deleted', false);

    let unreadCount = 0;
    if (unreadMessages && unreadMessages.length > 0) {
      const msgIds = unreadMessages.map((m) => m.id);
      const { count } = await supabase
        .from('message_receipts')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .in('message_id', msgIds)
        .is('read_at', null);
      unreadCount = count || 0;
    }

    result.push({
      id: chat.id,
      chat_type: chat.chat_type,
      other_user: otherUser,
      last_message: lastMessage,
      unread_count: unreadCount,
      created_at: chat.created_at,
    });
  }

  result.sort((a, b) => {
    const aTime = a.last_message?.created_at || a.created_at;
    const bTime = b.last_message?.created_at || b.created_at;
    return new Date(bTime).getTime() - new Date(aTime).getTime();
  });

  return result;
}


// === EDIT ===

export async function editMessage(
  messageId: string,
  userId: string,
  newContent: string,
): Promise<MessageWithSender> {
  const { data: message, error: fetchErr } = await supabase
    .from('messages')
    .select('*')
    .eq('id', messageId)
    .single();

  if (fetchErr || !message) throw new Error('Message not found');
  if (message.sender_id !== userId) throw new Error('Not your message');

  await supabase.from('message_edits').insert({
    message_id: messageId,
    old_content: message.content,
  });

  const now = new Date().toISOString();
  const { data: updated, error: updateErr } = await supabase
    .from('messages')
    .update({ content: newContent, edited_at: now })
    .eq('id', messageId)
    .select()
    .single();

  if (updateErr || !updated) throw new Error('Failed to edit message');

  const { data: sender } = await supabase
    .from('users')
    .select('id, name, username, profile_picture, profile_picture_thumbnail')
    .eq('id', userId)
    .single();

  return {
    ...updated,
    sender: sender!,
    receipt: null,
  };
}

export async function getMessageEdits(messageId: string) {
  const { data } = await supabase
    .from('message_edits')
    .select('*')
    .eq('message_id', messageId)
    .order('edited_at', { ascending: true });

  return data || [];
}


// === DELETE ===

export async function deleteForMe(messageId: string, userId: string) {
  const { data: message } = await supabase
    .from('messages')
    .select('deleted_for_user_ids')
    .eq('id', messageId)
    .single();

  if (!message) throw new Error('Message not found');

  const current = (message.deleted_for_user_ids as string[]) || [];
  if (current.includes(userId)) return;

  await supabase
    .from('messages')
    .update({ deleted_for_user_ids: [...current, userId] })
    .eq('id', messageId);
}

export async function deleteForEveryone(messageId: string, userId: string) {
  const { data: message } = await supabase
    .from('messages')
    .select('sender_id')
    .eq('id', messageId)
    .single();

  if (!message) throw new Error('Message not found');
  if (message.sender_id !== userId) throw new Error('Not your message');

  await supabase
    .from('messages')
    .update({ is_deleted: true, content: null })
    .eq('id', messageId);
}


// === FORWARD ===

export async function forwardMessage(
  messageId: string,
  targetChatId: string,
  userId: string,
): Promise<MessageWithSender> {
  const { data: original } = await supabase
    .from('messages')
    .select('*')
    .eq('id', messageId)
    .single();

  if (!original) throw new Error('Original message not found');

  const { data: message, error } = await supabase
    .from('messages')
    .insert({
      chat_id: targetChatId,
      sender_id: userId,
      content: original.content,
      message_type: original.message_type,
      media_url: original.media_url,
      is_forwarded: true,
    })
    .select()
    .single();

  if (error || !message) throw new Error('Failed to forward message');

  const participantIds = await getChatParticipants(targetChatId);
  const receipts = participantIds
    .filter((id) => id !== userId)
    .map((uid) => ({
      message_id: message.id,
      user_id: uid,
    }));
  receipts.push({ message_id: message.id, user_id: userId });

  if (receipts.length > 0) {
    await supabase.from('message_receipts').insert(receipts);
  }

  const { data: sender } = await supabase
    .from('users')
    .select('id, name, username, profile_picture, profile_picture_thumbnail')
    .eq('id', userId)
    .single();

  return {
    ...message,
    sender: sender!,
    receipt: null,
  };
}


// === PIN ===

export async function pinMessage(messageId: string, chatId: string) {
  await supabase
    .from('messages')
    .update({ pinned: false })
    .eq('chat_id', chatId)
    .eq('pinned', true);

  const { data } = await supabase
    .from('messages')
    .update({ pinned: true })
    .eq('id', messageId)
    .select()
    .single();

  return data;
}

export async function unpinMessage(messageId: string) {
  const { data } = await supabase
    .from('messages')
    .update({ pinned: false })
    .eq('id', messageId)
    .select()
    .single();

  return data;
}

export async function getPinnedMessage(chatId: string) {
  const { data } = await supabase
    .from('messages')
    .select('*, sender:sender_id(id, name, username, profile_picture, profile_picture_thumbnail)')
    .eq('chat_id', chatId)
    .eq('pinned', true)
    .eq('is_deleted', false)
    .maybeSingle();

  return data || null;
}


// === REACTIONS ===

const MAX_UNIQUE_REACTIONS = 20;

export async function reactToMessage(
  messageId: string,
  userId: string,
  emoji: string,
) {
  const { data: message } = await supabase
    .from('messages')
    .select('reactions')
    .eq('id', messageId)
    .single();

  if (!message) throw new Error('Message not found');

  const reactions: Record<string, string[]> = { ...(message.reactions as Record<string, string[]>) };

  // Remove user from any existing reactions
  for (const key of Object.keys(reactions)) {
    reactions[key] = reactions[key].filter((id) => id !== userId);
    if (reactions[key].length === 0) {
      delete reactions[key];
    }
  }

  // Only enforce max unique reactions when adding a new emoji key
  if (!reactions[emoji] && Object.keys(reactions).length >= MAX_UNIQUE_REACTIONS) {
    throw new Error('Max unique reactions reached');
  }

  // Add to the new emoji
  if (!reactions[emoji]) {
    reactions[emoji] = [];
  }
  reactions[emoji].push(userId);

  const { data } = await supabase
    .from('messages')
    .update({ reactions })
    .eq('id', messageId)
    .select()
    .single();

  return data;
}

export async function removeReaction(
  messageId: string,
  userId: string,
  emoji: string,
) {
  const { data: message } = await supabase
    .from('messages')
    .select('reactions')
    .eq('id', messageId)
    .single();

  if (!message) throw new Error('Message not found');

  const reactions: Record<string, string[]> = { ...(message.reactions as Record<string, string[]>) };

  if (reactions[emoji]) {
    reactions[emoji] = reactions[emoji].filter((id) => id !== userId);
    if (reactions[emoji].length === 0) {
      delete reactions[emoji];
    }
  }

  const { data } = await supabase
    .from('messages')
    .update({ reactions })
    .eq('id', messageId)
    .select()
    .single();

  return data;
}

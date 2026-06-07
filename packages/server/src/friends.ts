import { supabase } from './supabase';
import { createNotification } from './notifications';

type FriendStatus = 'none' | 'friends' | 'pending_sent' | 'pending_received' | 'blocked';

export async function searchUsers(query: string, currentUserId: string) {
  const { data, error } = await supabase
    .from('users')
    .select('id, name, username, email, profile_picture, profile_picture_thumbnail, bio')
    .or(`name.ilike.%${query}%,username.ilike.%${query}%,email.ilike.%${query}%`)
    .neq('id', currentUserId)
    .order('name')
    .limit(20);

  if (error) throw error;
  return data;
}

export async function sendFriendRequest(senderId: string, receiverId: string) {
  const { data: existing } = await supabase
    .from('friend_requests')
    .select('id, status')
    .or(
      `and(sender_id.eq.${senderId},receiver_id.eq.${receiverId}),and(sender_id.eq.${receiverId},receiver_id.eq.${senderId})`,
    )
    .maybeSingle();

  if (existing) {
    if (existing.status === 'pending') throw new Error('Friend request already exists');
    if (existing.status === 'accepted') throw new Error('Already friends');
  }

  const { data: blocked } = await supabase
    .from('blocked_users')
    .select('id')
    .eq('blocker_id', senderId)
    .eq('blocked_id', receiverId)
    .maybeSingle();

  if (blocked) throw new Error('Cannot send request to a blocked user');

  const { data, error } = await supabase
    .from('friend_requests')
    .insert({ sender_id: senderId, receiver_id: receiverId, status: 'pending' })
    .select()
    .single();

  if (error) throw error;

  const { data: sender } = await supabase
    .from('users')
    .select('name')
    .eq('id', senderId)
    .single();

  if (sender) {
    await createNotification(
      receiverId,
      'friend_request',
      `${sender.name} sent you a friend request`,
      { sender_id: senderId, request_id: data.id },
    );
  }

  return data;
}

export async function cancelFriendRequest(requestId: string, userId: string) {
  const { data, error } = await supabase
    .from('friend_requests')
    .delete()
    .eq('id', requestId)
    .eq('sender_id', userId)
    .eq('status', 'pending')
    .select()
    .single();

  if (error || !data) throw new Error('Request not found');
  return data;
}

export async function getIncomingRequests(userId: string) {
  const { data, error } = await supabase
    .from('friend_requests')
    .select(
      '*, sender:sender_id(id, name, username, profile_picture, profile_picture_thumbnail)',
    )
    .eq('receiver_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function getOutgoingRequests(userId: string) {
  const { data, error } = await supabase
    .from('friend_requests')
    .select(
      '*, receiver:receiver_id(id, name, username, profile_picture, profile_picture_thumbnail)',
    )
    .eq('sender_id', userId)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

async function findExistingDirectChat(user1Id: string, user2Id: string): Promise<string | null> {
  const { data: cp1 } = await supabase
    .from('chat_participants')
    .select('chat_id')
    .eq('user_id', user1Id);

  if (!cp1 || cp1.length === 0) return null;

  const chatIds = cp1.map((c) => c.chat_id);

  const { data: cp2 } = await supabase
    .from('chat_participants')
    .select('chat_id')
    .eq('user_id', user2Id)
    .in('chat_id', chatIds);

  if (!cp2 || cp2.length === 0) return null;

  const commonIds = cp2.map((c) => c.chat_id);

  const { data: chats } = await supabase
    .from('chats')
    .select('id')
    .eq('chat_type', 'direct')
    .in('id', commonIds);

  if (!chats || chats.length === 0) return null;
  return chats[0].id;
}

export async function acceptFriendRequest(requestId: string, userId: string) {
  const { data: request, error: reqErr } = await supabase
    .from('friend_requests')
    .select('*')
    .eq('id', requestId)
    .eq('receiver_id', userId)
    .eq('status', 'pending')
    .single();

  if (reqErr || !request) throw new Error('Request not found');

  const friendId = request.sender_id;

  const { error: f1Err } = await supabase
    .from('friends')
    .insert({ user_id: userId, friend_id: friendId });
  if (f1Err) throw f1Err;

  const { error: f2Err } = await supabase
    .from('friends')
    .insert({ user_id: friendId, friend_id: userId });
  if (f2Err) {
    await supabase.from('friends').delete().eq('user_id', userId).eq('friend_id', friendId);
    throw f2Err;
  }

  let chatId = await findExistingDirectChat(userId, friendId);

  if (!chatId) {
    const { data: chat, error: chatErr } = await supabase
      .from('chats')
      .insert({ chat_type: 'direct' })
      .select()
      .single();
    if (chatErr) throw chatErr;
    chatId = chat.id;

    const { error: p1Err } = await supabase
      .from('chat_participants')
      .insert({ chat_id: chatId, user_id: userId });
    if (p1Err) throw p1Err;

    const { error: p2Err } = await supabase
      .from('chat_participants')
      .insert({ chat_id: chatId, user_id: friendId });
    if (p2Err) throw p2Err;
  }

  const { data: updatedRequest, error: updateErr } = await supabase
    .from('friend_requests')
    .update({ status: 'accepted' })
    .eq('id', requestId)
    .select()
    .single();

  if (updateErr) throw updateErr;

  const { data: accepter } = await supabase
    .from('users')
    .select('name')
    .eq('id', userId)
    .single();

  if (accepter) {
    await createNotification(
      friendId,
      'friend_request_accepted',
      `${accepter.name} accepted your friend request`,
      { user_id: userId },
    );
  }

  return { request: updatedRequest, chatId };
}

export async function rejectFriendRequest(requestId: string, userId: string) {
  const { data, error } = await supabase
    .from('friend_requests')
    .update({ status: 'rejected' })
    .eq('id', requestId)
    .eq('receiver_id', userId)
    .eq('status', 'pending')
    .select()
    .single();

  if (error || !data) throw new Error('Request not found');
  return data;
}

export async function getFriends(userId: string) {
  const { data, error } = await supabase
    .from('friends')
    .select(
      'friend_id, friend:friend_id(id, name, username, profile_picture, profile_picture_thumbnail, last_seen)',
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data.map((row: any) => ({
    ...row.friend,
    friend_since: row.created_at,
  }));
}

export async function unfriend(userId: string, friendId: string) {
  const { error: e1 } = await supabase
    .from('friends')
    .delete()
    .eq('user_id', userId)
    .eq('friend_id', friendId);

  if (e1) throw e1;

  const { error: e2 } = await supabase
    .from('friends')
    .delete()
    .eq('user_id', friendId)
    .eq('friend_id', userId);

  if (e2) throw e2;

  return { success: true };
}

export async function blockUser(blockerId: string, blockedId: string) {
  const { error: insertErr } = await supabase
    .from('blocked_users')
    .insert({ blocker_id: blockerId, blocked_id: blockedId });

  if (insertErr) throw insertErr;

  await supabase
    .from('friends')
    .delete()
    .or(
      `and(user_id.eq.${blockerId},friend_id.eq.${blockedId}),and(user_id.eq.${blockedId},friend_id.eq.${blockerId})`,
    );

  await supabase
    .from('friend_requests')
    .update({ status: 'rejected' })
    .eq('status', 'pending')
    .or(
      `and(sender_id.eq.${blockerId},receiver_id.eq.${blockedId}),and(sender_id.eq.${blockedId},receiver_id.eq.${blockerId})`,
    );

  return { success: true };
}

export async function unblockUser(blockerId: string, blockedId: string) {
  const { error } = await supabase
    .from('blocked_users')
    .delete()
    .eq('blocker_id', blockerId)
    .eq('blocked_id', blockedId);

  if (error) throw error;
  return { success: true };
}

export async function getBlockedUsers(userId: string) {
  const { data, error } = await supabase
    .from('blocked_users')
    .select(
      'id, blocked:blocked_id(id, name, username, profile_picture, profile_picture_thumbnail)',
    )
    .eq('blocker_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data.map((row: any) => ({
    id: row.id,
    ...row.blocked,
  }));
}

export async function getFriendStatus(userId: string, targetUserId: string): Promise<FriendStatus> {
  const { data: blocked } = await supabase
    .from('blocked_users')
    .select('id')
    .eq('blocker_id', userId)
    .eq('blocked_id', targetUserId)
    .maybeSingle();

  if (blocked) return 'blocked';

  const { data: friend } = await supabase
    .from('friends')
    .select('id')
    .eq('user_id', userId)
    .eq('friend_id', targetUserId)
    .maybeSingle();

  if (friend) return 'friends';

  const { data: sent } = await supabase
    .from('friend_requests')
    .select('id')
    .eq('sender_id', userId)
    .eq('receiver_id', targetUserId)
    .eq('status', 'pending')
    .maybeSingle();

  if (sent) return 'pending_sent';

  const { data: received } = await supabase
    .from('friend_requests')
    .select('id')
    .eq('sender_id', targetUserId)
    .eq('receiver_id', userId)
    .eq('status', 'pending')
    .maybeSingle();

  if (received) return 'pending_received';

  return 'none';
}

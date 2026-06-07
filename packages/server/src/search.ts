import { supabase } from './supabase';
import { canSeeProfilePicture } from './privacy';
import type { Message } from '@nodetalk/shared';

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  profile_picture: string | null;
  profile_picture_thumbnail: string | null;
  bio: string;
}

export interface MessageResult extends Message {
  headline: string | null;
  sender: {
    id: string;
    name: string;
    username: string;
    profile_picture: string | null;
    profile_picture_thumbnail: string | null;
  };
}

export interface GroupResult {
  id: string;
  name: string;
  photo: string | null;
  description: string;
  owner_id: string;
  member_count: number;
}

export interface MediaResult {
  id: string;
  chat_id: string;
  sender_id: string;
  message_type: string;
  content: string | null;
  media_url: string | null;
  media_thumbnail_url: string | null;
  created_at: string;
}

export interface GlobalSearchResult {
  users: UserProfile[];
  messages: MessageResult[];
  groups: GroupResult[];
  media: MediaResult[];
}

export async function searchUsers(
  query: string,
  currentUserId: string,
  limit: number = 20,
): Promise<UserProfile[]> {
  const { data, error } = await supabase
    .rpc('search_users_fts', {
      query,
      current_user_id: currentUserId,
      result_limit: limit,
    });

  if (error) throw error;

  const users = (data || []) as (UserProfile & { rank: number })[];

  const result: UserProfile[] = [];
  for (const u of users) {
    const canSee = await canSeeProfilePicture(currentUserId, u.id);
    result.push({
      ...u,
      profile_picture: canSee ? u.profile_picture : null,
      profile_picture_thumbnail: canSee ? u.profile_picture_thumbnail : null,
    });
  }

  return result;
}

export async function searchMessages(
  chatId: string,
  query: string,
  dateFrom?: string,
  dateTo?: string,
  before?: string,
  limit: number = 50,
): Promise<MessageResult[]> {
  const params: Record<string, any> = {
    p_chat_id: chatId,
    p_query: query,
    p_limit: limit,
  };
  if (dateFrom) params.p_from_date = dateFrom;
  if (dateTo) params.p_to_date = dateTo;
  if (before) params.p_before = before;

  const { data, error } = await supabase
    .rpc('search_messages_fts', params);

  if (error) throw error;

  const messages = (data || []) as any[];

  const messageIds = messages.map((m) => m.id);
  let senderMap: Record<string, any> = {};

  if (messageIds.length > 0) {
    const { data: senders } = await supabase
      .from('users')
      .select('id, name, username, profile_picture, profile_picture_thumbnail')
      .in('id', [...new Set(messages.map((m: any) => m.sender_id))]);

    if (senders) {
      for (const s of senders) {
        senderMap[s.id] = s;
      }
    }
  }

  return messages.map((m: any) => ({
    id: m.id,
    chat_id: m.chat_id,
    sender_id: m.sender_id,
    message_type: m.message_type,
    content: m.content,
    headline: m.headline || null,
    media_url: m.media_url,
    media_thumbnail_url: m.media_thumbnail_url,
    reply_to_id: m.reply_to_id,
    mentions: m.mentions || [],
    reactions: m.reactions || {},
    edited_at: m.edited_at,
    is_deleted: m.is_deleted,
    is_forwarded: m.is_forwarded,
    pinned: m.pinned,
    deleted_for_user_ids: m.deleted_for_user_ids || [],
    created_at: m.created_at,
    sender: senderMap[m.sender_id] || {
      id: m.sender_id,
      name: 'Unknown',
      username: 'unknown',
      profile_picture: null,
      profile_picture_thumbnail: null,
    },
  }));
}

export async function searchGlobal(
  query: string,
  currentUserId: string,
): Promise<GlobalSearchResult> {
  const [usersResult, groupsResult, messagesResult, mediaResult] = await Promise.allSettled([
    searchUsers(query, currentUserId, 5),
    searchGroups(query, currentUserId, 5),
    searchGlobalMessages(query, currentUserId, 10),
    searchMedia(query, currentUserId, 5),
  ]);

  return {
    users: usersResult.status === 'fulfilled' ? usersResult.value : [],
    groups: groupsResult.status === 'fulfilled' ? groupsResult.value : [],
    messages: messagesResult.status === 'fulfilled' ? messagesResult.value : [],
    media: mediaResult.status === 'fulfilled' ? mediaResult.value : [],
  };
}

async function searchGroups(
  query: string,
  currentUserId: string,
  limit: number = 5,
): Promise<GroupResult[]> {
  const { data, error } = await supabase
    .rpc('search_groups_fts', {
      query,
      current_user_id: currentUserId,
      result_limit: limit,
    });

  if (error) throw error;

  return ((data || []) as any[]).map((g: any) => ({
    id: g.id,
    name: g.name,
    photo: g.photo,
    description: g.description,
    owner_id: g.owner_id,
    member_count: Number(g.member_count),
  }));
}

async function searchGlobalMessages(
  query: string,
  currentUserId: string,
  limit: number = 10,
): Promise<MessageResult[]> {
  const { data: chatIds } = await supabase
    .from('chat_participants')
    .select('chat_id')
    .eq('user_id', currentUserId);

  if (!chatIds || chatIds.length === 0) return [];

  const ids = chatIds.map((c) => c.chat_id);

  const { data, error } = await supabase
    .rpc('search_messages_fts', {
      p_chat_id: null,
      p_query: query,
      p_limit: limit,
    });

  if (error) throw error;

  const messages = ((data || []) as any[]).filter((m: any) => ids.includes(m.chat_id));

  const messageIds = messages.map((m: any) => m.id);
  let senderMap: Record<string, any> = {};

  if (messageIds.length > 0) {
    const uniqueSenderIds = [...new Set(messages.map((m: any) => m.sender_id))];
    const { data: senders } = await supabase
      .from('users')
      .select('id, name, username, profile_picture, profile_picture_thumbnail')
      .in('id', uniqueSenderIds);

    if (senders) {
      for (const s of senders) {
        senderMap[s.id] = s;
      }
    }
  }

  return messages.map((m: any) => ({
    id: m.id,
    chat_id: m.chat_id,
    sender_id: m.sender_id,
    message_type: m.message_type,
    content: m.content,
    headline: m.headline || null,
    media_url: m.media_url,
    media_thumbnail_url: m.media_thumbnail_url,
    reply_to_id: m.reply_to_id,
    mentions: m.mentions || [],
    reactions: m.reactions || {},
    edited_at: m.edited_at,
    is_deleted: m.is_deleted,
    is_forwarded: m.is_forwarded,
    pinned: m.pinned,
    deleted_for_user_ids: m.deleted_for_user_ids || [],
    created_at: m.created_at,
    sender: senderMap[m.sender_id] || {
      id: m.sender_id,
      name: 'Unknown',
      username: 'unknown',
      profile_picture: null,
      profile_picture_thumbnail: null,
    },
  }));
}

async function searchMedia(
  query: string,
  currentUserId: string,
  limit: number = 5,
): Promise<MediaResult[]> {
  const { data, error } = await supabase
    .rpc('search_media_fts', {
      query,
      current_user_id: currentUserId,
      result_limit: limit,
    });

  if (error) throw error;

  return (data || []) as MediaResult[];
}

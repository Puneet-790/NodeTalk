export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  phone: string | null;
  profile_picture: string | null;
  profile_picture_thumbnail: string | null;
  bio: string;
  is_admin: boolean;
  created_at: string;
  last_seen: string;
}

export interface FriendRequest {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: 'pending' | 'accepted' | 'rejected';
  created_at: string;
}

export interface Friend {
  id: string;
  user_id: string;
  friend_id: string;
  created_at: string;
}

export interface Chat {
  id: string;
  chat_type: 'direct' | 'group';
  created_at: string;
}

export interface ChatParticipant {
  id: string;
  chat_id: string;
  user_id: string;
  joined_at: string;
}

export interface Message {
  id: string;
  chat_id: string;
  sender_id: string;
  message_type: 'text' | 'image' | 'video' | 'document' | 'audio' | 'gif' | 'sticker' | 'system';
  content: string | null;
  media_url: string | null;
  media_thumbnail_url: string | null;
  reply_to_id: string | null;
  mentions: string[];
  reactions: Record<string, string[]>;
  edited_at: string | null;
  is_deleted: boolean;
  is_forwarded: boolean;
  pinned: boolean;
  deleted_for_user_ids: string[];
  created_at: string;
}

export interface MessageReceipt {
  id: string;
  message_id: string;
  user_id: string;
  delivered_at: string | null;
  read_at: string | null;
}

export interface MessageEdit {
  id: string;
  message_id: string;
  old_content: string;
  edited_at: string;
}

export interface Group {
  id: string;
  name: string;
  photo: string | null;
  description: string;
  owner_id: string;
  created_at: string;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  role: 'owner' | 'admin' | 'member';
  joined_at: string;
}

export interface BlockedUser {
  id: string;
  blocker_id: string;
  blocked_id: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  message: string;
  data: Record<string, unknown>;
  is_read: boolean;
  created_at: string;
}

export interface UserPrivacy {
  id: string;
  user_id: string;
  setting_key: string;
  setting_value: 'everyone' | 'friends' | 'nobody';
  updated_at: string;
}

export interface UserSetting {
  id: string;
  user_id: string;
  theme: 'light' | 'dark' | 'system';
  notification_sound: boolean;
  created_at: string;
  updated_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  reported_user_id: string;
  reason: string;
  status: 'pending' | 'resolved' | 'dismissed';
  created_at: string;
}

export interface StickerPack {
  id: string;
  name: string;
  stickers: unknown[];
  created_at: string;
}

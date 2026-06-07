import type { Message, User } from './database.js';

// Client → Server events
export interface ClientToServerEvents {
  'message:send': (data: MessageSendPayload) => void;
  'message:read': (data: MessageReadPayload) => void;
  'message:edit': (data: MessageEditPayload) => void;
  'message:delete': (data: MessageDeletePayload) => void;
  'message:forward': (data: MessageForwardPayload) => void;
  'message:pin': (data: MessagePinPayload) => void;
  'message:unpin': (data: MessageUnpinPayload) => void;
  'message:react': (data: MessageReactPayload) => void;
  'typing:start': (data: TypingPayload) => void;
  'typing:stop': (data: TypingPayload) => void;
  'presence:online': () => void;
  'presence:offline': () => void;
  'chat:join': (data: ChatJoinPayload) => void;
  'chat:leave': (data: ChatLeavePayload) => void;
  'presence:get-status': (
    data: PresenceGetStatusPayload,
    callback: (statuses: Record<string, 'online' | 'offline'>) => void,
  ) => void;
}

// Server → Client events
export interface ServerToClientEvents {
  'message:new': (data: MessageNewPayload) => void;
  'message:edited': (data: MessageEditedPayload) => void;
  'message:deleted': (data: MessageDeletedPayload) => void;
  'message:pinned': (data: MessagePinnedPayload) => void;
  'message:reacted': (data: MessageReactedPayload) => void;
  'typing:update': (data: TypingUpdatePayload) => void;
  'presence:update': (data: PresenceUpdatePayload) => void;
  'receipt:delivered': (data: ReceiptDeliveredPayload) => void;
  'receipt:read': (data: ReceiptReadPayload) => void;
  'notification:new': (data: NotificationNewPayload) => void;
  'message:error': (data: MessageErrorPayload) => void;
  'group:member-added': (data: GroupMemberAddedPayload) => void;
  'group:member-removed': (data: GroupMemberRemovedPayload) => void;
  'group:updated': (data: GroupUpdatedPayload) => void;
  'group:deleted': (data: GroupDeletedPayload) => void;
}

// Payload interfaces
export interface MessageSendPayload {
  chat_id: string;
  message_type: Message['message_type'];
  content: string | null;
  media_url?: string | null;
  reply_to_id?: string | null;
  mentions?: string[];
}

export interface MessageReadPayload {
  message_id: string;
  chat_id: string;
}

export interface MessageEditPayload {
  message_id: string;
  chat_id: string;
  content: string;
}

export interface MessageDeletePayload {
  message_id: string;
  chat_id: string;
  mode: 'me' | 'everyone';
}

export interface MessageForwardPayload {
  message_id: string;
  target_chat_id: string;
}

export interface MessagePinPayload {
  message_id: string;
  chat_id: string;
}

export interface MessageUnpinPayload {
  message_id: string;
  chat_id: string;
}

export interface MessageReactPayload {
  message_id: string;
  chat_id: string;
  emoji: string;
}

export interface TypingPayload {
  chat_id: string;
}

export interface MessageNewPayload {
  message: Message;
  sender: Pick<User, 'id' | 'name' | 'username' | 'profile_picture'>;
}

export interface MessageEditedPayload {
  message_id: string;
  chat_id: string;
  content: string | null;
  edited_at: string;
}

export interface MessageDeletedPayload {
  message_id: string;
  chat_id: string;
}

export interface MessagePinnedPayload {
  message_id: string;
  chat_id: string;
  pinned: boolean;
}

export interface MessageReactedPayload {
  message_id: string;
  chat_id: string;
  reactions: Record<string, string[]>;
}

export interface TypingUpdatePayload {
  chat_id: string;
  user_id: string;
  is_typing: boolean;
}

export interface PresenceUpdatePayload {
  user_id: string;
  status: 'online' | 'offline';
  last_seen: string;
}

export interface ReceiptDeliveredPayload {
  message_id: string;
  user_id: string;
  delivered_at: string;
}

export interface ReceiptReadPayload {
  message_id: string;
  user_id: string;
  read_at: string;
}

export interface NotificationNewPayload {
  notification_id: string;
  type: string;
  message: string;
  data: Record<string, unknown>;
}

export interface ChatJoinPayload {
  chat_id: string;
}

export interface ChatLeavePayload {
  chat_id: string;
}

export interface PresenceGetStatusPayload {
  user_ids: string[];
}

export interface MessageErrorPayload {
  error: string;
}

// Group events
export interface GroupMemberAddedPayload {
  group_id: string;
  chat_id: string;
  members: Array<{ id: string; name: string; username: string; profile_picture: string | null; profile_picture_thumbnail: string | null }>;
}

export interface GroupMemberRemovedPayload {
  group_id: string;
  chat_id: string;
  user_id: string;
}

export interface GroupUpdatedPayload {
  group_id: string;
  chat_id: string;
  group: {
    id: string;
    name: string;
    photo: string | null;
    description: string;
  };
}

export interface GroupDeletedPayload {
  group_id: string;
}

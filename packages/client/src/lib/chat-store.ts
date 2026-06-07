export interface OtherUser {
  id: string
  name: string
  username: string
  email?: string
  profile_picture: string | null
  profile_picture_thumbnail: string | null
  last_seen: string
}

export interface LastMessage {
  id: string
  content: string | null
  sender_id: string
  message_type: string
  created_at: string
}

export interface ChatListItem {
  id: string
  chat_type: 'direct' | 'group'
  other_user: OtherUser | null
  last_message: LastMessage | null
  unread_count: number
  created_at: string
}

export interface MessageSender {
  id: string
  name: string
  username: string
  profile_picture: string | null
  profile_picture_thumbnail: string | null
}

export interface MessageReceipt {
  delivered_at: string | null
  read_at: string | null
}

export interface ChatMessage {
  id: string
  chat_id: string
  sender_id: string
  message_type: string
  content: string | null
  media_url: string | null
  media_thumbnail_url: string | null
  reply_to_id: string | null
  mentions: string[]
  reactions: Record<string, string[]>
  edited_at: string | null
  is_deleted: boolean
  is_forwarded: boolean
  pinned: boolean
  deleted_for_user_ids: string[]
  created_at: string
  sender: MessageSender
  receipt: MessageReceipt | null
}

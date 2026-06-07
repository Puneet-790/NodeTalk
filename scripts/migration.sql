-- ============================================================
-- NodeTalk: Full Database Migration
-- Paste this entire file into Supabase SQL Editor and run
-- ============================================================

-- 1. Create all tables
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  profile_picture TEXT,
  profile_picture_thumbnail TEXT,
  bio TEXT DEFAULT '',
  is_admin BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'banned', 'suspended')),
  banned_at TIMESTAMPTZ,
  suspended_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  last_seen TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS friend_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  receiver_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected')),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS friends (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  friend_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, friend_id)
);

CREATE TABLE IF NOT EXISTS chats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_type TEXT NOT NULL CHECK (chat_type IN ('direct','group')),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID REFERENCES chats(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  joined_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(chat_id, user_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chat_id UUID REFERENCES chats(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  message_type TEXT DEFAULT 'text' CHECK (message_type IN ('text','image','video','document','audio','gif','sticker','system')),
  content TEXT,
  media_url TEXT,
  media_thumbnail_url TEXT,
  reply_to_id UUID REFERENCES messages(id) ON DELETE SET NULL,
  mentions UUID[] DEFAULT '{}',
  reactions JSONB DEFAULT '{}'::jsonb,
  edited_at TIMESTAMPTZ,
  is_deleted BOOLEAN DEFAULT false,
  is_forwarded BOOLEAN DEFAULT false,
  pinned BOOLEAN DEFAULT false,
  deleted_for_user_ids UUID[] DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS message_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  delivered_at TIMESTAMPTZ,
  read_at TIMESTAMPTZ,
  UNIQUE(message_id, user_id)
);

CREATE TABLE IF NOT EXISTS message_edits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  message_id UUID REFERENCES messages(id) ON DELETE CASCADE NOT NULL,
  old_content TEXT NOT NULL,
  edited_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  photo TEXT,
  description TEXT DEFAULT '',
  owner_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS group_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id UUID REFERENCES groups(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  role TEXT DEFAULT 'member' CHECK (role IN ('owner','admin','member')),
  joined_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(group_id, user_id)
);

CREATE TABLE IF NOT EXISTS blocked_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  blocked_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(blocker_id, blocked_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  data JSONB DEFAULT '{}'::jsonb,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_privacy (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  setting_key TEXT NOT NULL,
  setting_value TEXT NOT NULL CHECK (setting_value IN ('everyone','friends','nobody')),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, setting_key)
);

CREATE TABLE IF NOT EXISTS user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  theme TEXT DEFAULT 'system' CHECK (theme IN ('light','dark','system')),
  notification_sound BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  reported_user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  reason TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending','resolved','dismissed')),
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sticker_packs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  stickers JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Indexes
CREATE INDEX IF NOT EXISTS idx_messages_chat_created ON messages(chat_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_content_gin ON messages USING GIN(to_tsvector('english', coalesce(content, '')));
CREATE INDEX IF NOT EXISTS idx_friend_requests_sender_receiver ON friend_requests(sender_id, receiver_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_friends_user_id ON friends(user_id);
CREATE INDEX IF NOT EXISTS idx_friends_friend_id ON friends(friend_id);
CREATE INDEX IF NOT EXISTS idx_users_search ON users USING GIN(to_tsvector('english', coalesce(name, '') || ' ' || coalesce(username, '')));
CREATE INDEX IF NOT EXISTS idx_groups_search ON groups USING GIN(to_tsvector('english', coalesce(name, '') || ' ' || coalesce(description, '')));

-- 3. Search functions
CREATE OR REPLACE FUNCTION search_users_fts(query TEXT, current_user_id UUID, result_limit INT DEFAULT 20)
RETURNS TABLE(id UUID, name TEXT, username TEXT, email TEXT, profile_picture TEXT, profile_picture_thumbnail TEXT, bio TEXT, rank REAL)
LANGUAGE plpgsql STABLE AS $$
BEGIN
  RETURN QUERY
  SELECT u.id, u.name, u.username, u.email, u.profile_picture, u.profile_picture_thumbnail, u.bio,
    ts_rank(to_tsvector('english', coalesce(u.name, '') || ' ' || coalesce(u.username, '')), plainto_tsquery('english', query)) as rank
  FROM users u
  WHERE u.id != current_user_id
    AND to_tsvector('english', coalesce(u.name, '') || ' ' || coalesce(u.username, '')) @@ plainto_tsquery('english', query)
    AND u.id NOT IN (
      SELECT bu.blocked_id FROM blocked_users bu WHERE bu.blocker_id = current_user_id
      UNION
      SELECT bu2.blocker_id FROM blocked_users bu2 WHERE bu2.blocked_id = current_user_id
    )
  ORDER BY rank DESC
  LIMIT result_limit;
END;
$$;

CREATE OR REPLACE FUNCTION search_messages_fts(
  p_chat_id UUID, p_query TEXT,
  p_from_date TIMESTAMPTZ DEFAULT NULL, p_to_date TIMESTAMPTZ DEFAULT NULL,
  p_before TIMESTAMPTZ DEFAULT NULL, p_limit INT DEFAULT 50
)
RETURNS TABLE(
  id UUID, chat_id UUID, sender_id UUID, message_type TEXT, content TEXT,
  headline TEXT, media_url TEXT, media_thumbnail_url TEXT, reply_to_id UUID,
  mentions UUID[], reactions JSONB, edited_at TIMESTAMPTZ, is_deleted BOOLEAN,
  is_forwarded BOOLEAN, pinned BOOLEAN, deleted_for_user_ids UUID[], created_at TIMESTAMPTZ, rank REAL
)
LANGUAGE plpgsql STABLE AS $$
BEGIN
  RETURN QUERY
  SELECT m.id, m.chat_id, m.sender_id, m.message_type, m.content,
    ts_headline('english', coalesce(m.content, ''), plainto_tsquery('english', p_query),
      'StartSel=<mark>, StopSel=</mark>, MaxWords=50, MinWords=20, ShortWord=3') as headline,
    m.media_url, m.media_thumbnail_url, m.reply_to_id, m.mentions, m.reactions,
    m.edited_at, m.is_deleted, m.is_forwarded, m.pinned, m.deleted_for_user_ids, m.created_at,
    ts_rank(to_tsvector('english', coalesce(m.content, '')), plainto_tsquery('english', p_query)) as rank
  FROM messages m
  WHERE m.chat_id = p_chat_id
    AND m.is_deleted = false
    AND to_tsvector('english', coalesce(m.content, '')) @@ plainto_tsquery('english', p_query)
    AND (p_from_date IS NULL OR m.created_at >= p_from_date)
    AND (p_to_date IS NULL OR m.created_at <= p_to_date)
    AND (p_before IS NULL OR m.created_at < p_before)
  ORDER BY rank DESC, m.created_at DESC
  LIMIT p_limit;
END;
$$;

CREATE OR REPLACE FUNCTION search_groups_fts(query TEXT, current_user_id UUID, result_limit INT DEFAULT 20)
RETURNS TABLE(id UUID, name TEXT, photo TEXT, description TEXT, owner_id UUID, member_count BIGINT, rank REAL)
LANGUAGE plpgsql STABLE AS $$
BEGIN
  RETURN QUERY
  SELECT g.id, g.name, g.photo, g.description, g.owner_id,
    (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id)::BIGINT as member_count,
    ts_rank(to_tsvector('english', coalesce(g.name, '') || ' ' || coalesce(g.description, '')), plainto_tsquery('english', query)) as rank
  FROM groups g
  WHERE to_tsvector('english', coalesce(g.name, '') || ' ' || coalesce(g.description, '')) @@ plainto_tsquery('english', query)
    AND g.id IN (SELECT cp.chat_id FROM chat_participants cp WHERE cp.user_id = current_user_id)
  ORDER BY rank DESC
  LIMIT result_limit;
END;
$$;

CREATE OR REPLACE FUNCTION search_media_fts(query TEXT, current_user_id UUID, result_limit INT DEFAULT 20)
RETURNS TABLE(
  id UUID, chat_id UUID, sender_id UUID, message_type TEXT, content TEXT,
  media_url TEXT, media_thumbnail_url TEXT, created_at TIMESTAMPTZ, rank REAL
)
LANGUAGE plpgsql STABLE AS $$
BEGIN
  RETURN QUERY
  SELECT m.id, m.chat_id, m.sender_id, m.message_type, m.content,
    m.media_url, m.media_thumbnail_url, m.created_at,
    ts_rank(to_tsvector('english', coalesce(m.content, '')), plainto_tsquery('english', query)) as rank
  FROM messages m
  WHERE m.media_url IS NOT NULL
    AND m.is_deleted = false
    AND m.chat_id IN (SELECT cp.chat_id FROM chat_participants cp WHERE cp.user_id = current_user_id)
    AND to_tsvector('english', coalesce(m.content, '')) @@ plainto_tsquery('english', query)
  ORDER BY rank DESC, m.created_at DESC
  LIMIT result_limit;
END;
$$;

-- 4. Auto-create public user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, name, username, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data ->> 'username', 'user_' || substr(md5(NEW.id::text), 1, 8)),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 5. Insert existing auth users into public.users (if missing)
INSERT INTO public.users (id, name, username, email)
SELECT
  au.id,
  COALESCE(au.raw_user_meta_data ->> 'full_name', split_part(au.email, '@', 1)),
  COALESCE(au.raw_user_meta_data ->> 'username', 'user_' || substr(md5(au.id::text), 1, 8)),
  au.email
FROM auth.users au
WHERE au.id NOT IN (SELECT id FROM public.users)
ON CONFLICT (id) DO NOTHING;

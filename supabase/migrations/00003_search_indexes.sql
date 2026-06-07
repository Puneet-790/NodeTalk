-- GIN indexes for full-text search
CREATE INDEX IF NOT EXISTS idx_users_search ON users USING GIN(to_tsvector('english', coalesce(name, '') || ' ' || coalesce(username, '')));
CREATE INDEX IF NOT EXISTS idx_groups_search ON groups USING GIN(to_tsvector('english', coalesce(name, '') || ' ' || coalesce(description, '')));

-- Full-text search for users (excludes blocked users)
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

-- Full-text search for messages with headline
CREATE OR REPLACE FUNCTION search_messages_fts(
  p_chat_id UUID,
  p_query TEXT,
  p_from_date TIMESTAMPTZ DEFAULT NULL,
  p_to_date TIMESTAMPTZ DEFAULT NULL,
  p_before TIMESTAMPTZ DEFAULT NULL,
  p_limit INT DEFAULT 50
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

-- Full-text search for groups the user is a member of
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

-- Full-text search for media (messages with media_url not null that match query)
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

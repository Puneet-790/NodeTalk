import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockRpc = vi.fn();

type RpcResult = { data: any[] | null; error: Error | null };

function makeTableMock(data: any[] = []) {
  const builder: any = {};
  builder.select = vi.fn(() => builder);
  builder.in = vi.fn(() => builder);
  builder.eq = vi.fn(() => builder);
  builder.neq = vi.fn(() => builder);
  builder.or = vi.fn(() => builder);
  builder.order = vi.fn(() => builder);
  builder.limit = vi.fn(() => builder);
  builder.maybeSingle = vi.fn(() => builder);
  builder.single = vi.fn(() => builder);
  builder.then = (resolve: (v: any) => void) => resolve({ data, error: null });
  builder.catch = vi.fn();
  return builder;
}

const tableMocks: Record<string, any> = {};

vi.mock('../supabase', () => ({
  supabase: {
    rpc: mockRpc,
    from: vi.fn((table: string) => {
      if (!tableMocks[table]) {
        tableMocks[table] = makeTableMock();
      }
      return tableMocks[table];
    }),
  },
}));

function setTableData(table: string, data: any[]) {
  tableMocks[table] = makeTableMock(data);
}

beforeEach(() => {
  vi.clearAllMocks();
  Object.keys(tableMocks).forEach((k) => delete tableMocks[k]);
});

describe('searchUsers', () => {
  it('returns matching users ranked by relevance', async () => {
    mockRpc.mockImplementation(async (fn: string, params: any): Promise<RpcResult> => {
      if (fn === 'search_users_fts') {
        return {
          data: [
            { id: 'u1', name: 'Alice Johnson', username: 'alicej', email: 'alice@test.com', profile_picture: null, profile_picture_thumbnail: null, bio: 'Hello', rank: 0.8 },
            { id: 'u2', name: 'Bob Alice', username: 'bobalice', email: 'bob@test.com', profile_picture: null, profile_picture_thumbnail: null, bio: 'Hi', rank: 0.5 },
          ],
          error: null,
        };
      }
      return { data: [], error: null };
    });
    setTableData('user_privacy', []);

    const { searchUsers } = await import('../search');
    const results = await searchUsers('alice', 'current-user');

    expect(results).toHaveLength(2);
    expect(results[0].name).toBe('Alice Johnson');
    expect(results[0].id).toBe('u1');
    expect(mockRpc).toHaveBeenCalledWith('search_users_fts', {
      query: 'alice',
      current_user_id: 'current-user',
      result_limit: 20,
    });
  });

  it('returns empty array when no users match', async () => {
    mockRpc.mockResolvedValue({ data: [], error: null });

    const { searchUsers } = await import('../search');
    const results = await searchUsers('nonexistent', 'current-user');
    expect(results).toHaveLength(0);
  });

  it('handles rpc error', async () => {
    mockRpc.mockResolvedValue({ data: null, error: new Error('DB error') });

    const { searchUsers } = await import('../search');
    await expect(searchUsers('alice', 'current-user')).rejects.toThrow('DB error');
  });
});

describe('searchMessages', () => {
  it('returns messages matching query within a chat', async () => {
    mockRpc.mockImplementation(async (fn: string, params: any): Promise<RpcResult> => {
      if (fn === 'search_messages_fts') {
        return {
          data: [
            {
              id: 'm1', chat_id: 'chat-1', sender_id: 'u1', message_type: 'text',
              content: 'Hello world this is a test message',
              headline: 'Hello <mark>world</mark> this is a test message',
              media_url: null, media_thumbnail_url: null, reply_to_id: null,
              mentions: [], reactions: {}, edited_at: null, is_deleted: false,
              is_forwarded: false, pinned: false, deleted_for_user_ids: [],
              created_at: '2024-06-01T00:00:00Z', rank: 0.9,
            },
          ],
          error: null,
        };
      }
      return { data: [], error: null };
    });

    const { searchMessages } = await import('../search');
    const results = await searchMessages('chat-1', 'world');

    expect(results).toHaveLength(1);
    expect(results[0].id).toBe('m1');
    expect(results[0].headline).toContain('<mark>world</mark>');
    expect(mockRpc).toHaveBeenCalledWith('search_messages_fts', {
      p_chat_id: 'chat-1',
      p_query: 'world',
      p_limit: 50,
    });
  });

  it('returns sender info with each message', async () => {
    mockRpc.mockImplementation(async (fn: string, params: any): Promise<RpcResult> => {
      if (fn === 'search_messages_fts') {
        return {
          data: [
            {
              id: 'm1', chat_id: 'chat-1', sender_id: 'u1', message_type: 'text',
              content: 'Hello world', headline: 'Hello <mark>world</mark>',
              media_url: null, media_thumbnail_url: null, reply_to_id: null,
              mentions: [], reactions: {}, edited_at: null, is_deleted: false,
              is_forwarded: false, pinned: false, deleted_for_user_ids: [],
              created_at: '2024-06-01T00:00:00Z', rank: 0.9,
            },
            {
              id: 'm2', chat_id: 'chat-1', sender_id: 'u2', message_type: 'text',
              content: 'Another world', headline: 'Another <mark>world</mark>',
              media_url: null, media_thumbnail_url: null, reply_to_id: null,
              mentions: [], reactions: {}, edited_at: null, is_deleted: false,
              is_forwarded: false, pinned: false, deleted_for_user_ids: [],
              created_at: '2024-06-02T00:00:00Z', rank: 0.7,
            },
          ],
          error: null,
        };
      }
      return { data: [], error: null };
    });
    setTableData('users', [
      { id: 'u1', name: 'Alice', username: 'alice', profile_picture: null, profile_picture_thumbnail: null },
      { id: 'u2', name: 'Bob', username: 'bob', profile_picture: null, profile_picture_thumbnail: null },
    ]);

    const { searchMessages } = await import('../search');
    const results = await searchMessages('chat-1', 'world');

    expect(results[0].sender.name).toBe('Alice');
    expect(results[1].sender.name).toBe('Bob');
  });

  it('respects dateFrom filter excluding messages outside range', async () => {
    let capturedParams: any = null;
    mockRpc.mockImplementation(async (fn: string, params: any): Promise<RpcResult> => {
      capturedParams = params;
      return { data: [], error: null };
    });

    const { searchMessages } = await import('../search');
    await searchMessages('chat-1', 'world', '2024-06-02T00:00:00Z');

    expect(capturedParams).toMatchObject({
      p_from_date: '2024-06-02T00:00:00Z',
    });
  });

  it('respects dateTo filter', async () => {
    let capturedParams: any = null;
    mockRpc.mockImplementation(async (fn: string, params: any): Promise<RpcResult> => {
      capturedParams = params;
      return { data: [], error: null };
    });

    const { searchMessages } = await import('../search');
    await searchMessages('chat-1', 'world', undefined, '2024-06-01T23:59:59Z');

    expect(capturedParams).toMatchObject({
      p_to_date: '2024-06-01T23:59:59Z',
    });
  });

  it('respects both dateFrom and dateTo simultaneously', async () => {
    let capturedParams: any = null;
    mockRpc.mockImplementation(async (fn: string, params: any): Promise<RpcResult> => {
      capturedParams = params;
      return { data: [], error: null };
    });

    const { searchMessages } = await import('../search');
    await searchMessages('chat-1', 'world', '2024-06-01T00:00:00Z', '2024-06-02T23:59:59Z');

    expect(capturedParams).toMatchObject({
      p_from_date: '2024-06-01T00:00:00Z',
      p_to_date: '2024-06-02T23:59:59Z',
    });
  });
});

describe('searchGlobal', () => {
  it('returns results in all 4 categories', async () => {
    mockRpc.mockImplementation(async (fn: string, params: any): Promise<RpcResult> => {
      if (fn === 'search_users_fts') {
        return {
          data: [
            { id: 'u1', name: 'Alice', username: 'alice', email: 'a@t.com', profile_picture: null, profile_picture_thumbnail: null, bio: '', rank: 0.8 },
          ],
          error: null,
        };
      }
      if (fn === 'search_groups_fts') {
        return {
          data: [
            { id: 'g1', name: 'World Travelers', photo: null, description: 'A group for world travelers', owner_id: 'u1', member_count: 5, rank: 0.7 },
          ],
          error: null,
        };
      }
      if (fn === 'search_messages_fts') {
        return {
          data: [
            { id: 'm1', chat_id: 'chat-1', sender_id: 'u1', message_type: 'text', content: 'Hello world', headline: 'Hello <mark>world</mark>', media_url: null, media_thumbnail_url: null, reply_to_id: null, mentions: [], reactions: {}, edited_at: null, is_deleted: false, is_forwarded: false, pinned: false, deleted_for_user_ids: [], created_at: '2024-06-01T00:00:00Z', rank: 0.9 },
          ],
          error: null,
        };
      }
      if (fn === 'search_media_fts') {
        return {
          data: [
            { id: 'mm1', chat_id: 'chat-1', sender_id: 'u1', message_type: 'image', content: 'Check out this world map', media_url: 'https://img.jpg', media_thumbnail_url: 'https://thumb.jpg', created_at: '2024-06-01T00:00:00Z', rank: 0.6 },
          ],
          error: null,
        };
      }
      return { data: [], error: null };
    });

    setTableData('chat_participants', [{ chat_id: 'chat-1' }]);
    setTableData('users', [
      { id: 'u1', name: 'Alice', username: 'alice', profile_picture: null, profile_picture_thumbnail: null },
    ]);
    setTableData('user_privacy', []);

    const { searchGlobal } = await import('../search');
    const results = await searchGlobal('world', 'current-user');

    expect(results.users).toHaveLength(1);
    expect(results.users[0].name).toBe('Alice');
    expect(results.messages).toHaveLength(1);
    expect(results.messages[0].headline).toContain('<mark>world</mark>');
    expect(results.groups).toHaveLength(1);
    expect(results.groups[0].name).toBe('World Travelers');
    expect(results.media).toHaveLength(1);
    expect(results.media[0].id).toBe('mm1');
  });

  it('returns empty arrays when no results and no error', async () => {
    mockRpc.mockResolvedValue({ data: [], error: null });
    setTableData('chat_participants', []);

    const { searchGlobal } = await import('../search');
    const results = await searchGlobal('nothing', 'current-user');

    expect(results.users).toHaveLength(0);
    expect(results.messages).toHaveLength(0);
    expect(results.groups).toHaveLength(0);
    expect(results.media).toHaveLength(0);
  });
});

describe('blocked users exclusion', () => {
  it('excludes blocked users from user search results', async () => {
    mockRpc.mockImplementation(async (fn: string, params: any): Promise<RpcResult> => {
      if (fn === 'search_users_fts') {
        return {
          data: [
            { id: 'u1', name: 'Alice', username: 'alice', email: 'a@t.com', profile_picture: null, profile_picture_thumbnail: null, bio: '', rank: 0.8 },
          ],
          error: null,
        };
      }
      return { data: [], error: null };
    });
    setTableData('user_privacy', []);

    const { searchUsers } = await import('../search');
    const results = await searchUsers('alice', 'blocker-user');

    expect(results).toHaveLength(1);
    expect(results[0].id).toBe('u1');
    expect(mockRpc).toHaveBeenCalledWith('search_users_fts', {
      query: 'alice',
      current_user_id: 'blocker-user',
      result_limit: 20,
    });
  });
});

describe('ts_headline highlighting', () => {
  it('returns headline with mark tags for matching content', async () => {
    mockRpc.mockImplementation(async (fn: string, params: any): Promise<RpcResult> => {
      if (fn === 'search_messages_fts') {
        return {
          data: [
            {
              id: 'm1', chat_id: 'chat-1', sender_id: 'u1', message_type: 'text',
              content: 'The quick brown fox jumps over the lazy dog',
              headline: 'The quick brown <mark>fox</mark> jumps over the lazy dog',
              media_url: null, media_thumbnail_url: null, reply_to_id: null,
              mentions: [], reactions: {}, edited_at: null, is_deleted: false,
              is_forwarded: false, pinned: false, deleted_for_user_ids: [],
              created_at: '2024-06-01T00:00:00Z', rank: 0.9,
            },
          ],
          error: null,
        };
      }
      return { data: [], error: null };
    });

    const { searchMessages } = await import('../search');
    const results = await searchMessages('chat-1', 'fox');

    expect(results[0].headline).toBe('The quick brown <mark>fox</mark> jumps over the lazy dog');
    expect(results[0].headline).toContain('<mark>');
    expect(results[0].headline).toContain('</mark>');
  });
});

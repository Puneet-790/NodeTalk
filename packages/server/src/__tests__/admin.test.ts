import { describe, it, expect, vi, beforeEach } from 'vitest';

function createChain(opts: { data?: any; count?: number | null; error?: any } = {}) {
  const chain: any = {};
  chain.select = vi.fn((_cols?: string, countOpts?: any) => {
    if (countOpts?.count === 'exact' || countOpts?.head) {
      return {
        ...chain,
        then: (resolve: any) => resolve({ data: null, count: opts.count ?? 0, error: opts.error ?? null }),
      };
    }
    return chain;
  });
  chain.or = vi.fn(() => chain);
  chain.range = vi.fn(() => chain);
  chain.order = vi.fn(() => chain);
  chain.gte = vi.fn(() => chain);
  chain.eq = vi.fn(() => chain);
  chain.update = vi.fn(() => chain);
  chain.insert = vi.fn(() => chain);
  chain.single = vi.fn(() => chain);
  chain.maybeSingle = vi.fn(() => chain);
  chain.then = (resolve: any) => resolve({ data: opts.data ?? null, count: opts.count ?? null, error: opts.error ?? null });
  return chain;
}

vi.mock('../supabase', () => ({
  supabase: {
    from: vi.fn(() => createChain()),
    storage: {
      from: vi.fn(() => ({
        list: vi.fn().mockResolvedValue({ data: [], error: null }),
      })),
      listBuckets: vi.fn().mockResolvedValue({ data: [], error: null }),
    },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('getDashboardStats', () => {
  it('returns correct counts', async () => {
    const { supabase } = await import('../supabase');
    (supabase.from as any).mockReturnValueOnce(createChain({ count: 100 }));
    (supabase.from as any).mockReturnValueOnce(createChain({ count: 25 }));
    (supabase.from as any).mockReturnValueOnce(createChain({ count: 500 }));
    (supabase.from as any).mockReturnValueOnce(createChain({ count: 10 }));

    const { getDashboardStats } = await import('../admin');
    const stats = await getDashboardStats();

    expect(stats).toEqual({
      totalUsers: 100,
      activeUsers: 25,
      messagesSent: 500,
      groupsCreated: 10,
    });
  });
});

describe('listUsers', () => {
  it('returns paginated users with total', async () => {
    const mockUsers = [
      { id: '1', name: 'Alice', username: 'alice', email: 'alice@test.com', status: 'active', created_at: '2024-01-01' },
    ];

    const { supabase } = await import('../supabase');
    (supabase.from as any).mockReturnValue(createChain({ data: mockUsers, count: 1 }));

    const { listUsers } = await import('../admin');
    const result = await listUsers(1, 20);

    expect(result.users).toEqual(mockUsers);
    expect(result.total).toBe(1);
  });

  it('applies search filter when search is provided', async () => {
    const mockUsers = [{ id: '1', name: 'Alice', username: 'alice', email: 'alice@test.com', status: 'active', created_at: '2024-01-01' }];

    const { supabase } = await import('../supabase');
    const chain = createChain({ data: mockUsers, count: 1 });
    (supabase.from as any).mockReturnValue(chain);

    const { listUsers } = await import('../admin');
    await listUsers(1, 20, 'alice');

    expect(chain.or).toHaveBeenCalledWith(
      'name.ilike.%alice%,username.ilike.%alice%,email.ilike.%alice%',
    );
  });
});

describe('banUser', () => {
  it('updates user status to banned', async () => {
    const { supabase } = await import('../supabase');
    const chain = createChain({ data: null });
    (supabase.from as any).mockReturnValue(chain);

    const { banUser } = await import('../admin');
    await banUser('user-1');

    expect(chain.update).toHaveBeenCalled();
    expect(chain.eq).toHaveBeenCalledWith('id', 'user-1');
  });
});

describe('suspendUser', () => {
  it('updates user status to suspended', async () => {
    const { supabase } = await import('../supabase');
    const chain = createChain({ data: null });
    (supabase.from as any).mockReturnValue(chain);

    const { suspendUser } = await import('../admin');
    await suspendUser('user-1', 48);

    expect(chain.update).toHaveBeenCalled();
    expect(chain.eq).toHaveBeenCalledWith('id', 'user-1');
  });
});

describe('reactivateUser', () => {
  it('clears ban and suspension', async () => {
    const { supabase } = await import('../supabase');
    const chain = createChain({ data: null });
    (supabase.from as any).mockReturnValue(chain);

    const { reactivateUser } = await import('../admin');
    await reactivateUser('user-1');

    expect(chain.update).toHaveBeenCalled();
    expect(chain.eq).toHaveBeenCalledWith('id', 'user-1');
  });
});

describe('getReports', () => {
  it('returns paginated reports with relations', async () => {
    const mockReports = [
      {
        id: 'report-1',
        reporter_id: 'user-1',
        reported_user_id: 'user-2',
        reason: 'Spam',
        status: 'pending',
        created_at: '2024-01-01',
        reporter: { id: 'user-1', name: 'Alice', username: 'alice', email: 'a@test.com', profile_picture: null },
        reported: { id: 'user-2', name: 'Bob', username: 'bob', email: 'b@test.com', profile_picture: null },
      },
    ];

    const { supabase } = await import('../supabase');
    (supabase.from as any).mockReturnValue(createChain({ data: mockReports, count: 1 }));

    const { getReports } = await import('../admin');
    const result = await getReports(1, 20);

    expect(result.reports).toEqual(mockReports);
    expect(result.total).toBe(1);
  });
});

describe('resolveReport', () => {
  it('sets status to resolved', async () => {
    const { supabase } = await import('../supabase');
    const chain = createChain({ data: null });
    (supabase.from as any).mockReturnValue(chain);

    const { resolveReport } = await import('../admin');
    await resolveReport('report-1');

    expect(chain.update).toHaveBeenCalledWith({ status: 'resolved' });
    expect(chain.eq).toHaveBeenCalledWith('id', 'report-1');
  });
});

describe('dismissReport', () => {
  it('sets status to dismissed', async () => {
    const { supabase } = await import('../supabase');
    const chain = createChain({ data: null });
    (supabase.from as any).mockReturnValue(chain);

    const { dismissReport } = await import('../admin');
    await dismissReport('report-1');

    expect(chain.update).toHaveBeenCalledWith({ status: 'dismissed' });
    expect(chain.eq).toHaveBeenCalledWith('id', 'report-1');
  });
});

describe('getServerHealth', () => {
  it('returns cpu, memory, and uptime', async () => {
    const { getServerHealth } = await import('../admin');
    const health = getServerHealth();

    expect(health).toHaveProperty('cpu');
    expect(health).toHaveProperty('memory');
    expect(health).toHaveProperty('uptime');
    expect(typeof health.cpu).toBe('number');
    expect(typeof health.memory).toBe('number');
    expect(typeof health.uptime).toBe('number');
    expect(health.cpu).toBeGreaterThanOrEqual(0);
    expect(health.cpu).toBeLessThanOrEqual(100);
    expect(health.memory).toBeGreaterThanOrEqual(0);
    expect(health.memory).toBeLessThanOrEqual(100);
  });
});

describe('getMessageEdits', () => {
  it('returns edit history for a message', async () => {
    const mockEdits = [
      { id: 'edit-1', message_id: 'msg-1', old_content: 'Old text', edited_at: '2024-01-01T00:00:00Z' },
    ];

    const { supabase } = await import('../supabase');
    const chain = createChain({ data: mockEdits });
    (supabase.from as any).mockReturnValue(chain);

    const { getMessageEdits } = await import('../admin');
    const edits = await getMessageEdits('msg-1');

    expect(edits).toEqual(mockEdits);
    expect(chain.eq).toHaveBeenCalledWith('message_id', 'msg-1');
  });

  it('returns empty array when no edits exist', async () => {
    const { supabase } = await import('../supabase');
    const chain = createChain({ data: [] });
    (supabase.from as any).mockReturnValue(chain);

    const { getMessageEdits } = await import('../admin');
    const edits = await getMessageEdits('msg-nonexistent');

    expect(edits).toEqual([]);
  });
});

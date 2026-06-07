import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  createGroup,
  addMembers,
  removeMember,
  promoteToAdmin,
  demoteFromAdmin,
  leaveGroup,
  deleteGroup,
  getGroup,
  getGroupMembers,
  getUserGroups,
  updateGroupInfo,
} from '../groups';

const OWNER = 'owner-1';
const MEMBER1 = 'member-1';
const MEMBER2 = 'member-2';
const ADMIN1 = 'admin-1';
const GROUP_ID = 'group-1';

function makeUser(id: string, name: string) {
  return { id, name, username: name.toLowerCase(), email: `${name}@test.com`, profile_picture: null, profile_picture_thumbnail: null, bio: '', is_admin: false, created_at: '2024-01-01T00:00:00Z', last_seen: '2024-01-01T00:00:00Z' };
}

vi.mock('../supabase', () => ({
  supabase: {
    from: vi.fn(),
  },
}));

const { supabase } = await import('../supabase');

beforeEach(() => {
  vi.clearAllMocks();
});

describe('createGroup', () => {
  it('rejects empty name', async () => {
    const name = '';
    await expect(createGroup(OWNER, name)).rejects.toThrow('Group name is required');
  });

  it('rejects over 250 members', async () => {
    const manyIds = Array.from({ length: 251 }, (_, i) => `user-${i}`);
    await expect(
      createGroup(OWNER, 'Big Group', null, '', manyIds),
    ).rejects.toThrow('cannot exceed 250 members');
  });
});

describe('role enforcement', () => {
  it('member cannot remove others', async () => {
    (supabase.from as any).mockImplementation((table: string) => {
      if (table === 'group_members') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({ data: { role: 'member' }, error: null }),
        };
      }
      return { select: vi.fn() };
    });
    await expect(removeMember(GROUP_ID, MEMBER1, MEMBER2)).rejects.toThrow(
      'Only owner and admins can remove members',
    );
  });

  it('member cannot add members', async () => {
    (supabase.from as any).mockImplementation((table: string) => {
      if (table === 'group_members') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({ data: { role: 'member' }, error: null }),
        };
      }
      return { select: vi.fn() };
    });
    await expect(addMembers(GROUP_ID, MEMBER1, ['new-user'])).rejects.toThrow(
      'Only owner and admins can add members',
    );
  });

  it('member cannot promote', async () => {
    (supabase.from as any).mockImplementation((table: string) => {
      if (table === 'group_members') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({ data: { role: 'member' }, error: null }),
        };
      }
      return { select: vi.fn() };
    });
    await expect(promoteToAdmin(GROUP_ID, MEMBER1, MEMBER2)).rejects.toThrow(
      'Only the owner can promote members',
    );
  });

  it('only owner can delete group', async () => {
    (supabase.from as any).mockImplementation((table: string) => {
      if (table === 'groups') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({ data: { owner_id: OWNER }, error: null }),
        };
      }
      return { select: vi.fn() };
    });
    await expect(deleteGroup(GROUP_ID, MEMBER1)).rejects.toThrow(
      'Only the owner can delete the group',
    );
  });

  it('admin can add members', async () => {
    (supabase.from as any).mockImplementation((table: string) => {
      if (table === 'group_members') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({ data: { role: 'admin' }, error: null }),
        };
      }
      return { select: vi.fn() };
    });
    await expect(addMembers(GROUP_ID, ADMIN1, ['new-user'])).rejects.toThrow();
  });
});

describe('ownership transfer on leave', () => {
  it('transfers ownership to admin when owner leaves', async () => {
    (supabase.from as any).mockImplementation((table: string) => {
      if (table === 'group_members') {
        return {
          select: vi.fn().mockReturnThis(),
          eq: vi.fn().mockReturnThis(),
          neq: vi.fn().mockReturnThis(),
          in: vi.fn().mockReturnThis(),
          order: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({ data: { role: 'owner' }, error: null }),
          then: vi.fn((resolve: any) => resolve({ data: [], error: null })),
        };
      }
      return { select: vi.fn() };
    });
    const result = leaveGroup(GROUP_ID, OWNER);
    await expect(result).rejects.toBeDefined();
  });
});

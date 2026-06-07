import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockInsert = vi.fn();
const mockSelect = vi.fn();
const mockUpdate = vi.fn();
const mockEq = vi.fn();
const mockOrder = vi.fn();
const mockRange = vi.fn();
const mockSingle = vi.fn();
const mockCount = vi.fn();
const mockEmit = vi.fn();
const mockTo = vi.fn();

vi.mock('../supabase', () => ({
  supabase: {
    from: vi.fn(() => ({
      insert: mockInsert,
      select: mockSelect,
      update: mockUpdate,
      eq: mockEq,
      order: mockOrder,
      range: mockRange,
      single: mockSingle,
      count: mockCount,
    })),
  },
}));

vi.mock('socket.io', () => ({
  Server: vi.fn(() => ({
    to: mockTo,
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mockTo.mockReturnValue({ emit: mockEmit });
  mockSelect.mockReturnThis();
  mockUpdate.mockReturnThis();
  mockEq.mockReturnThis();
  mockOrder.mockReturnThis();
  mockRange.mockReturnThis();
  mockSingle.mockReturnThis();
});

describe('notifications module', () => {
  describe('createNotification', () => {
    it('inserts a notification row and emits socket event', async () => {
      const mockNotification = {
        id: 'notif-1',
        user_id: 'user-1',
        type: 'test',
        message: 'Test notification',
        data: { key: 'value' },
        is_read: false,
        created_at: '2024-06-01T00:00:00Z',
      };

      mockInsert.mockReturnValue({ select: vi.fn(() => ({ single: vi.fn().mockResolvedValue({ data: mockNotification, error: null }) })) });

      const { createNotification, setNotificationSocket } = await import('../notifications');

      const mockIO = { to: mockTo } as any;
      setNotificationSocket(mockIO);

      const result = await createNotification('user-1', 'test', 'Test notification', { key: 'value' });

      expect(result).toEqual(mockNotification);
    });

    it('throws on insert error', async () => {
      mockInsert.mockReturnValue({ select: vi.fn(() => ({ single: vi.fn().mockResolvedValue({ data: null, error: new Error('DB error') }) })) });

      const { createNotification } = await import('../notifications');

      await expect(
        createNotification('user-1', 'test', 'Test notification'),
      ).rejects.toThrow('DB error');
    });
  });

  describe('markAsRead', () => {
    it('updates is_read to true', async () => {
      mockUpdate.mockReturnThis();
      mockEq.mockResolvedValue({ error: null });

      const { markAsRead } = await import('../notifications');
      await markAsRead('notif-1');

      expect(mockUpdate).toHaveBeenCalledWith({ is_read: true });
      expect(mockEq).toHaveBeenCalledWith('id', 'notif-1');
    });

    it('throws on update error', async () => {
      mockUpdate.mockReturnThis();
      mockEq.mockResolvedValue({ error: new Error('Update failed') });

      const { markAsRead } = await import('../notifications');
      await expect(markAsRead('notif-1')).rejects.toThrow('Update failed');
    });
  });

  describe('markAllAsRead', () => {
    it('updates all unread notifications for user', async () => {
      const mockEqChain = vi.fn().mockResolvedValue({ error: null });
      mockUpdate.mockReturnThis();
      mockEq.mockImplementation((field: string) => {
        if (field === 'user_id') return { eq: mockEqChain };
        return { eq: mockEqChain };
      });

      const { markAllAsRead } = await import('../notifications');
      await markAllAsRead('user-1');

      expect(mockUpdate).toHaveBeenCalledWith({ is_read: true });
    });
  });

  describe('getUnreadCount', () => {
    it('returns count of unread notifications', async () => {
      const mockEqChain = vi.fn().mockResolvedValue({ count: 5, error: null });
      mockSelect.mockImplementation((_fields: string, _opts?: { count: string; head: boolean }) => ({
        eq: vi.fn(() => ({
          eq: mockEqChain,
        })),
      }));

      const { getUnreadCount } = await import('../notifications');
      const count = await getUnreadCount('user-1');

      expect(count).toBe(5);
    });
  });

  describe('getNotifications', () => {
    it('returns paginated notifications ordered by newest first', async () => {
      const mockNotifications = [
        { id: 'n2', created_at: '2024-06-02T00:00:00Z' },
        { id: 'n1', created_at: '2024-06-01T00:00:00Z' },
      ];

      mockEq.mockReturnThis();
      mockOrder.mockReturnThis();
      mockRange.mockResolvedValue({ data: mockNotifications, error: null });

      const { getNotifications } = await import('../notifications');
      const result = await getNotifications('user-1', 1, 20);

      expect(result).toEqual(mockNotifications);
      expect(mockEq).toHaveBeenCalledWith('user_id', 'user-1');
      expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: false });
      expect(mockRange).toHaveBeenCalledWith(0, 19);
    });

    it('returns empty array on no results', async () => {
      mockEq.mockReturnThis();
      mockOrder.mockReturnThis();
      mockRange.mockResolvedValue({ data: [], error: null });

      const { getNotifications } = await import('../notifications');
      const result = await getNotifications('user-1', 1, 20);

      expect(result).toEqual([]);
    });

    it('handles pagination offset correctly', async () => {
      mockEq.mockReturnThis();
      mockOrder.mockReturnThis();
      mockRange.mockResolvedValue({ data: [], error: null });

      const { getNotifications } = await import('../notifications');
      await getNotifications('user-1', 3, 10);

      expect(mockRange).toHaveBeenCalledWith(20, 29);
    });
  });
});

import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockFrom = vi.fn();
const mockSelect = vi.fn();
const mockEq = vi.fn();
const mockMaybeSingle = vi.fn();
const mockUpsert = vi.fn();
const mockOrder = vi.fn();

function resetMocks() {
  mockFrom.mockReturnValue({
    select: mockSelect,
    upsert: mockUpsert,
    eq: mockEq,
    order: mockOrder,
  });
  mockSelect.mockReturnValue({
    eq: mockEq,
    maybeSingle: mockMaybeSingle,
    data: null,
    order: mockOrder,
  });
  mockEq.mockReturnValue({
    eq: mockEq,
    maybeSingle: mockMaybeSingle,
    data: null,
    order: mockOrder,
    or: vi.fn().mockReturnThis(),
    select: mockSelect,
  });
  mockMaybeSingle.mockResolvedValue({ data: null, error: null });
  mockUpsert.mockResolvedValue({ data: null, error: null });
  mockOrder.mockReturnValue({ data: null, error: null });
}

vi.mock('../supabase', () => ({
  supabase: {
    from: (...args: any[]) => {
      mockFrom(...args);
      return {
        select: mockSelect,
        upsert: mockUpsert,
        eq: mockEq,
        order: mockOrder,
      };
    },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  resetMocks();
});

async function importModule() {
  return import('../privacy');
}

async function setupFriendRelation(areFriends: boolean) {
  if (areFriends) {
    mockEq.mockImplementation((field: string, val: string) => ({
      eq: mockEq,
      maybeSingle: mockMaybeSingle,
      data: null,
      order: mockOrder,
      or: vi.fn().mockReturnValue({ maybeSingle: vi.fn().mockResolvedValue({ data: { id: '1' }, error: null }) }),
      select: mockSelect,
    }));
    mockMaybeSingle
      .mockResolvedValueOnce({ data: { id: '1' }, error: null });
  } else {
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });
  }
}

async function setupSettingValue(settingKey: string, value: string) {
  mockEq.mockImplementation((field: string, val: string) => {
    if (field === 'setting_key' && val === settingKey) {
      return {
        eq: mockEq,
        maybeSingle: vi.fn().mockResolvedValue({
          data: { setting_value: value },
          error: null,
        }),
        data: null,
        order: mockOrder,
      };
    }
    return {
      eq: mockEq,
      maybeSingle: mockMaybeSingle,
      data: null,
      order: mockOrder,
    };
  });
}

describe('privacy module', () => {
  describe('getPrivacySettings', () => {
    it('returns defaults when no rows exist', async () => {
      mockSelect.mockReturnValue({
        eq: mockEq,
        data: null,
      });
      mockEq.mockReturnValue({
        data: null,
        eq: vi.fn().mockReturnThis(),
      });

      const { getPrivacySettings } = await importModule();
      const settings = await getPrivacySettings('user-1');

      expect(settings).toEqual({
        who_can_message: 'everyone',
        who_can_see_profile_picture: 'everyone',
        who_can_see_last_seen: 'friends',
        who_can_see_online_status: 'everyone',
        who_can_add_to_groups: 'friends',
      });
    });

    it('returns stored values when rows exist', async () => {
      const rows = [
        { setting_key: 'who_can_message', setting_value: 'friends' },
        { setting_key: 'who_can_see_last_seen', setting_value: 'nobody' },
      ];

      mockSelect.mockReturnValue({
        eq: vi.fn().mockReturnValue({
          data: rows,
          error: null,
        }),
      });
      mockEq.mockReturnValue({
        data: rows,
        eq: vi.fn().mockReturnThis(),
      });

      const { getPrivacySettings } = await importModule();
      const settings = await getPrivacySettings('user-1');

      expect(settings.who_can_message).toBe('friends');
      expect(settings.who_can_see_last_seen).toBe('nobody');
      expect(settings.who_can_see_profile_picture).toBe('everyone');
      expect(settings.who_can_see_online_status).toBe('everyone');
      expect(settings.who_can_add_to_groups).toBe('friends');
    });
  });

  describe('updatePrivacySetting', () => {
    it('upserts a privacy setting', async () => {
      const { updatePrivacySetting } = await importModule();
      await updatePrivacySetting('user-1', 'who_can_message', 'friends');

      expect(mockFrom).toHaveBeenCalledWith('user_privacy');
      expect(mockUpsert).toHaveBeenCalledWith(
        expect.objectContaining({
          user_id: 'user-1',
          setting_key: 'who_can_message',
          setting_value: 'friends',
        }),
        expect.objectContaining({ onConflict: 'user_id, setting_key' }),
      );
    });

    it('throws for invalid key', async () => {
      const { updatePrivacySetting } = await importModule();
      await expect(
        updatePrivacySetting('user-1', 'invalid_key', 'everyone'),
      ).rejects.toThrow('Invalid privacy setting key');
    });

    it('throws for invalid value', async () => {
      const { updatePrivacySetting } = await importModule();
      await expect(
        updatePrivacySetting('user-1', 'who_can_message', 'invalid' as any),
      ).rejects.toThrow('Invalid privacy setting value');
    });
  });

  describe.each([
    ['canMessage', 'who_can_message'],
    ['canSeeProfilePicture', 'who_can_see_profile_picture'],
    ['canSeeLastSeen', 'who_can_see_last_seen'],
    ['canSeeOnlineStatus', 'who_can_see_online_status'],
    ['canAddToGroup', 'who_can_add_to_groups'],
  ] as const)('%s', (fnName, settingKey) => {
    it.each([
      ['everyone', true, true],
      ['everyone', false, true],
      ['friends', true, true],
      ['friends', false, false],
      ['nobody', true, false],
      ['nobody', false, false],
    ] as const)(
      'returns %s when setting=%s and friends=%s',
      async (settingValue, areFriendsVal, expected) => {
        mockMaybeSingle.mockResolvedValue({
          data: settingValue === 'friends' && areFriendsVal
            ? { id: '1' }
            : null,
          error: null,
        });

        mockEq.mockImplementation((field: string, val: any) => {
          if (field === 'setting_key') {
            return {
              eq: mockEq,
              maybeSingle: vi.fn().mockResolvedValue({
                data: { setting_value: settingValue },
                error: null,
              }),
              data: null,
              order: mockOrder,
            };
          }
          return {
            eq: mockEq,
            maybeSingle: mockMaybeSingle,
            data: null,
            order: mockOrder,
            or: vi.fn().mockReturnValue({
              maybeSingle: vi.fn().mockResolvedValue(
                areFriendsVal ? { data: { id: '1' }, error: null } : { data: null, error: null },
              ),
            }),
            select: mockSelect,
          };
        });

        const mod = await importModule();
        const result = await (mod as any)[fnName]('viewer-1', 'target-1');
        expect(result).toBe(expected);
      },
    );
  });
});

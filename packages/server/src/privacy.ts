import { supabase } from './supabase';

const SETTING_KEYS = [
  'who_can_message',
  'who_can_see_profile_picture',
  'who_can_see_last_seen',
  'who_can_see_online_status',
  'who_can_add_to_groups',
] as const;

const DEFAULTS: PrivacySettings = {
  who_can_message: 'everyone',
  who_can_see_profile_picture: 'everyone',
  who_can_see_last_seen: 'friends',
  who_can_see_online_status: 'everyone',
  who_can_add_to_groups: 'friends',
};

export interface PrivacySettings {
  who_can_message: 'everyone' | 'friends' | 'nobody';
  who_can_see_profile_picture: 'everyone' | 'friends' | 'nobody';
  who_can_see_last_seen: 'everyone' | 'friends' | 'nobody';
  who_can_see_online_status: 'everyone' | 'friends' | 'nobody';
  who_can_add_to_groups: 'everyone' | 'friends' | 'nobody';
}

export async function getPrivacySettings(userId: string): Promise<PrivacySettings> {
  const { data: rows } = await supabase
    .from('user_privacy')
    .select('setting_key, setting_value')
    .eq('user_id', userId);

  const stored = new Map((rows || []).map((r) => [r.setting_key, r.setting_value]));

  const settings = { ...DEFAULTS };
  for (const key of SETTING_KEYS) {
    if (stored.has(key)) {
      (settings as any)[key] = stored.get(key);
    }
  }

  return settings;
}

export async function updatePrivacySetting(
  userId: string,
  key: string,
  value: 'everyone' | 'friends' | 'nobody',
): Promise<void> {
  if (!SETTING_KEYS.includes(key as any)) {
    throw new Error(`Invalid privacy setting key: ${key}`);
  }
  if (!['everyone', 'friends', 'nobody'].includes(value)) {
    throw new Error(`Invalid privacy setting value: ${value}`);
  }

  const { error } = await supabase.from('user_privacy').upsert(
    {
      user_id: userId,
      setting_key: key,
      setting_value: value,
      updated_at: new Date().toISOString(),
    },
    {
      onConflict: 'user_id, setting_key',
    },
  );

  if (error) throw error;
}

async function areFriends(userId1: string, userId2: string): Promise<boolean> {
  const { data } = await supabase
    .from('friends')
    .select('id')
    .eq('user_id', userId1)
    .eq('friend_id', userId2)
    .maybeSingle();

  if (data) return true;

  const { data: reverse } = await supabase
    .from('friends')
    .select('id')
    .eq('user_id', userId2)
    .eq('friend_id', userId1)
    .maybeSingle();

  return !!reverse;
}

async function getSettingValue(userId: string, key: string): Promise<'everyone' | 'friends' | 'nobody'> {
  const { data } = await supabase
    .from('user_privacy')
    .select('setting_value')
    .eq('user_id', userId)
    .eq('setting_key', key)
    .maybeSingle();

  if (data) return data.setting_value as 'everyone' | 'friends' | 'nobody';
  return (DEFAULTS as any)[key] || 'everyone';
}

export async function canMessage(senderId: string, recipientId: string): Promise<boolean> {
  const value = await getSettingValue(recipientId, 'who_can_message');
  if (value === 'everyone') return true;
  if (value === 'nobody') return false;
  return areFriends(senderId, recipientId);
}

export async function canSeeProfilePicture(viewerId: string, targetId: string): Promise<boolean> {
  const value = await getSettingValue(targetId, 'who_can_see_profile_picture');
  if (value === 'everyone') return true;
  if (value === 'nobody') return false;
  return areFriends(viewerId, targetId);
}

export async function canSeeLastSeen(viewerId: string, targetId: string): Promise<boolean> {
  const value = await getSettingValue(targetId, 'who_can_see_last_seen');
  if (value === 'everyone') return true;
  if (value === 'nobody') return false;
  return areFriends(viewerId, targetId);
}

export async function canSeeOnlineStatus(viewerId: string, targetId: string): Promise<boolean> {
  const value = await getSettingValue(targetId, 'who_can_see_online_status');
  if (value === 'everyone') return true;
  if (value === 'nobody') return false;
  return areFriends(viewerId, targetId);
}

export async function canAddToGroup(inviterId: string, targetId: string): Promise<boolean> {
  const value = await getSettingValue(targetId, 'who_can_add_to_groups');
  if (value === 'everyone') return true;
  if (value === 'nobody') return false;
  return areFriends(inviterId, targetId);
}

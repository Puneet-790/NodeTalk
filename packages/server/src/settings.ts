import { supabase } from './supabase';

interface SettingsFields {
  theme?: 'light' | 'dark' | 'system';
  notification_sound?: boolean;
}

export async function getSettings(userId: string) {
  const { data, error } = await supabase
    .from('user_settings')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;

  if (!data) {
    const { data: newData, error: insertError } = await supabase
      .from('user_settings')
      .insert({ user_id: userId, theme: 'system', notification_sound: true })
      .select()
      .single();

    if (insertError) throw insertError;
    return newData;
  }

  return data;
}

export async function updateSettings(userId: string, fields: SettingsFields) {
  const { data, error } = await supabase
    .from('user_settings')
    .upsert(
      { user_id: userId, ...fields, updated_at: new Date().toISOString() },
      { onConflict: 'user_id' },
    )
    .select()
    .single();

  if (error) throw error;
  return data;
}

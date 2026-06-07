import { supabase } from './supabase';
import sharp from 'sharp';

interface ProfileFields {
  name?: string;
  username?: string;
  bio?: string;
}

export async function getProfile(userId: string) {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data;
}

export async function updateProfile(userId: string, fields: ProfileFields) {
  const { data, error } = await supabase
    .from('users')
    .update(fields)
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateProfilePicture(userId: string, file: Express.Multer.File) {
  const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedMimeTypes.includes(file.mimetype)) {
    throw new Error('Invalid file type. Only JPG, PNG, and WEBP are allowed.');
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error('File size exceeds 5MB limit.');
  }

  const ext = file.mimetype.split('/')[1];
  const fileName = `${userId}/${Date.now()}.${ext}`;
  const thumbFileName = `${userId}/${Date.now()}_thumb.webp`;

  const thumbnailBuffer = await sharp(file.buffer)
    .resize(200, 200, { fit: 'cover' })
    .webp({ quality: 80 })
    .toBuffer();

  const { data: originalData, error: originalError } = await supabase.storage
    .from('profiles')
    .upload(fileName, file.buffer, {
      contentType: file.mimetype,
      upsert: true,
    });

  if (originalError) throw originalError;

  const { data: thumbData, error: thumbError } = await supabase.storage
    .from('profiles')
    .upload(thumbFileName, thumbnailBuffer, {
      contentType: 'image/webp',
      upsert: true,
    });

  if (thumbError) throw thumbError;

  const { data: urlData } = supabase.storage
    .from('profiles')
    .getPublicUrl(fileName);

  const { data: thumbUrlData } = supabase.storage
    .from('profiles')
    .getPublicUrl(thumbFileName);

  const profilePicture = urlData.publicUrl;
  const profilePictureThumbnail = thumbUrlData.publicUrl;

  const { data, error: updateError } = await supabase
    .from('users')
    .update({ profile_picture: profilePicture, profile_picture_thumbnail: profilePictureThumbnail })
    .eq('id', userId)
    .select()
    .single();

  if (updateError) throw updateError;
  return data;
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('users')
    .select('id')
    .eq('username', username)
    .maybeSingle();

  if (error) throw error;
  return !data;
}

export async function createProfileFromAuth(
  userId: string,
  name: string,
  email: string,
) {
  const emailPrefix = email.split('@')[0];
  const sanitized = emailPrefix
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');

  let username = sanitized;
  const taken = await isUsernameAvailable(username);
  if (!taken) {
    const suffix = Math.random().toString(36).substring(2, 6);
    username = `${sanitized}${suffix}`;
  }

  const { data, error } = await supabase
    .from('users')
    .insert({
      id: userId,
      name,
      username,
      email,
      bio: '',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

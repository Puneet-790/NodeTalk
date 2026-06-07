import sharp from 'sharp';
import { supabase } from './supabase';

const ALLOWED_TYPES: Record<string, { maxSize: number; types: string[] }> = {
  image: {
    maxSize: 10 * 1024 * 1024,
    types: ['image/jpeg', 'image/png', 'image/webp'],
  },
  video: {
    maxSize: 50 * 1024 * 1024,
    types: ['video/mp4', 'video/quicktime'],
  },
  document: {
    maxSize: 50 * 1024 * 1024,
    types: [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    ],
  },
  audio: {
    maxSize: 20 * 1024 * 1024,
    types: ['audio/mpeg', 'audio/wav'],
  },
  gif: {
    maxSize: 10 * 1024 * 1024,
    types: ['image/gif'],
  },
  sticker: {
    maxSize: 1 * 1024 * 1024,
    types: ['image/webp', 'image/png'],
  },
};

export function getMediaType(mimetype: string): string | null {
  for (const [type, config] of Object.entries(ALLOWED_TYPES)) {
    if (config.types.includes(mimetype)) return type;
  }
  return null;
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  mediaType?: string;
}

export function validateFile(mimetype: string, size: number): ValidationResult {
  const mediaType = getMediaType(mimetype);
  if (!mediaType) {
    return { valid: false, error: 'File type not allowed' };
  }
  const config = ALLOWED_TYPES[mediaType];
  if (size > config.maxSize) {
    const maxMB = Math.floor(config.maxSize / (1024 * 1024));
    return { valid: false, error: `File size exceeds ${maxMB}MB limit` };
  }
  return { valid: true, mediaType };
}

export async function uploadFile(
  bucket: string,
  path: string,
  buffer: Buffer,
  mimetype: string,
): Promise<string> {
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, buffer, {
      contentType: mimetype,
      upsert: true,
    });

  if (error) throw new Error(error.message);

  const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(path);
  return urlData.publicUrl;
}

export async function uploadImage(
  bucket: string,
  path: string,
  buffer: Buffer,
  mimetype: string,
): Promise<{ url: string; thumbnailUrl: string }> {
  const url = await uploadFile(bucket, path, buffer, mimetype);

  const ext = path.split('.').pop() || 'jpg';
  const thumbPath = path.replace(`.${ext}`, '_thumb.webp');

  const thumbnailBuffer = await sharp(buffer)
    .resize(200, 200, { fit: 'cover' })
    .webp({ quality: 80 })
    .toBuffer();

  const thumbnailUrl = await uploadFile(bucket, thumbPath, thumbnailBuffer, 'image/webp');

  return { url, thumbnailUrl };
}

export async function generateSignedUploadUrl(bucket: string, path: string) {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUploadUrl(path);

  if (error) throw new Error(error.message);
  return data;
}

export async function getSignedUrl(bucket: string, path: string) {
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, 3600);

  if (error) throw new Error(error.message);
  return data.signedUrl;
}

export async function getChatMedia(chatId: string, type?: string) {
  let query = supabase
    .from('messages')
    .select(
      'id, chat_id, sender_id, message_type, content, media_url, media_thumbnail_url, created_at',
    )
    .eq('chat_id', chatId)
    .eq('is_deleted', false)
    .not('media_url', 'is', null)
    .order('created_at', { ascending: false });

  if (type && type !== 'all') {
    query = query.eq('message_type', type);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

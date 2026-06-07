import { describe, it, expect, vi, beforeEach } from 'vitest';
import { validateFile, uploadFile, uploadImage, getChatMedia, getMediaType } from '../media';

const mockUpload = vi.fn();
const mockGetPublicUrl = vi.fn();

vi.mock('../supabase', () => ({
  supabase: {
    storage: {
      from: vi.fn(() => ({
        upload: mockUpload,
        getPublicUrl: mockGetPublicUrl,
      })),
    },
    from: vi.fn(),
  },
}));

vi.mock('sharp', () => ({
  default: vi.fn(() => ({
    resize: vi.fn().mockReturnThis(),
    webp: vi.fn().mockReturnThis(),
    toBuffer: vi.fn().mockResolvedValue(Buffer.from('mock-thumbnail-webp')),
  })),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

describe('getMediaType', () => {
  it.each([
    ['image/jpeg', 'image'],
    ['image/png', 'image'],
    ['image/webp', 'image'],
    ['video/mp4', 'video'],
    ['video/quicktime', 'video'],
    ['audio/mpeg', 'audio'],
    ['audio/wav', 'audio'],
    ['image/gif', 'gif'],
    ['application/pdf', 'document'],
    ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'document'],
    ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'document'],
    ['application/vnd.openxmlformats-officedocument.presentationml.presentation', 'document'],
  ])('maps %s to %s', (mimetype, expected) => {
    expect(getMediaType(mimetype)).toBe(expected);
  });

  it.each([
    'text/plain',
    'application/octet-stream',
    'image/svg+xml',
    'text/html',
    'application/json',
    'image/tiff',
  ])('rejects %s', (mimetype) => {
    expect(getMediaType(mimetype)).toBeNull();
  });
});

describe('validateFile', () => {
  it.each([
    ['image/jpeg', 'image'],
    ['image/png', 'image'],
    ['image/webp', 'image'],
    ['video/mp4', 'video'],
    ['video/quicktime', 'video'],
    ['audio/mpeg', 'audio'],
    ['audio/wav', 'audio'],
    ['image/gif', 'gif'],
    ['application/pdf', 'document'],
    ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'document'],
  ])('accepts %s within size limit', (mimetype, expectedType) => {
    const result = validateFile(mimetype, 1024);
    expect(result.valid).toBe(true);
    expect(result.mediaType).toBe(expectedType);
  });

  it.each([
    'text/plain',
    'application/octet-stream',
    'image/svg+xml',
    'text/html',
  ])('rejects %s', (mimetype) => {
    const result = validateFile(mimetype, 1024);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('File type not allowed');
  });

  it('rejects image over 10MB', () => {
    const result = validateFile('image/jpeg', 11 * 1024 * 1024);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('File size exceeds 10MB limit');
  });

  it('accepts image at exactly 10MB', () => {
    const result = validateFile('image/jpeg', 10 * 1024 * 1024);
    expect(result.valid).toBe(true);
  });

  it('rejects video over 50MB', () => {
    const result = validateFile('video/mp4', 51 * 1024 * 1024);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('File size exceeds 50MB limit');
  });

  it('accepts video at exactly 50MB', () => {
    const result = validateFile('video/mp4', 50 * 1024 * 1024);
    expect(result.valid).toBe(true);
  });

  it('rejects audio over 20MB', () => {
    const result = validateFile('audio/mpeg', 21 * 1024 * 1024);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('File size exceeds 20MB limit');
  });

  it('rejects document over 50MB', () => {
    const result = validateFile('application/pdf', 51 * 1024 * 1024);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('File size exceeds 50MB limit');
  });

  it('rejects gif over 10MB', () => {
    const result = validateFile('image/gif', 11 * 1024 * 1024);
    expect(result.valid).toBe(false);
    expect(result.error).toBe('File size exceeds 10MB limit');
  });
});

describe('uploadFile', () => {
  it('uploads a file and returns public URL', async () => {
    mockUpload.mockResolvedValue({ data: { path: 'user/file.jpg' }, error: null });
    mockGetPublicUrl.mockReturnValue({ data: { publicUrl: 'https://example.com/user/file.jpg' } });

    const url = await uploadFile('chat-media', 'user/file.jpg', Buffer.from('test'), 'image/jpeg');
    expect(url).toBe('https://example.com/user/file.jpg');
    expect(mockUpload).toHaveBeenCalledWith('user/file.jpg', Buffer.from('test'), {
      contentType: 'image/jpeg',
      upsert: true,
    });
    expect(mockGetPublicUrl).toHaveBeenCalledWith('user/file.jpg');
  });

  it('throws on upload error', async () => {
    mockUpload.mockResolvedValue({ data: null, error: { message: 'Upload failed' } });

    await expect(
      uploadFile('chat-media', 'user/file.jpg', Buffer.from('test'), 'image/jpeg'),
    ).rejects.toThrow('Upload failed');
  });
});

describe('uploadImage', () => {
  it('uploads image and generates 200x200 webp thumbnail', async () => {
    mockUpload
      .mockResolvedValueOnce({ data: { path: 'user/photo.jpg' }, error: null })
      .mockResolvedValueOnce({ data: { path: 'user/photo_thumb.webp' }, error: null });
    mockGetPublicUrl
      .mockReturnValueOnce({ data: { publicUrl: 'https://example.com/user/photo.jpg' } })
      .mockReturnValueOnce({ data: { publicUrl: 'https://example.com/user/photo_thumb.webp' } });

    const result = await uploadImage('chat-media', 'user/photo.jpg', Buffer.from('raw-image'), 'image/jpeg');

    expect(result).toEqual({
      url: 'https://example.com/user/photo.jpg',
      thumbnailUrl: 'https://example.com/user/photo_thumb.webp',
    });

    const { default: sharpMock } = await import('sharp');
    expect(sharpMock).toHaveBeenCalledWith(Buffer.from('raw-image'));
    const sharpInstance = (sharpMock as any).mock.results[0].value;
    expect(sharpInstance.resize).toHaveBeenCalledWith(200, 200, { fit: 'cover' });
    expect(sharpInstance.webp).toHaveBeenCalledWith({ quality: 80 });

    expect(mockUpload).toHaveBeenCalledTimes(2);
    expect(mockUpload).toHaveBeenNthCalledWith(
      2,
      'user/photo_thumb.webp',
      Buffer.from('mock-thumbnail-webp'),
      { contentType: 'image/webp', upsert: true },
    );
  });
});

describe('getChatMedia', () => {
  const mockData = [
    {
      id: '1',
      chat_id: 'chat-123',
      sender_id: 'user-1',
      message_type: 'image',
      content: null,
      media_url: 'https://example.com/img1.jpg',
      media_thumbnail_url: 'https://example.com/img1_thumb.jpg',
      created_at: '2024-06-01T00:00:00Z',
    },
    {
      id: '2',
      chat_id: 'chat-123',
      sender_id: 'user-2',
      message_type: 'video',
      content: null,
      media_url: 'https://example.com/vid1.mp4',
      media_thumbnail_url: null,
      created_at: '2024-06-02T00:00:00Z',
    },
  ];

  function createQueryMock(result: { data: any; error: any }) {
    const builder: any = {};
    builder.select = vi.fn(() => builder);
    builder.eq = vi.fn(() => builder);
    builder.not = vi.fn(() => builder);
    builder.order = vi.fn(() => builder);
    builder.then = (resolve: (v: any) => void, reject: (e: any) => void) => {
      if (result.error) {
        reject(result.error);
      } else {
        resolve(result);
      }
    };
    return builder;
  }

  it('returns media for a chat', async () => {
    const queryMock = createQueryMock({ data: mockData, error: null });

    const { supabase } = await import('../supabase');
    (supabase.from as any).mockReturnValue({ select: queryMock.select });

    const result = await getChatMedia('chat-123');

    expect(result).toEqual(mockData);
    expect(supabase.from).toHaveBeenCalledWith('messages');
    expect(queryMock.select).toHaveBeenCalledWith(
      'id, chat_id, sender_id, message_type, content, media_url, media_thumbnail_url, created_at',
    );
    expect(queryMock.eq).toHaveBeenCalledWith('chat_id', 'chat-123');
    expect(queryMock.eq).toHaveBeenCalledWith('is_deleted', false);
    expect(queryMock.not).toHaveBeenCalledWith('media_url', 'is', null);
    expect(queryMock.order).toHaveBeenCalledWith('created_at', { ascending: false });
  });

  it('filters by type when provided', async () => {
    const queryMock = createQueryMock({ data: [mockData[0]], error: null });

    const { supabase } = await import('../supabase');
    (supabase.from as any).mockReturnValue({ select: queryMock.select });

    const result = await getChatMedia('chat-123', 'image');

    expect(result).toHaveLength(1);
    expect(result[0].message_type).toBe('image');
    expect(queryMock.eq).toHaveBeenCalledWith('message_type', 'image');
  });

  it('throws on query error', async () => {
    const queryMock = createQueryMock({ data: null, error: new Error('DB error') });

    const { supabase } = await import('../supabase');
    (supabase.from as any).mockReturnValue({ select: queryMock.select });

    await expect(getChatMedia('chat-123')).rejects.toThrow('DB error');
  });
});

import sharp from 'sharp';
import { supabase } from './supabase';

interface Sticker {
  id: string;
  url: string;
  emoji: string;
}

interface StickerPack {
  name: string;
  emoji: string;
  stickers: { emoji: string; color: string }[];
}

const STICKER_PACKS: StickerPack[] = [
  {
    name: 'Reactions',
    emoji: '😊',
    stickers: [
      { emoji: '😊', color: '#FFD700' },
      { emoji: '😂', color: '#FF6B6B' },
      { emoji: '❤️', color: '#FF4081' },
      { emoji: '👍', color: '#4CAF50' },
      { emoji: '🔥', color: '#FF5722' },
      { emoji: '💯', color: '#2196F3' },
    ],
  },
  {
    name: 'Cats',
    emoji: '🐱',
    stickers: [
      { emoji: '🐱', color: '#FFB74D' },
      { emoji: '😺', color: '#FFD54F' },
      { emoji: '😸', color: '#FFCC80' },
      { emoji: '😻', color: '#F48FB1' },
    ],
  },
];

function generateSvg(emoji: string, color: string, size: number = 128): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" rx="16" fill="${color}" />
    <text x="50%" y="50%" dominant-baseline="central" text-anchor="middle" font-size="${size * 0.6}">${emoji}</text>
  </svg>`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function seedStickers(): Promise<void> {
  const { data: existing } = await supabase
    .from('sticker_packs')
    .select('id')
    .limit(1);

  if (existing && existing.length > 0) {
    return;
  }

  for (const pack of STICKER_PACKS) {
    const stickerRecords: Sticker[] = [];

    for (const sticker of pack.stickers) {
      const svg = generateSvg(sticker.emoji, sticker.color);
      const buffer = await sharp(Buffer.from(svg)).png().toBuffer();

      const stickerId = `${pack.name.toLowerCase()}-${sticker.emoji.codePointAt(0)?.toString(16)}`;
      const path = `built-in/${stickerId}.png`;

      const { error: uploadErr } = await supabase.storage
        .from('stickers')
        .upload(path, buffer, {
          contentType: 'image/png',
          upsert: true,
        });

      if (uploadErr) throw new Error(`Failed to upload sticker: ${uploadErr.message}`);

      const { data: urlData } = supabase.storage.from('stickers').getPublicUrl(path);

      stickerRecords.push({
        id: stickerId,
        url: urlData.publicUrl,
        emoji: sticker.emoji,
      });

      await sleep(100);
    }

    const { error: insertErr } = await supabase.from('sticker_packs').insert({
      name: pack.name,
      stickers: stickerRecords,
    });

    if (insertErr) throw new Error(`Failed to insert sticker pack: ${insertErr.message}`);
  }
}

if (require.main === module) {
  seedStickers().then(() => {
    console.log('Sticker packs seeded successfully');
    process.exit(0);
  }).catch((err) => {
    console.error('Failed to seed stickers:', err);
    process.exit(1);
  });
}

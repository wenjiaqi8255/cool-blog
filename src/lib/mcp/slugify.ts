/**
 * Generate URL-safe slugs from article titles.
 * Handles Chinese via pinyin conversion, Latin via normalization.
 */

import { pinyin } from 'pinyin-pro';

/**
 * Generate a URL-safe slug from a title.
 * - Converts Chinese characters to pinyin (no tones)
 * - Normalizes Latin Unicode (NFD) and removes diacritics
 * - Lowercases and hyphen-joins words
 * - Falls back to timestamp-based slug for empty results
 *
 * @param title - The article title to convert
 * @returns URL-safe slug string
 *
 * @example
 * generateSlug('Hello World') // 'hello-world'
 * generateSlug('我的文章') // 'wo-de-wen-zhang'
 * generateSlug('Chromium userDataDir 漫游指南') // 'chromium-userdatadir-man-you-zhi-nan'
 */
export function generateSlug(title: string): string {
  const slug = title
    .split('')
    .map((char) => {
      // CJK Unified Ideographs and extensions — convert to pinyin
      const code = char.codePointAt(0)!;
      if (
        (code >= 0x4e00 && code <= 0x9fff) ||
        (code >= 3400 && code <= 0x4dbf) ||
        (code >= 0x20000 && code <= 0x2a6df)
      ) {
        return pinyin(char, { toneType: 'none', type: 'array' }).join(' ') + ' ';
      }
      return char;
    })
    .join('')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();

  // Fallback: if slug is empty (e.g. title is all special chars), use timestamp
  if (!slug) {
    return `post-${Date.now()}`;
  }

  return slug;
}

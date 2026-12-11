import manifest from '../generated/covers.json';

export type CoverRatio = '1x1' | '2x1' | '1x2';
export type CoverOrientation = 'landscape' | 'portrait' | 'square';

export interface CoverEntry {
  kind: 'product' | 'terminal' | 'session' | 'diagram';
  orientation: CoverOrientation;
  alt: string;
  fit: 'cover' | 'contain';
  images: Record<CoverRatio, string>;
}

const covers = manifest.covers as Record<string, CoverEntry>;

export function getCover(slug: string): CoverEntry | null {
  return covers[slug] ?? null;
}

/**
 * Picks the derivative that matches the card orientation. The layout planner
 * prefers slots with the same orientation, so this usually avoids a crop.
 */
export function coverForOrientation(slug: string, orientation: CoverOrientation): string | null {
  const cover = getCover(slug);
  if (!cover) return null;
  const ratio: CoverRatio =
    orientation === 'portrait' ? '1x2' : orientation === 'square' ? '1x1' : '2x1';
  return cover.images[ratio];
}

/**
 * Picks the derivative whose aspect ratio matches the explicit grid slot.
 */
export function coverForSlot(slug: string, w: number, h: number): string | null {
  const cover = getCover(slug);
  if (!cover) return null;
  const ratio: CoverRatio = w > h ? '2x1' : h > w ? '1x2' : '1x1';
  return cover.images[ratio];
}

export function coverCount(): number {
  return Object.keys(covers).length;
}
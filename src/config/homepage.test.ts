import { describe, expect, it } from 'vitest';
import type { Article } from '../lib/articles';
import { now } from './now';
import {
  buildHomepageCards,
  HOMEPAGE_A2_SLOTS,
  HOMEPAGE_ARTICLE_SLUGS,
} from './homepage';

function makeArticle(slug: string, overrides: Partial<Article> = {}): Article {
  return {
    id: 1,
    title: `Title for ${slug}`,
    slug,
    date: new Date('2026-12-03T12:00:00Z'),
    tags: ['Project', 'Product'],
    excerpt: 'This excerpt should stay in the modal, not on homepage cards.',
    body: 'Body text',
    image: null,
    series: null,
    series_order: null,
    status: 'published',
    deleted_at: null,
    created_at: new Date('2026-12-03T12:00:00Z'),
    updated_at: new Date('2026-12-03T12:00:00Z'),
    ...overrides,
  };
}

describe('HOMEPAGE_A2_SLOTS', () => {
  it('fills a complete 4x10 grid with zero overlaps and zero holes', () => {
    const occupied = new Set<string>();

    for (const slot of HOMEPAGE_A2_SLOTS) {
      const { col, row, w, h } = slot.placement;
      expect(col).toBeGreaterThanOrEqual(1);
      expect(col + w - 1).toBeLessThanOrEqual(4);
      expect(row).toBeGreaterThanOrEqual(1);
      expect(row + h - 1).toBeLessThanOrEqual(10);

      for (let r = row; r < row + h; r += 1) {
        for (let c = col; c < col + w; c += 1) {
          const key = `${r},${c}`;
          expect(occupied.has(key), `overlap at ${key}`).toBe(false);
          occupied.add(key);
        }
      }
    }

    expect(occupied.size).toBe(40);
    for (let r = 1; r <= 10; r += 1) {
      for (let c = 1; c <= 4; c += 1) {
        expect(occupied.has(`${r},${c}`), `hole at ${r},${c}`).toBe(true);
      }
    }
  });

  it('contains 13 articles (11 image + 2 text) and 7 functional/quiet tiles', () => {
    const articleSlots = HOMEPAGE_A2_SLOTS.filter((slot) => slot.kind === 'article');
    const functionalSlots = HOMEPAGE_A2_SLOTS.filter((slot) => slot.kind !== 'article');

    expect(articleSlots).toHaveLength(13);
    expect(articleSlots.filter((slot) => slot.media === 'image')).toHaveLength(11);
    expect(articleSlots.filter((slot) => slot.media === 'text')).toHaveLength(2);
    expect(functionalSlots).toHaveLength(7);
  });

  it('keeps at most 4 articles per 900px screen band (380px row height)', () => {
    const rowHeight = 380;
    const gap = 4;
    const screenHeight = 900;
    const articleSlots = HOMEPAGE_A2_SLOTS.filter((slot) => slot.kind === 'article');

    for (let screen = 0; screen < 4; screen += 1) {
      const minY = screen * screenHeight;
      const maxY = (screen + 1) * screenHeight;
      const visible = articleSlots.filter((slot) => {
        const top = (slot.placement.row - 1) * (rowHeight + gap);
        const bottom = top + slot.placement.h * rowHeight + (slot.placement.h - 1) * gap;
        // Count cards whose main visual presence (>=120px) falls in this viewport band.
        const overlap = Math.min(bottom, maxY) - Math.max(top, minY);
        return overlap >= 120;
      });
      expect(visible.length, `screen ${screen + 1}`).toBeLessThanOrEqual(4);
    }
  });
});

describe('buildHomepageCards', () => {
  it('maps covers by slot ratio and omits excerpts from homepage article cards', () => {
    const articles = HOMEPAGE_ARTICLE_SLUGS.map((slug) => makeArticle(slug));
    const cards = buildHomepageCards({
      articles,
      recentArticles: [makeArticle('recent-1')],
      totalPublishedCount: 61,
      githubActivity: null,
      visitorCount: 15,
      now,
    });

    expect(cards).toHaveLength(20);

    const byId = new Map(cards.map((card) => [card.id, card]));
    expect(byId.get('hummy')?.props.image).toBe('/images/covers/hummy/1x1.webp');
    expect(byId.get('preference-finder')?.props.image).toBe('/images/covers/preference-finder/2x1.webp');
    expect(byId.get('manitodo')?.props.image).toBe('/images/covers/manitodo/1x2.webp');
    expect(byId.get('mabot')?.props.image).toBe('/images/covers/mabot/1x2.webp');
    expect(byId.get('vibetrip-x-cloudflare')?.props.image).toBe('/images/covers/vibetrip-x-cloudflare/2x1.webp');
    expect(byId.get('livelylearn')?.props.image).toBe('/images/covers/livelylearn/1x1.webp');
    expect(byId.get('browser-harness-guide')?.type).toBe('text');
    expect(byId.get('build-mcp-server-for-your-app')?.type).toBe('text');

    for (const slug of HOMEPAGE_ARTICLE_SLUGS) {
      expect(byId.get(slug)?.props.body).toBeUndefined();
    }

    expect(byId.get('archive')?.props.count).toBe('61');
    expect(byId.get('all-articles-banner')?.props.countText).toBe('61 篇');
    expect(byId.get('visitor-stats')?.props.value).toBe('15');
  });
});

import { expect, test, type Page } from '@playwright/test';

interface SlotBox {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

interface BoardMetrics {
  columns: number;
  gap: number;
  columnWidth: number;
  rowHeight: number;
  boardWidth: number;
  boardHeight: number;
  slots: SlotBox[];
}

async function loadHome(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('.bento-board').waitFor();

  // Trigger lazy loading below the fold, then decode every image so the
  // naturalWidth assertions are deterministic.
  await page.evaluate(async () => {
    window.scrollTo(0, document.body.scrollHeight);
    await new Promise((resolve) => setTimeout(resolve, 500));
    window.scrollTo(0, 0);
    await Promise.all(
      [...document.images].map((image) => image.decode().catch(() => null))
    );
  });
}

async function readBoard(page: Page): Promise<BoardMetrics> {
  return page.evaluate(() => {
    const board = document.querySelector('.bento-board');
    if (!(board instanceof HTMLElement)) throw new Error('Missing .bento-board');

    const style = getComputedStyle(board);
    const rect = board.getBoundingClientRect();
    const columns = style.gridTemplateColumns.split(' ').length;
    const columnWidth = Number.parseFloat(style.gridTemplateColumns.split(' ')[0]);
    const rowHeight = Number.parseFloat(style.gridAutoRows);
    const gap = Number.parseFloat(style.gap);

    const slots = [...document.querySelectorAll('.bento-slot')].map((element) => {
      const slot = element as HTMLElement;
      const slotRect = slot.getBoundingClientRect();
      return {
        id: slot.dataset.cardId ?? '',
        type: slot.dataset.cardType ?? '',
        x: slotRect.left - rect.left,
        y: slotRect.top - rect.top,
        width: slotRect.width,
        height: slotRect.height,
      };
    });

    return {
      columns,
      gap,
      columnWidth,
      rowHeight,
      boardWidth: rect.width,
      boardHeight: rect.height,
      slots,
    };
  });
}

function assertGridIsComplete(metrics: BoardMetrics): void {
  const { columns, columnWidth, rowHeight, gap, slots } = metrics;
  const allowed = columns === 4
    ? new Set(['1x1', '2x1', '1x2', '2x2', '4x1'])
    : new Set(['2x1', '1x1', '1x2', '2x2']);

  const occupied = new Set<string>();
  let maxRow = 0;

  for (const slot of slots) {
    const col = Math.round(slot.x / (columnWidth + gap));
    const row = Math.round(slot.y / (rowHeight + gap));
    const w = Math.round((slot.width + gap) / (columnWidth + gap));
    const h = Math.round((slot.height + gap) / (rowHeight + gap));

    expect(Math.abs(slot.x - col * (columnWidth + gap))).toBeLessThan(1.5);
    expect(Math.abs(slot.y - row * (rowHeight + gap))).toBeLessThan(1.5);
    expect(allowed.has(`${w}x${h}`), `unexpected footprint ${w}x${h} for ${slot.id}`).toBe(true);
    expect(col + w).toBeLessThanOrEqual(columns);

    maxRow = Math.max(maxRow, row + h);
    for (let r = row; r < row + h; r += 1) {
      for (let c = col; c < col + w; c += 1) {
        const key = `${r},${c}`;
        expect(occupied.has(key), `overlap at ${key}`).toBe(false);
        occupied.add(key);
      }
    }
  }

  expect(slots).toHaveLength(20);
  for (let r = 0; r < maxRow; r += 1) {
    for (let c = 0; c < columns; c += 1) {
      expect(occupied.has(`${r},${c}`), `hole at ${r},${c}`).toBe(true);
    }
  }
}

test.describe('bento board geometry (A2)', () => {
  test('desktop: 4 columns, 380px row height, 20 slots, 100% coverage', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await loadHome(page);
    const metrics = await readBoard(page);

    expect(metrics.columns).toBe(4);
    expect(metrics.gap).toBe(4);
    expect(metrics.columnWidth).toBeCloseTo(377, 0);
    expect(metrics.rowHeight).toBe(380);
    assertGridIsComplete(metrics);

    // Every 900px screen band should display at most 4 articles.
    const articleSlots = metrics.slots.filter((slot) => slot.type === 'image' || slot.type === 'text');
    expect(articleSlots).toHaveLength(13);
    for (let screen = 0; screen < 4; screen += 1) {
      const minY = screen * 900;
      const maxY = (screen + 1) * 900;
      const visible = articleSlots.filter((slot) => {
        const overlap = Math.min(slot.y + slot.height, maxY) - Math.max(slot.y, minY);
        return overlap >= 120;
      });
      expect(visible.length, `screen ${screen + 1}`).toBeLessThanOrEqual(4);
    }
  });

  test('tablet: two columns, still complete without holes', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 1000 });
    await loadHome(page);
    const metrics = await readBoard(page);

    expect(metrics.columns).toBe(2);
    expect(metrics.rowHeight).toBe(300);
    assertGridIsComplete(metrics);
  });

  test('mobile: one column, no horizontal overflow', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await loadHome(page);
    const metrics = await readBoard(page);

    expect(metrics.columns).toBe(1);
    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth);
    expect(metrics.slots).toHaveLength(20);
  });

  test('every image card has a loaded, described cover', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await loadHome(page);

    const images = page.locator('.bento-slot[data-card-type="image"] img');
    const count = await images.count();
    expect(count).toBe(11);

    for (let index = 0; index < count; index += 1) {
      const image = images.nth(index);
      const info = await image.evaluate((element) => {
        const img = element as HTMLImageElement;
        return {
          complete: img.complete,
          naturalWidth: img.naturalWidth,
          alt: img.getAttribute('alt') ?? '',
          src: img.getAttribute('src') ?? '',
        };
      });
      expect(info.complete).toBe(true);
      expect(info.naturalWidth).toBeGreaterThan(0);
      expect(info.alt.length).toBeGreaterThan(0);
      expect(info.src).toContain('/images/covers/');
    }
  });

  test('homepage article cards omit excerpts and stay inside their slots', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await loadHome(page);

    const copiesCount = await page.locator('.bento-slot[data-card-type="image"] .copy, .bento-slot[data-card-type="text"] .copy').count();
    expect(copiesCount).toBe(0);

    const overflows = await page.evaluate(() =>
      [...document.querySelectorAll('.bento-slot')].map((slot) => {
        const card = slot.querySelector('.card, .stat-tile');
        const headline = slot.querySelector('.headline');
        if (!card || !headline) return 0;
        const cardRect = card.getBoundingClientRect();
        const headlineRect = headline.getBoundingClientRect();
        return Math.max(0, headlineRect.bottom - cardRect.bottom);
      })
    );

    expect(Math.max(...overflows)).toBeLessThanOrEqual(1);
  });

  test('text cards and quiet tiles keep a readable contrast ratio', async ({ page }) => {
    await page.setViewportSize({ width: 1600, height: 1000 });
    await loadHome(page);

    const pairs = await page.evaluate(() => {
      const selectors = [
        ['.bento-slot[data-card-type="text"] .card', '.headline'],
        ['.bento-slot[data-card-type="text"] .card', '.meta-row'],
        ['.bento-slot[data-card-type="now-tile"] .card', '.now-tile-text'],
        ['.bento-slot[data-card-type="now"] .card', '.now-text'],
        ['.bento-slot[data-card-type="quote"] .card', 'blockquote'],
        ['.bento-slot[data-card-type="archive"] .card', '.big-number'],
      ] as const;

      const results: Array<{ background: string; foreground: string }> = [];
      for (const [cardSelector, textSelector] of selectors) {
        for (const card of document.querySelectorAll(cardSelector)) {
          const text = card.querySelector(textSelector);
          if (!text) continue;
          results.push({
            background: getComputedStyle(card).backgroundColor,
            foreground: getComputedStyle(text).color,
          });
        }
      }
      return results;
    });

    expect(pairs.length).toBeGreaterThan(0);

    const parse = (value: string): [number, number, number] => {
      const match = value.match(/rgba?\(([^)]+)\)/);
      if (!match) return [0, 0, 0];
      const [r, g, b] = match[1].split(',').map(Number);
      return [r, g, b];
    };
    const channel = (value: number): number => {
      const c = value / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    };
    const luminance = ([r, g, b]: [number, number, number]): number =>
      0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
    const contrast = (a: [number, number, number], b: [number, number, number]): number => {
      const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
      return (light + 0.05) / (dark + 0.05);
    };

    for (const pair of pairs) {
      expect(contrast(parse(pair.foreground), parse(pair.background))).toBeGreaterThanOrEqual(4.5);
    }
  });
});

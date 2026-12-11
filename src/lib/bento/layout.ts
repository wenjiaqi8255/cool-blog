/**
 * Bento layout planner.
 *
 * The grid is a square module: one column wide is one row tall, so every card
 * footprint renders at an integer ratio (1:1, 2:1, 1:2, 4:1). The planner fills
 * complete horizontal bands, which means a plan never contains holes. If the
 * real items run out mid-band, fillers complete the band; without fillers the
 * planner throws instead of silently leaving a gap.
 */

export type BentoColumns = 1 | 2 | 4;
export type BentoOrientation = 'landscape' | 'portrait' | 'square' | 'any' | 'none';

export interface BentoItem {
  id: string;
  /** Preferred cover orientation. `any` (default) matches every slot. */
  orientation?: BentoOrientation;
}

export interface BentoSlot {
  id: string;
  /** 1-based column. */
  col: number;
  /** 1-based row. */
  row: number;
  /** Width in grid columns. */
  w: number;
  /** Height in grid rows. */
  h: number;
}

export interface BentoPlan {
  columns: BentoColumns;
  rows: number;
  slots: BentoSlot[];
  fillerCount: number;
}

export interface PlanBentoOptions {
  columns?: BentoColumns;
  /**
   * Creates a filler tile when real items run out mid-band. Fillers are only
   * used to complete the band that contains the last real item.
   */
  fillerFactory?: (index: number) => BentoItem;
  /** Optional id to lock into the first (2x2) slot of the hero band. */
  heroId?: string;
}

interface BandCell {
  col: number;
  row: number;
  w: number;
  h: number;
}

export interface BandTemplate {
  name: string;
  height: number;
  cells: BandCell[];
}

/**
 * Four-column bands. Every band is a complete composition: for each row, the
 * widths of its cells sum to exactly four.
 */
export const BANDS_4: BandTemplate[] = [
  {
    name: 'hero',
    height: 2,
    cells: [
      { col: 1, row: 1, w: 2, h: 2 },
      { col: 3, row: 1, w: 2, h: 1 },
      { col: 3, row: 2, w: 2, h: 1 },
    ],
  },
  {
    name: 'mixed',
    height: 1,
    cells: [
      { col: 1, row: 1, w: 2, h: 1 },
      { col: 3, row: 1, w: 1, h: 1 },
      { col: 4, row: 1, w: 1, h: 1 },
    ],
  },
  {
    name: 'tall',
    height: 2,
    cells: [
      { col: 1, row: 1, w: 1, h: 2 },
      { col: 2, row: 1, w: 2, h: 1 },
      { col: 4, row: 1, w: 1, h: 1 },
      { col: 2, row: 2, w: 2, h: 1 },
      { col: 4, row: 2, w: 1, h: 1 },
    ],
  },
  {
    name: 'tall-quartet',
    height: 2,
    cells: [
      { col: 1, row: 1, w: 1, h: 2 },
      { col: 2, row: 1, w: 1, h: 2 },
      { col: 3, row: 1, w: 1, h: 2 },
      { col: 4, row: 1, w: 1, h: 2 },
    ],
  },
  {
    name: 'wide',
    height: 1,
    cells: [
      { col: 1, row: 1, w: 2, h: 1 },
      { col: 3, row: 1, w: 2, h: 1 },
    ],
  },
  {
    name: 'squares',
    height: 1,
    cells: [
      { col: 1, row: 1, w: 1, h: 1 },
      { col: 2, row: 1, w: 1, h: 1 },
      { col: 3, row: 1, w: 1, h: 1 },
      { col: 4, row: 1, w: 1, h: 1 },
    ],
  },
  {
    name: 'banner',
    height: 1,
    cells: [{ col: 1, row: 1, w: 4, h: 1 }],
  },
];

/**
 * Two-column bands. 2x2 is deliberately avoided on tablet: a 2x2 card would be
 * a full-width square and push everything below the fold.
 */
export const BANDS_2: BandTemplate[] = [
  {
    name: 'hero',
    height: 2,
    cells: [
      { col: 1, row: 1, w: 2, h: 1 },
      { col: 1, row: 2, w: 1, h: 1 },
      { col: 2, row: 2, w: 1, h: 1 },
    ],
  },
  {
    name: 'mixed',
    height: 1,
    cells: [
      { col: 1, row: 1, w: 1, h: 1 },
      { col: 2, row: 1, w: 1, h: 1 },
    ],
  },
  {
    name: 'tall',
    height: 2,
    cells: [
      { col: 1, row: 1, w: 1, h: 2 },
      { col: 2, row: 1, w: 1, h: 1 },
      { col: 2, row: 2, w: 1, h: 1 },
    ],
  },
  {
    name: 'wide',
    height: 1,
    cells: [{ col: 1, row: 1, w: 2, h: 1 }],
  },
  {
    name: 'squares',
    height: 1,
    cells: [
      { col: 1, row: 1, w: 1, h: 1 },
      { col: 2, row: 1, w: 1, h: 1 },
    ],
  },
  {
    name: 'banner',
    height: 1,
    cells: [{ col: 1, row: 1, w: 2, h: 1 }],
  },
];

const BAND_SEQUENCE_4 = ['hero', 'mixed', 'tall-quartet', 'wide', 'squares', 'wide', 'banner'];
const BAND_SEQUENCE_2 = ['hero', 'mixed', 'tall', 'wide', 'squares', 'wide', 'mixed', 'squares', 'wide', 'tall'];

function bandsFor(columns: BentoColumns): { bands: BandTemplate[]; sequence: string[] } {
  if (columns === 4) return { bands: BANDS_4, sequence: BAND_SEQUENCE_4 };
  if (columns === 2) return { bands: BANDS_2, sequence: BAND_SEQUENCE_2 };
  return { bands: [], sequence: [] };
}

export function orientationOfSlot(slot: Pick<BentoSlot, 'w' | 'h'>): BentoOrientation {
  if (slot.w > slot.h) return 'landscape';
  if (slot.h > slot.w) return 'portrait';
  return 'square';
}

/**
 * Pulls the best item for a slot: exact orientation first, then flexible
 * (`any`) items, then anything left (including text-only `none` cards). Text
 * cards therefore never take a hero slot while a cover-bearing card remains.
 */
const FALLBACK_ORDER: Record<BentoOrientation, BentoOrientation[]> = {
  square: ['landscape', 'portrait'],
  landscape: ['square', 'portrait'],
  portrait: ['square', 'landscape'],
  any: [],
  none: [],
};

function takeForSlot(remaining: BentoItem[], slotOrientation: BentoOrientation): BentoItem | undefined {
  const exact = remaining.findIndex((item) => (item.orientation ?? 'any') === slotOrientation);
  if (exact >= 0) return remaining.splice(exact, 1)[0];

  const flexible = remaining.findIndex((item) => (item.orientation ?? 'any') === 'any');
  if (flexible >= 0) return remaining.splice(flexible, 1)[0];

  // Prefer the least destructive crop before falling back to anything:
  // a landscape UI cropped to a square keeps more of the interface than a
  // phone screenshot cropped to a square, and vice versa for tall slots.
  for (const fallback of FALLBACK_ORDER[slotOrientation]) {
    const index = remaining.findIndex((item) => (item.orientation ?? 'any') === fallback);
    if (index >= 0) return remaining.splice(index, 1)[0];
  }

  // A cover-bearing card is still a better fallback than a text-only card.
  const coverBearing = remaining.findIndex((item) => (item.orientation ?? 'any') !== 'none');
  if (coverBearing >= 0) return remaining.splice(coverBearing, 1)[0];

  return remaining.shift();
}

/**
 * Builds a complete, hole-free plan.
 *
 * @throws if a band cannot be completed because real items and fillers ran out.
 */
export function planBento(items: BentoItem[], options: PlanBentoOptions = {}): BentoPlan {
  const columns = options.columns ?? 4;

  if (columns === 1) {
    const slots = items.map((item, index) => ({
      id: item.id,
      col: 1,
      row: index + 1,
      w: 1,
      h: 1,
    }));
    return { columns, rows: items.length, slots, fillerCount: 0 };
  }

  const { bands, sequence } = bandsFor(columns);
  const bandByName = new Map(bands.map((band) => [band.name, band]));
  const remaining = [...items];
  const slots: BentoSlot[] = [];
  let fillerIndex = 0;
  let rowOffset = 0;
  let sequenceIndex = 0;

  while (remaining.length > 0) {
    const bandName = sequence[sequenceIndex % sequence.length];
    const band = bandByName.get(bandName);
    if (!band) throw new Error(`Unknown bento band: ${bandName}`);

    const bandSlots: BentoSlot[] = [];

    for (const [cellIndex, cell] of band.cells.entries()) {
      const slotOrientation = orientationOfSlot(cell);
      const isHeroSlot = band.name === 'hero' && cellIndex === 0;

      let item: BentoItem | undefined;
      if (isHeroSlot && options.heroId) {
        const heroIndex = remaining.findIndex((candidate) => candidate.id === options.heroId);
        if (heroIndex >= 0) item = remaining.splice(heroIndex, 1)[0];
      }
      item ??= takeForSlot(remaining, slotOrientation);

      if (!item) {
        if (!options.fillerFactory) {
          throw new Error(
            `Bento band "${band.name}" needs more items or a fillerFactory (${band.cells.length} cells, ${remaining.length} items left).`
          );
        }
        item = options.fillerFactory(fillerIndex++);
      }

      bandSlots.push({
        id: item.id,
        col: cell.col,
        row: rowOffset + cell.row,
        w: cell.w,
        h: cell.h,
      });
    }

    slots.push(...bandSlots);
    rowOffset += band.height;
    sequenceIndex += 1;
  }

  return {
    columns,
    rows: rowOffset,
    slots,
    fillerCount: fillerIndex,
  };
}

/**
 * Returns the rendered aspect ratio of a slot. All templates use 1:1, 2:1,
 * 1:2 or 4:1 footprints.
 */
export function slotRatio(slot: Pick<BentoSlot, 'w' | 'h'>): number {
  return slot.w / slot.h;
}
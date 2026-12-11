import { describe, expect, it } from 'vitest';
import {
  BANDS_2,
  BANDS_4,
  orientationOfSlot,
  planBento,
  slotRatio,
  type BentoColumns,
  type BentoItem,
  type BentoPlan,
  type BandTemplate,
} from './layout';

const ALLOWED_FOOTPRINTS: Record<4 | 2, Set<string>> = {
  4: new Set(['1x1', '2x1', '1x2', '2x2', '4x1']),
  2: new Set(['2x1', '1x1', '1x2']),
};

function makeItems(count: number): BentoItem[] {
  return Array.from({ length: count }, (_, index) => ({ id: `item-${index + 1}` }));
}

function fillerFactory(index: number): BentoItem {
  return { id: `filler-${index + 1}`, orientation: 'any' };
}

function expectBandComplete(band: BandTemplate, columns: number): void {
  for (let row = 1; row <= band.height; row += 1) {
    const width = band.cells
      .filter((cell) => cell.row <= row && row < cell.row + cell.h)
      .reduce((sum, cell) => sum + cell.w, 0);
    expect(width).toBe(columns);
  }
}

function assertPlanIsComplete(plan: BentoPlan): void {
  expect(plan.slots.length).toBeGreaterThan(0);

  const allowed = ALLOWED_FOOTPRINTS[plan.columns as 4 | 2];
  const occupied = new Set<string>();
  const ids = new Set<string>();
  let maxRow = 0;

  for (const slot of plan.slots) {
    expect(ids.has(slot.id)).toBe(false);
    ids.add(slot.id);
    expect(slot.col).toBeGreaterThanOrEqual(1);
    expect(slot.col + slot.w - 1).toBeLessThanOrEqual(plan.columns);
    expect(slot.row).toBeGreaterThanOrEqual(1);
    expect(allowed.has(`${slot.w}x${slot.h}`)).toBe(true);

    maxRow = Math.max(maxRow, slot.row + slot.h - 1);

    for (let row = slot.row; row < slot.row + slot.h; row += 1) {
      for (let col = slot.col; col < slot.col + slot.w; col += 1) {
        const key = `${row},${col}`;
        expect(occupied.has(key)).toBe(false);
        occupied.add(key);
      }
    }
  }

  expect(plan.rows).toBe(maxRow);

  for (let row = 1; row <= plan.rows; row += 1) {
    for (let col = 1; col <= plan.columns; col += 1) {
      expect(occupied.has(`${row},${col}`), `missing cell ${row},${col}`).toBe(true);
    }
  }
}

describe('band templates', () => {
  it('every 4-column band fills each row exactly', () => {
    for (const band of BANDS_4) expectBandComplete(band, 4);
  });

  it('every 2-column band fills each row exactly', () => {
    for (const band of BANDS_2) expectBandComplete(band, 2);
  });

  it('uses only 1:1, 2:1, 1:2 and 4:1 footprints', () => {
    for (const band of BANDS_4) {
      for (const cell of band.cells) {
        expect([1, 0.5, 2, 4]).toContain(slotRatio(cell));
      }
    }
    for (const band of BANDS_2) {
      for (const cell of band.cells) {
        expect([1, 0.5, 2]).toContain(slotRatio(cell));
      }
    }
  });
});

describe('planBento', () => {
  it('returns an empty plan for no items', () => {
    expect(planBento([], { columns: 4 })).toEqual({
      columns: 4,
      rows: 0,
      slots: [],
      fillerCount: 0,
    });
  });

  it('places the 19-item homepage seed in 9 complete rows', () => {
    const plan = planBento(makeItems(19), { columns: 4 });

    expect(plan.rows).toBe(9);
    expect(plan.slots).toHaveLength(19);
    expect(plan.fillerCount).toBe(0);
    expect(plan.slots[0]).toMatchObject({ id: 'item-1', col: 1, row: 1, w: 2, h: 2 });
    assertPlanIsComplete(plan);
  });

  it('keeps a 2-column plan complete for 0..40 items', () => {
    for (let count = 1; count <= 40; count += 1) {
      const plan = planBento(makeItems(count), { columns: 2, fillerFactory });
      assertPlanIsComplete(plan);
      expect(plan.slots.length).toBe(count + plan.fillerCount);
    }
  });

  it('keeps a 4-column plan complete for 0..40 items', () => {
    for (let count = 1; count <= 40; count += 1) {
      const plan = planBento(makeItems(count), { columns: 4, fillerFactory });
      assertPlanIsComplete(plan);
      expect(plan.slots.length).toBe(count + plan.fillerCount);
    }
  });

  it('stacks every item in one column on mobile', () => {
    const plan = planBento(makeItems(5), { columns: 1 });
    expect(plan.rows).toBe(5);
    expect(plan.slots.map((slot) => [slot.col, slot.row, slot.w, slot.h])).toEqual([
      [1, 1, 1, 1],
      [1, 2, 1, 1],
      [1, 3, 1, 1],
      [1, 4, 1, 1],
      [1, 5, 1, 1],
    ]);
  });

  it('panics instead of leaving a hole when fillers are missing', () => {
    expect(() => planBento(makeItems(1), { columns: 4 })).toThrow(/fillerFactory/);
  });

  it('uses fillers only to complete the last band', () => {
    const plan = planBento(makeItems(1), { columns: 4, fillerFactory });
    expect(plan.slots).toHaveLength(3);
    expect(plan.fillerCount).toBe(2);
    assertPlanIsComplete(plan);
  });

  it('pulls a portrait item into the first tall slot', () => {
    const items: BentoItem[] = [
      ...Array.from({ length: 6 }, (_, index) => ({ id: `wide-${index + 1}`, orientation: 'any' as const })),
      { id: 'portrait-1', orientation: 'portrait' },
    ];
    const plan = planBento(items, { columns: 4, fillerFactory });
    const portraitSlot = plan.slots.find((slot) => slot.id === 'portrait-1');

    expect(portraitSlot).toMatchObject({ col: 1, row: 4, w: 1, h: 2 });
    assertPlanIsComplete(plan);
  });

  it('keeps text-only none cards out of the hero while a cover card remains', () => {
    const items: BentoItem[] = [
      { id: 'text-1', orientation: 'none' },
      { id: 'image-1', orientation: 'landscape' },
      { id: 'image-2', orientation: 'landscape' },
    ];
    const plan = planBento(items, { columns: 4, fillerFactory });
    const hero = plan.slots.find((slot) => slot.w === 2 && slot.h === 2);

    expect(hero?.id).toBe('image-1');
    assertPlanIsComplete(plan);
  });

  it('locks the requested hero id into the first 2x2 slot', () => {
    const items = makeItems(7);
    const plan = planBento(items, { columns: 4, heroId: 'item-5', fillerFactory });

    expect(plan.slots[0]).toMatchObject({ id: 'item-5', col: 1, row: 1, w: 2, h: 2 });
    assertPlanIsComplete(plan);
  });

  it('classifies slot orientation from its footprint', () => {
    expect(orientationOfSlot({ w: 2, h: 1 })).toBe('landscape');
    expect(orientationOfSlot({ w: 1, h: 2 })).toBe('portrait');
    expect(orientationOfSlot({ w: 2, h: 2 })).toBe('square');
  });

  it('reports ratios as width over height', () => {
    expect(slotRatio({ w: 2, h: 1 })).toBe(2);
    expect(slotRatio({ w: 1, h: 2 })).toBe(0.5);
    expect(slotRatio({ w: 1, h: 1 })).toBe(1);
    expect(slotRatio({ w: 4, h: 1 })).toBe(4);
  });
});
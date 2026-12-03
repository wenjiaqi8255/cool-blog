import { describe, expect, it } from 'vitest';
import { estimateReadingMinutes } from './reading-time';

describe('estimateReadingMinutes', () => {
  it('returns 0 for empty content', () => {
    expect(estimateReadingMinutes('')).toBe(0);
    expect(estimateReadingMinutes('   \n  ')).toBe(0);
  });

  it('counts Chinese characters at 350/min', () => {
    const text = '中'.repeat(700);
    expect(estimateReadingMinutes(text)).toBe(2);
  });

  it('counts English words at 200/min', () => {
    const text = Array.from({ length: 400 }, () => 'word').join(' ');
    expect(estimateReadingMinutes(text)).toBe(2);
  });

  it('adds Chinese and English estimates', () => {
    const text = `${'中'.repeat(350)} ${'word '.repeat(200)}`;
    expect(estimateReadingMinutes(text)).toBe(2);
  });

  it('never returns less than one minute for non-empty content', () => {
    expect(estimateReadingMinutes('短')).toBe(1);
  });
});
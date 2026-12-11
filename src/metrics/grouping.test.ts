import { describe, expect, it } from 'vite-plus/test';

import { groupValues } from './grouping';

describe('groupValues', () => {
  it('keeps one value per group when they fit', () => {
    expect(groupValues([3, 5, 8], 10)).toEqual([
      { start: 0, end: 0, value: 3 },
      { start: 1, end: 1, value: 5 },
      { start: 2, end: 2, value: 8 },
    ]);
  });

  it('averages consecutive runs to stay within the limit', () => {
    expect(groupValues([1, 2, 3, 4, 5, 6, 7], 3)).toEqual([
      { start: 0, end: 2, value: 2 },
      { start: 3, end: 5, value: 5 },
      { start: 6, end: 6, value: 7 },
    ]);
  });

  it('rounds averages to one decimal place', () => {
    expect(groupValues([1, 2, 2], 1)).toEqual([
      { start: 0, end: 2, value: 1.7 },
    ]);
  });

  it('never exceeds the limit', () => {
    const values = Array.from({ length: 26361 }, (_, i) => i % 40);
    for (const limit of [1, 7, 120, 200])
      expect(groupValues(values, limit).length).toBeLessThanOrEqual(limit);
  });

  it('returns no groups for no values', () => {
    expect(groupValues([], 10)).toEqual([]);
  });
});

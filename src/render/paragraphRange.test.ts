import { describe, expect, it } from 'vite-plus/test';

import {
  covers,
  NO_PARAGRAPHS,
  paragraphsWithin,
  sliceRange,
} from './paragraphRange';

/** Paragraphs of the given heights stacked from the top. */
function stacked(heights: number[]) {
  const tops = heights.map((_, i) =>
    heights.slice(0, i).reduce((sum, height) => sum + height, 0),
  );
  return (index: number) => ({
    top: tops[index],
    bottom: tops[index] + heights[index],
  });
}

describe('paragraphsWithin', () => {
  const heights = [10, 10, 0, 30, 10, 10];
  const extentOf = stacked(heights);
  const within = (top: number, bottom: number) =>
    paragraphsWithin(heights.length, extentOf, { top, bottom });

  it('finds the paragraphs overlapping the band', () => {
    expect(within(15, 35)).toEqual({ start: 1, end: 4 });
  });

  it('excludes paragraphs that only touch the band', () => {
    expect(within(10, 20)).toEqual({ start: 1, end: 2 });
  });

  it('includes everything when the band spans the document', () => {
    expect(within(-100, 1000)).toEqual({ start: 0, end: 6 });
  });

  it('finds nothing when the band misses the document', () => {
    expect(within(100, 200)).toEqual(NO_PARAGRAPHS);
    expect(within(-200, -100)).toEqual(NO_PARAGRAPHS);
  });

  it('finds nothing in an empty document', () => {
    expect(paragraphsWithin(0, extentOf, { top: 0, bottom: 100 })).toEqual(
      NO_PARAGRAPHS,
    );
  });
});

describe('covers', () => {
  it('covers ranges inside it', () => {
    expect(covers({ start: 2, end: 8 }, { start: 3, end: 8 })).toBe(true);
    expect(covers({ start: 2, end: 8 }, { start: 1, end: 8 })).toBe(false);
    expect(covers({ start: 2, end: 8 }, { start: 3, end: 9 })).toBe(false);
  });

  it('covers an empty range', () => {
    expect(covers(NO_PARAGRAPHS, { start: 5, end: 5 })).toBe(true);
  });
});

describe('sliceRange', () => {
  it('shifts the overlap to the slice start', () => {
    expect(sliceRange({ start: 150, end: 260 }, 100, 200)).toEqual({
      start: 50,
      end: 100,
    });
  });

  it('is empty when the range misses the slice', () => {
    expect(sliceRange({ start: 0, end: 100 }, 100, 200)).toEqual(NO_PARAGRAPHS);
  });
});

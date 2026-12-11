export interface ParagraphRange {
  start: number;
  end: number;
}

export interface Extent {
  top: number;
  bottom: number;
}

export const NO_PARAGRAPHS: ParagraphRange = { start: 0, end: 0 };
export const ALL_PARAGRAPHS: ParagraphRange = { start: 0, end: Infinity };

/** Paragraphs overlapping `band`, given extents that never decrease with the paragraph index. */
export function paragraphsWithin(
  count: number,
  extentOf: (index: number) => Extent,
  band: Extent,
): ParagraphRange {
  let low = 0;
  let high = count;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (extentOf(middle).bottom > band.top) high = middle;
    else low = middle + 1;
  }
  const start = low;
  high = count;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (extentOf(middle).top >= band.bottom) high = middle;
    else low = middle + 1;
  }
  return start < low ? { start, end: low } : NO_PARAGRAPHS;
}

export function covers(outer: ParagraphRange, inner: ParagraphRange): boolean {
  return (
    inner.start >= inner.end ||
    (outer.start <= inner.start && inner.end <= outer.end)
  );
}

/** The part of `range` within `[start, end)`, shifted to start at zero. */
export function sliceRange(
  range: ParagraphRange,
  start: number,
  end: number,
): ParagraphRange {
  const from = Math.max(range.start, start);
  const to = Math.min(range.end, end);
  return from < to ? { start: from - start, end: to - start } : NO_PARAGRAPHS;
}

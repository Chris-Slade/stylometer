import type { CSSObject } from '@mui/material/styles';

import { tokenKey, type DocModel } from '#/document/model';

export interface Span {
  start: number;
  end: number;
}

/**
 * Keys of tokens overlapping any span, plus keys of tokens whose preceding gap lies inside a span.
 * A token belongs to the earliest-listed span it overlaps; its gap is highlighted when the
 * previous token belongs to the same span.
 */
export function highlightedKeys(doc: DocModel, spans: readonly Span[]) {
  const tokens: string[] = [];
  const gaps: string[] = [];
  if (spans.length === 0) return { tokens, gaps };

  const order = spans
    .map((_, i) => i)
    .sort((a, b) => spans[a].start - spans[b].start);
  let next = 0;
  let active: number[] = [];

  for (const paragraph of doc.paragraphs) {
    active = active.filter((i) => spans[i].end > paragraph.start);
    if (
      active.length === 0 &&
      (next >= order.length || spans[order[next]].start >= paragraph.end)
    )
      continue;
    paragraph.parse?.sentences.forEach((sentence, s) => {
      let previousSpan = -1;
      sentence.tokens.forEach((token, t) => {
        const start = paragraph.start + token.start;
        const end = paragraph.start + token.end;
        while (next < order.length && spans[order[next]].start < end)
          active.push(order[next++]);
        let span = -1;
        for (const i of active)
          if (spans[i].end > start && (span < 0 || i < span)) span = i;
        if (span < 0) {
          previousSpan = -1;
          return;
        }
        const key = tokenKey(paragraph.index, s, t);
        tokens.push(key);
        if (previousSpan === span) gaps.push(key);
        previousSpan = span;
      });
    });
  }
  return { tokens, gaps };
}

export function highlightStyles(
  keys: { tokens: string[]; gaps: string[] },
  color: string,
): CSSObject {
  const selectors = [
    ...keys.tokens.map((key) => `& [data-t="${key}"]`),
    ...keys.gaps.map((key) => `& [data-gt="${key}"]`),
  ];
  return selectors.length === 0
    ? {}
    : { [selectors.join(', ')]: { backgroundColor: color } };
}

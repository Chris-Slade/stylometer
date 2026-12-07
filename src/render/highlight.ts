import type { CSSObject } from '@mui/material/styles';

import { tokenKey, type DocModel } from '#/document/model';

export interface Span {
  start: number;
  end: number;
}

/** Keys of tokens overlapping any span, plus keys of tokens whose preceding gap lies inside a span. */
export function highlightedKeys(doc: DocModel, spans: readonly Span[]) {
  const tokens: string[] = [];
  const gaps: string[] = [];
  if (spans.length === 0) return { tokens, gaps };

  for (const paragraph of doc.paragraphs) {
    const relevant = spans.filter(
      (s) => s.start < paragraph.end && s.end > paragraph.start,
    );
    if (relevant.length === 0) continue;
    paragraph.parse?.sentences.forEach((sentence, s) => {
      let previousSpan: Span | undefined;
      sentence.tokens.forEach((token, t) => {
        const start = paragraph.start + token.start;
        const end = paragraph.start + token.end;
        const span = relevant.find((r) => start < r.end && end > r.start);
        if (!span) {
          previousSpan = undefined;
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

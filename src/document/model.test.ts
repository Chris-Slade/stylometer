import { describe, expect, it } from 'vite-plus/test';

import { ruleParser } from '#/parser/ruleParser';
import type { ParagraphParse } from '#/parser/types';

import { assembleDocument, sentenceAt } from './model';

function parseAll(text: string): Map<string, ParagraphParse> {
  return new Map(
    text.split('\n').map((line) => [line, ruleParser.parseParagraph(line)]),
  );
}

describe('assembleDocument', () => {
  it('keeps one paragraph per line with absolute offsets', () => {
    const text = 'First line.\n\nThird line.';
    const doc = assembleDocument(text, parseAll(text));
    expect(doc.paragraphs.map((p) => [p.start, p.end, p.text])).toEqual([
      [0, 11, 'First line.'],
      [12, 12, ''],
      [13, 24, 'Third line.'],
    ]);
    expect(doc.complete).toBe(true);
  });

  it('marks unparsed paragraphs', () => {
    const doc = assembleDocument('Parsed.\nNot parsed.', parseAll('Parsed.'));
    expect(doc.paragraphs[1].parse).toBeNull();
    expect(doc.complete).toBe(false);
  });
});

describe('sentenceAt', () => {
  it('finds the sentence containing an offset', () => {
    const text = 'One sentence. Another one.\nA third.';
    const doc = assembleDocument(text, parseAll(text));
    expect(sentenceAt(doc, 2)?.key).toBe('0.0');
    expect(sentenceAt(doc, 16)?.key).toBe('0.1');
    expect(sentenceAt(doc, 29)?.key).toBe('1.0');
  });
});

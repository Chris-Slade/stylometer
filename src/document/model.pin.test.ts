import { describe, expect, it } from 'vite-plus/test';

import {
  chunkedDigests,
  CORPORA,
  digest,
  parsed,
  pin,
  uniqueLines,
} from '#/test/corpus';

import { assembleDocument, sentenceAt, sentencesOf, tokenAt } from './model';

describe.each(CORPORA)('document model on $name', (corpus) => {
  const { text } = corpus;

  it('assembles one paragraph per line with pinned offsets', async () => {
    const { parses, doc } = parsed(corpus);
    expect(doc.paragraphs).toHaveLength(text.split('\n').length);
    expect(doc.complete).toBe(true);
    for (const paragraph of doc.paragraphs)
      expect(text.slice(paragraph.start, paragraph.end)).toBe(paragraph.text);
    await pin(
      corpus,
      'model-paragraphs',
      chunkedDigests(doc.paragraphs, 1000, (p) => [
        p.index,
        p.start,
        p.end,
        p.text,
        p.parse === parses.get(p.text) || p.text.trim() === '',
      ]),
    );
  });

  it('marks exactly the uncached lines as unparsed', async () => {
    const { parses } = parsed(corpus);
    const partial = new Map(
      uniqueLines(text)
        .filter((_, i) => i % 7 !== 0)
        .map((line) => [line, parses.get(line)!]),
    );
    const assembled = assembleDocument(text, partial);
    expect(assembled.complete).toBe(false);
    const unparsed = assembled.paragraphs.filter((p) => p.parse === null);
    expect(unparsed.every((p) => !partial.has(p.text))).toBe(true);
    await pin(corpus, 'model-unparsed', unparsed.length);
  });

  it('enumerates sentences with pinned keys', async () => {
    const keys = [...sentencesOf(parsed(corpus).doc)].map((s) => s.key);
    await pin(corpus, 'model-sentences', {
      count: keys.length,
      chunks: chunkedDigests(keys, 2000),
    });
  });

  it('locates sentences and tokens at pinned offsets', async () => {
    const { doc } = parsed(corpus);
    const step = Math.max(1, Math.floor(text.length / 200));
    const located = [];
    for (let offset = 0; offset <= text.length; offset += step) {
      const found = sentenceAt(doc, offset);
      const first = found && tokenAt(doc, `${found.key}.0`);
      located.push([offset, found?.key ?? null, first?.token.text ?? null]);
    }
    await pin(corpus, 'model-locate', {
      digest: digest(located),
      first: located.slice(0, 12),
    });
  });
});

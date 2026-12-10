import { describe, expect, it } from 'vite-plus/test';

import { assembleDocument } from '#/document/model';
import { chunkedDigests, CORPORA, parsed, pin } from '#/test/corpus';

import { paragraphNodes, textOf } from './nodes';

describe.each(CORPORA)('paragraphNodes on $name', (corpus) => {
  const docs = () => ({
    parsed: parsed(corpus).doc,
    unparsed: assembleDocument(corpus.text, new Map()),
  });

  it.each(['parsed', 'unparsed'] as const)(
    'reproduces every %s line exactly',
    (kind) => {
      for (const paragraph of docs()[kind].paragraphs)
        expect(textOf(paragraphNodes(paragraph))).toBe(paragraph.text);
    },
  );

  it.each(['parsed', 'unparsed'] as const)(
    'produces the pinned nodes for every %s line',
    async (kind) => {
      await pin(
        corpus,
        `nodes-${kind}`,
        chunkedDigests(docs()[kind].paragraphs, 1000, paragraphNodes),
      );
    },
  );

  it('produces the pinned nodes for the first multi-sentence line', async () => {
    const paragraph = docs().parsed.paragraphs.find(
      (p) => (p.parse?.sentences.length ?? 0) > 1,
    );
    await pin(
      corpus,
      'nodes-sample',
      paragraph ? paragraphNodes(paragraph) : null,
    );
  });
});

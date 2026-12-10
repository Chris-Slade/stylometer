import { describe, expect, it } from 'vite-plus/test';

import { chunkedDigests, CORPORA, parsed, pin } from '#/test/corpus';

describe.each(CORPORA)('ruleParser on $name', (corpus) => {
  const entries = () => [...parsed(corpus).parses];

  it('keeps token, phrase, and clause offsets aligned with the source line', () => {
    for (const [line, parse] of entries()) {
      for (const sentence of parse.sentences) {
        for (const token of sentence.tokens)
          expect(line.slice(token.start, token.end)).toBe(token.text);
        for (const span of [...sentence.phrases, ...sentence.clauses]) {
          expect(span.start).toBe(sentence.tokens[span.tokenStart].start);
          expect(span.end).toBe(sentence.tokens[span.tokenEnd - 1].end);
        }
      }
    }
  });

  it('produces the pinned parse for every line', async () => {
    await pin(corpus, 'parser', {
      lines: entries().length,
      chunks: chunkedDigests(entries(), 500),
    });
  });

  it('produces the pinned parse for the first multi-sentence lines', async () => {
    await pin(
      corpus,
      'parser-samples',
      entries()
        .filter(([, parse]) => parse.sentences.length > 1)
        .slice(0, 3),
    );
  });
});

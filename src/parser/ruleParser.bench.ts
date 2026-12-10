import { test } from 'vite-plus/test';

import { measure, withCorpus } from '#/test/benchmark';
import { uniqueLines } from '#/test/corpus';

import { ruleParser } from './ruleParser';

withCorpus((corpus) => {
  test('parse a sample of lines', async ({ bench }) => {
    const sample = uniqueLines(corpus.text).filter((_, i) => i % 40 === 0);
    await measure(bench, corpus, 'parseParagraph for every 40th line', () => {
      for (const line of sample) ruleParser.parseParagraph(line);
    });
  });
});

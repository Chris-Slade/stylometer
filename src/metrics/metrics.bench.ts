import { test } from 'vite-plus/test';

import { measure, SLOW, withCorpus } from '#/test/benchmark';
import { middleSelection, parsed } from '#/test/corpus';

import { computeMetrics } from './metrics';
import { scopeOf } from './scope';

withCorpus((corpus) => {
  const selection = middleSelection(corpus.text);

  test('scope the document', async ({ bench }) => {
    const { doc } = parsed(corpus);
    await measure(bench, corpus, 'scopeOf the document', () =>
      scopeOf(doc, null),
    );
  });

  test('scope a selection', async ({ bench }) => {
    const { doc } = parsed(corpus);
    await measure(bench, corpus, 'scopeOf the middle tenth', () =>
      scopeOf(doc, selection),
    );
  });

  test('compute document metrics', async ({ bench }) => {
    const scope = scopeOf(parsed(corpus).doc, null);
    await measure(
      bench,
      corpus,
      'computeMetrics for the document',
      () => computeMetrics(scope),
      SLOW,
    );
  });

  test('compute selection metrics', async ({ bench }) => {
    const scope = scopeOf(parsed(corpus).doc, selection);
    await measure(bench, corpus, 'computeMetrics for the middle tenth', () =>
      computeMetrics(scope),
    );
  });
});

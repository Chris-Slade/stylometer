import { test, vi } from 'vite-plus/test';

import { computeMetrics } from '#/metrics/metrics';
import { scopeOf } from '#/metrics/scope';
import { measure, SLOW, withCorpus } from '#/test/benchmark';
import { parsed } from '#/test/corpus';
import { FakeWorker, installFakeWorker } from '#/test/fakeWorker';

import { createDocumentParser } from './documentParser';
import { assembleDocument, sentenceAt } from './model';

withCorpus((corpus) => {
  const edited = `${corpus.text}x`;
  const caret = edited.length;

  test('assemble the document after a keystroke', async ({ bench }) => {
    const { parses } = parsed(corpus);
    await measure(bench, corpus, 'assembleDocument after a keystroke', () =>
      assembleDocument(edited, parses),
    );
  });

  test('locate the sentence at the caret', async ({ bench }) => {
    const { doc } = parsed(corpus);
    await measure(bench, corpus, 'sentenceAt the end of the document', () =>
      sentenceAt(doc, caret),
    );
  });

  test('diff a paused edit against the parse cache', async ({ bench }) => {
    installFakeWorker();
    const parser = createDocumentParser(() => {});
    parser.request(corpus.text);
    FakeWorker.instances[0].respond();
    await measure(
      bench,
      corpus,
      'documentParser.request after a keystroke',
      () => parser.request(edited),
    );
    vi.unstubAllGlobals();
  });

  test('metrics recomputed on each selection event', async ({ bench }) => {
    const { doc } = parsed(corpus);
    await measure(
      bench,
      corpus,
      'scopeOf and computeMetrics for the document',
      () => computeMetrics(scopeOf(doc, { start: caret, end: caret })),
      SLOW,
    );
  });
});

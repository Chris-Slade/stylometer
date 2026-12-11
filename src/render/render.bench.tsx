import { renderToStaticMarkup } from 'react-dom/server';
import { test } from 'vite-plus/test';

import { computeMetrics } from '#/metrics/metrics';
import { scopeOf } from '#/metrics/scope';
import { measure, SLOW, withCorpus } from '#/test/benchmark';
import { parsed } from '#/test/corpus';

import { highlightedKeys, highlightStyles } from './highlight';
import { paragraphNodes } from './nodes';
import { ALL_PARAGRAPHS } from './paragraphRange';
import { StructuredText } from './StructuredText';

withCorpus((corpus) => {
  const setup = () => {
    const { doc } = parsed(corpus);
    const report = computeMetrics(scopeOf(doc, null));
    return {
      doc,
      nouns: report.partsOfSpeech.find((item) => item.key === 'noun')!
        .highlight!,
      repeated: report.repeated[0].highlight!,
    };
  };

  test('build render nodes for every paragraph', async ({ bench }) => {
    const { doc } = parsed(corpus);
    await measure(bench, corpus, 'paragraphNodes for the document', () => {
      for (const paragraph of doc.paragraphs) paragraphNodes(paragraph);
    });
  });

  test('render the structured text', async ({ bench }) => {
    const { doc } = parsed(corpus);
    await measure(
      bench,
      corpus,
      'renderToStaticMarkup of StructuredText for the document',
      () =>
        renderToStaticMarkup(
          <StructuredText doc={doc} rich={ALL_PARAGRAPHS} />,
        ),
      SLOW,
    );
  });

  test('highlight the most repeated word', async ({ bench }) => {
    const { doc, repeated } = setup();
    await measure(
      bench,
      corpus,
      'highlightedKeys for the most repeated word',
      () => highlightedKeys(doc, repeated.spans),
    );
  });

  test('highlight every noun', async ({ bench }) => {
    const { doc, nouns } = setup();
    await measure(
      bench,
      corpus,
      'highlightedKeys for every noun',
      () => highlightedKeys(doc, nouns.spans),
      { ...SLOW, iterations: 2 },
    );
  });

  test('style every noun', async ({ bench }) => {
    const { doc, nouns } = setup();
    const keys = highlightedKeys(doc, nouns.spans);
    await measure(
      bench,
      corpus,
      'highlightStyles for every noun',
      () => highlightStyles(keys, 'red'),
      SLOW,
    );
  });
});

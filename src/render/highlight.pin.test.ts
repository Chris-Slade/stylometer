import { describe, expect, it } from 'vite-plus/test';

import { assembleDocument } from '#/document/model';
import { computeMetrics, type Highlight } from '#/metrics/metrics';
import { scopeOf } from '#/metrics/scope';
import { CORPORA, digest, parsed, pin } from '#/test/corpus';

import { highlightedKeys, highlightStyles } from './highlight';

/** Highlights are pinned on a leading excerpt; their cost grows with paragraphs times spans. */
const EXCERPT_LINES = 2000;

describe.each(CORPORA)('highlighting on $name', (corpus) => {
  const setup = () => {
    const excerpt = corpus.text.split('\n').slice(0, EXCERPT_LINES).join('\n');
    const doc = assembleDocument(excerpt, parsed(corpus).parses);
    const report = computeMetrics(scopeOf(doc, null));
    const highlights: Highlight[] = [
      ...report.basics,
      ...report.sentenceStats,
      ...report.syntax,
      ...report.diction,
      ...report.sentenceTypes,
      ...report.placement,
      ...report.openers,
      ...report.repeated,
      ...report.partsOfSpeech,
      ...report.sentenceHistogram,
      ...report.paragraphHistogram,
    ].flatMap((entry) => (entry.highlight ? [entry.highlight] : []));
    return { doc, highlights };
  };

  it('selects the pinned tokens and gaps for each highlight', async () => {
    const { doc, highlights } = setup();
    expect(highlights.length).toBeGreaterThan(0);
    await pin(
      corpus,
      'highlight-keys',
      Object.fromEntries(
        highlights.map((h) => {
          const keys = highlightedKeys(doc, h.spans);
          return [h.id, [keys.tokens.length, keys.gaps.length, digest(keys)]];
        }),
      ),
    );
  });

  it('produces the pinned styles for each highlight', async () => {
    const { doc, highlights } = setup();
    await pin(
      corpus,
      'highlight-styles',
      Object.fromEntries(
        highlights.map((h) => [
          h.id,
          digest(highlightStyles(highlightedKeys(doc, h.spans), 'red')),
        ]),
      ),
    );
  });

  it('produces readable styles for the longest sentence', async () => {
    const { doc, highlights } = setup();
    const longest = highlights.find((h) => h.id === 'rhythm:longest')!;
    const keys = highlightedKeys(doc, longest.spans);
    await pin(
      corpus,
      'highlight-sample',
      highlightStyles(
        { tokens: keys.tokens.slice(0, 3), gaps: keys.gaps.slice(0, 2) },
        'red',
      ),
    );
  });
});

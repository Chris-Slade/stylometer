import { describe, expect, it } from 'vite-plus/test';

import { assembleDocument, sentencesOf } from '#/document/model';
import { CORPORA, digest, middleSelection, parsed, pin } from '#/test/corpus';

import {
  computeMetrics,
  type DistributionItem,
  type HistogramBin,
  type MetricsReport,
  type Stat,
} from './metrics';
import { scopeOf } from './scope';

const stats = (list: Stat[]) =>
  list.map((s) => [s.label, s.value, s.hint, s.highlight?.spans.length]);

const items = (list: DistributionItem[]) =>
  list.map((i) => [
    i.key,
    i.count,
    i.share.toFixed(4),
    i.highlight?.spans.length,
  ]);

const bins = (list: HistogramBin[]) => list.map((b) => [b.label, b.count]);

/** The report as shown in the panel, plus a digest of everything including highlight spans. */
function summarize(report: MetricsReport) {
  return {
    basics: stats(report.basics),
    sentenceStats: stats(report.sentenceStats),
    syntax: stats(report.syntax),
    diction: stats(report.diction),
    sentenceTypes: items(report.sentenceTypes),
    placement: items(report.placement),
    openers: items(report.openers),
    repeated: items(report.repeated),
    partsOfSpeech: items(report.partsOfSpeech),
    sentenceHistogram: bins(report.sentenceHistogram),
    paragraphHistogram: bins(report.paragraphHistogram),
    sentenceLengths: digest(report.sentenceLengths),
    paragraphLengths: digest(report.paragraphLengths),
    all: digest(report),
  };
}

describe.each(CORPORA)('metrics on $name', (corpus) => {
  const doc = () => parsed(corpus).doc;
  const selection = middleSelection(corpus.text);

  it('scopes the whole document', async () => {
    const scope = scopeOf(doc(), null);
    expect(scope.kind).toBe('document');
    expect(scope.sentences).toHaveLength([...sentencesOf(doc())].length);
    await pin(corpus, 'metrics-scope-document', {
      paragraphs: scope.paragraphs.length,
      digest: digest(
        scope.sentences.map((s) => [s.key, s.words.map((w) => w.text)]),
      ),
    });
  });

  it('treats a collapsed selection as the whole document', () => {
    const scope = scopeOf(doc(), {
      start: selection.start,
      end: selection.start,
    });
    expect(scope.kind).toBe('document');
    expect(scope.sentences).toHaveLength(scopeOf(doc(), null).sentences.length);
  });

  it('scopes a selection to the sentences it overlaps', async () => {
    const scope = scopeOf(doc(), selection);
    expect(scope.kind).toBe('selection');
    await pin(
      corpus,
      'metrics-scope-selection',
      scope.sentences.map((s) => s.key),
    );
  });

  it('reports the pinned document metrics', async () => {
    await pin(
      corpus,
      'metrics-document',
      summarize(computeMetrics(scopeOf(doc(), null))),
    );
  });

  it.each([1, 12])(
    'reports the pinned monotonous runs with spread %i',
    async (monotonySpread) => {
      const report = computeMetrics(scopeOf(doc(), null), { monotonySpread });
      const runs = report.sentenceStats.find(
        (s) => s.label === 'Monotonous runs',
      )!;
      await pin(corpus, `metrics-runs-${monotonySpread}`, [
        runs.value,
        digest(runs.highlight),
      ]);
    },
  );

  it('reports the pinned selection metrics', async () => {
    await pin(
      corpus,
      'metrics-selection',
      summarize(computeMetrics(scopeOf(doc(), selection))),
    );
  });

  it('reports the pinned metrics for unparsed text', async () => {
    const unparsed = assembleDocument(corpus.text, new Map());
    await pin(
      corpus,
      'metrics-unparsed',
      summarize(computeMetrics(scopeOf(unparsed, null))),
    );
  });
});

import { describe, expect, it } from 'vite-plus/test';

import { assembleDocument } from '#/document/model';
import { ruleParser } from '#/parser/ruleParser';
import type { ParagraphParse } from '#/parser/types';

import {
  computeMetrics,
  histogram,
  mtld,
  type MetricOptions,
  type MetricsReport,
  type Stat,
} from './metrics';
import { scopeOf } from './scope';

function report(
  text: string,
  selection: { start: number; end: number } | null = null,
  options?: MetricOptions,
): MetricsReport {
  const parses = new Map<string, ParagraphParse>(
    text.split('\n').map((line) => [line, ruleParser.parseParagraph(line)]),
  );
  return computeMetrics(
    scopeOf(assembleDocument(text, parses), selection),
    options,
  );
}

function stat(stats: Stat[], label: string): Stat {
  const found = stats.find((s) => s.label === label);
  if (!found) throw new Error(`No stat named ${label}`);
  return found;
}

describe('basics', () => {
  const text =
    "She didn't stop. The dog barked loudly.\n\nA new paragraph begins here.";
  const { basics } = report(text);

  it('counts contractions as one word', () => {
    expect(stat(basics, 'Words').value).toBe('12');
  });

  it('counts sentences and non-empty paragraphs', () => {
    expect(stat(basics, 'Sentences').value).toBe('3');
    expect(stat(basics, 'Paragraphs').value).toBe('2');
  });
});

describe('selection scope', () => {
  it('only includes sentences that overlap the selection', () => {
    const text = 'One two three. Four five six seven. Eight.';
    const { basics } = report(text, { start: 16, end: 20 });
    expect(stat(basics, 'Sentences').value).toBe('1');
    expect(stat(basics, 'Words').value).toBe('4');
  });
});

describe('sentence stats', () => {
  it('summarizes sentence lengths', () => {
    const { sentenceStats, sentenceLengths } = report(
      'One two. One two three four. One two three four five six.',
    );
    expect(sentenceLengths.map((l) => l.words)).toEqual([2, 4, 6]);
    expect(stat(sentenceStats, 'Average length').value).toBe('4');
    expect(stat(sentenceStats, 'Median length').value).toBe('4');
    expect(
      stat(sentenceStats, 'Longest sentence').highlight?.spans,
    ).toHaveLength(1);
  });

  it('finds runs of similar-length sentences', () => {
    const text =
      'The cat sat down. The dog ran off. The bird flew away. Then, after a very long pause, everyone in the room laughed together.';
    expect(stat(report(text).sentenceStats, 'Monotonous runs').value).toBe('1');
  });

  it('uses the configured spread to find monotonous runs', () => {
    const text =
      'One two three. One two three four five six. One two three four five six seven eight nine.';
    const runs = (monotonySpread: number) =>
      stat(
        report(text, null, { monotonySpread }).sentenceStats,
        'Monotonous runs',
      ).value;
    expect(runs(2)).toBe('0');
    expect(runs(6)).toBe('1');
  });
});

describe('length histograms', () => {
  const span = { start: 0, end: 1 };

  it('uses one bin per length for narrow ranges', () => {
    const bins = histogram(
      'h',
      [2, 4, 4].map((words) => ({ words, span })),
    );
    expect(bins.map((b) => [b.label, b.count])).toEqual([
      ['2', 1],
      ['3', 0],
      ['4', 2],
    ]);
  });

  it('widens bins to keep their number small', () => {
    const bins = histogram(
      'h',
      [3, 17, 41].map((words) => ({ words, span })),
    );
    expect(bins.map((b) => [b.label, b.count])).toEqual([
      ['0–4', 1],
      ['5–9', 0],
      ['10–14', 0],
      ['15–19', 1],
      ['20–24', 0],
      ['25–29', 0],
      ['30–34', 0],
      ['35–39', 0],
      ['40–44', 1],
    ]);
  });

  it('bins sentences and paragraphs by word count', () => {
    const { sentenceHistogram, paragraphHistogram } = report(
      'One two. One two three.\n\nOne two three four five.',
    );
    expect(sentenceHistogram.map((b) => b.count)).toEqual([1, 1, 0, 1]);
    expect(paragraphHistogram.map((b) => [b.label, b.count])).toEqual([
      ['5', 2],
    ]);
    expect(paragraphHistogram[0].highlight.spans).toHaveLength(2);
  });
});

describe('syntax', () => {
  it('counts sentence types and clause placement', () => {
    const text =
      'Because he left, she cried. She cried because he left. The dog barked.';
    const { sentenceTypes, placement } = report(text);
    expect(sentenceTypes.map((t) => [t.key, t.count])).toEqual([
      ['simple', 1],
      ['complex', 2],
    ]);
    expect(placement.map((p) => [p.key, p.count])).toEqual([
      ['fronted', 1],
      ['trailing', 1],
    ]);
  });

  it('classifies sentence openers', () => {
    const text =
      'Because he left, she cried. Running late, she ran. And then it rained. The dog barked. In the morning, we left.';
    expect(report(text).openers.map((o) => [o.key, o.count])).toEqual([
      ['subject', 1],
      ['adverbial', 1],
      ['subordinate', 1],
      ['nonfinite', 1],
      ['conjunction', 1],
    ]);
  });

  it('highlights passive verb phrases', () => {
    const text = 'The letter was written by hand. She read it.';
    const passive = stat(report(text).syntax, 'Passive voice');
    expect(passive.value).toBe('50%');
    expect(
      passive.highlight?.spans.map((s) => text.slice(s.start, s.end)),
    ).toEqual(['was written']);
  });
});

describe('diction', () => {
  it('finds -ly adverbs, fillers, and nominalizations', () => {
    const text =
      'She quickly made a decision, but it was really just a kind of hesitation. Only early birds fly.';
    const { diction } = report(text);
    const words = (label: string) =>
      stat(diction, label).highlight?.spans.map((s) =>
        text.slice(s.start, s.end),
      );
    expect(words('-ly adverbs')).toEqual(['quickly']);
    expect(words('Filler and hedge words')).toEqual([
      'really',
      'just',
      'kind of',
    ]);
    expect(words('Nominalizations')).toEqual(['decision', 'hesitation']);
  });

  it('lists repeated content words by lemma', () => {
    const text =
      'The house stood alone. She liked houses like that house. Nobody wanted the house.';
    expect(report(text).repeated.map((r) => [r.key, r.count])).toEqual([
      ['house', 4],
    ]);
  });

  it('computes MTLD only for long enough texts', () => {
    expect(mtld(['a', 'b'])).toBeNaN();
    const varied = Array.from({ length: 60 }, (_, i) => `word${i}`);
    const repetitive = Array.from({ length: 60 }, (_, i) => `word${i % 3}`);
    expect(mtld(varied)).toBeGreaterThan(mtld(repetitive));
  });
});

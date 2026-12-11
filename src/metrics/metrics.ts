import {
  POS_LABELS,
  POSITION_DESCRIPTIONS,
  POSITION_LABELS,
  SENTENCE_TYPE_DESCRIPTIONS,
  SENTENCE_TYPE_LABELS,
} from '#/content/labels';
import type { ClausePosition, SentenceType, Token } from '#/parser/types';
import { SENTENCE_TYPES } from '#/parser/types';
import { POS_CLASSES, posClassOf, type PosClass } from '#/render/nodes';
import { DEFAULT_SETTINGS } from '#/state/settings';

import {
  absolute,
  type MetricScope,
  type ScopedSentence,
  type Span,
} from './scope';
import {
  FILLER_HEADS_WITH_OF,
  FILLER_WORDS,
  NOMINALIZATION_EXCEPTIONS,
  NOMINALIZATION_SUFFIX,
  NON_MANNER_LY_WORDS,
  REPETITION_STOP_LEMMAS,
} from './wordlists';

export const WORDS_PER_MINUTE = 238;
const MTLD_THRESHOLD = 0.72;
const MTLD_MIN_WORDS = 50;
const MONOTONY_MIN_RUN = 3;
const REPEATED_MIN_COUNT = 3;
const REPEATED_LIMIT = 8;
const HISTOGRAM_MAX_BINS = 10;
const REPEATABLE_POS: ReadonlySet<string> = new Set([
  'NOUN',
  'VERB',
  'ADJ',
  'ADV',
]);

export interface Highlight {
  id: string;
  spans: Span[];
}

export interface Stat {
  label: string;
  value: string;
  hint?: string;
  highlight?: Highlight;
}

export interface DistributionItem {
  key: string;
  label: string;
  count: number;
  share: number;
  hint?: string;
  highlight?: Highlight;
}

export interface SentenceLength {
  key: string;
  words: number;
  span: Span;
}

export interface HistogramBin {
  key: string;
  label: string;
  count: number;
  highlight: Highlight;
}

export interface MetricsReport {
  basics: Stat[];
  sentenceStats: Stat[];
  sentenceLengths: SentenceLength[];
  paragraphLengths: number[];
  sentenceHistogram: HistogramBin[];
  paragraphHistogram: HistogramBin[];
  syntax: Stat[];
  sentenceTypes: DistributionItem[];
  placement: DistributionItem[];
  openers: DistributionItem[];
  diction: Stat[];
  repeated: DistributionItem[];
  partsOfSpeech: DistributionItem[];
}

type Opener =
  | 'subject'
  | 'adverbial'
  | 'subordinate'
  | 'nonfinite'
  | 'conjunction'
  | 'verb'
  | 'other';

const OPENER_LABELS: Record<Opener, string> = {
  subject: 'Subject',
  adverbial: 'Adverbial phrase',
  subordinate: 'Subordinate clause',
  nonfinite: 'Participle or infinitive',
  conjunction: 'Conjunction',
  verb: 'Verb',
  other: 'Other',
};

function formatNumber(value: number, digits = 1): string {
  return Number.isFinite(value)
    ? value.toFixed(digits).replace(/\.0+$/, '')
    : '—';
}

function percent(part: number, whole: number): string {
  return whole === 0 ? '—' : `${formatNumber((100 * part) / whole)}%`;
}

function mean(values: number[]): number {
  return values.length === 0
    ? NaN
    : values.reduce((sum, v) => sum + v, 0) / values.length;
}

function median(values: number[]): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function standardDeviation(values: number[]): number {
  const m = mean(values);
  return Math.sqrt(mean(values.map((v) => (v - m) ** 2)));
}

/** `seen[id]` holds the segment in which word `id` last appeared, so segments reset without reallocating. */
function mtldPass(ids: Int32Array, seen: Int32Array, reverse: boolean): number {
  const n = ids.length;
  seen.fill(0);
  let segment = 1;
  let factors = 0;
  let types = 0;
  let count = 0;
  for (let k = 0; k < n; k++) {
    const id = ids[reverse ? n - 1 - k : k];
    if (seen[id] !== segment) {
      seen[id] = segment;
      types++;
    }
    count++;
    if (types / count <= MTLD_THRESHOLD) {
      factors++;
      segment++;
      types = 0;
      count = 0;
    }
  }
  if (count > 0) factors += (1 - types / count) / (1 - MTLD_THRESHOLD);
  return factors < 1 ? n : n / factors;
}

/** Measure of Textual Lexical Diversity (McCarthy & Jarvis, 2010), averaged over both reading directions. */
export function mtld(words: string[]): number {
  if (words.length < MTLD_MIN_WORDS) return NaN;
  const idOf = new Map<string, number>();
  const ids = new Int32Array(words.length);
  words.forEach((word, i) => {
    let id = idOf.get(word);
    if (id === undefined) {
      id = idOf.size;
      idOf.set(word, id);
    }
    ids[i] = id;
  });
  const seen = new Int32Array(idOf.size);
  return (mtldPass(ids, seen, false) + mtldPass(ids, seen, true)) / 2;
}

function tokenSpan(s: ScopedSentence, token: Token): Span {
  return absolute(s.paragraph, token);
}

function sentenceSpan(s: ScopedSentence): Span {
  return absolute(s.paragraph, s.sentence);
}

function distribution<K extends string>(
  prefix: string,
  keys: readonly K[],
  labels: Record<K, string>,
  entries: [K, Span][],
  hints?: Record<K, string>,
): DistributionItem[] {
  const groups = Object.groupBy(entries, ([key]) => key);
  return keys.flatMap((key) => {
    const spans = groups[key]?.map(([, span]) => span);
    if (!spans) return [];
    return {
      key,
      label: labels[key],
      count: spans.length,
      share: spans.length / entries.length,
      hint: hints?.[key],
      highlight: { id: `${prefix}:${key}`, spans },
    };
  });
}

function classifyOpener(s: ScopedSentence): { opener: Opener; span: Span } {
  const { tokens, phrases, clauses } = s.sentence;
  const first = tokens.findIndex((token) => token.pos !== 'PUNCT');
  const token = tokens[first];
  if (!token) return { opener: 'other', span: sentenceSpan(s) };

  const clause = token.clause === undefined ? undefined : clauses[token.clause];
  if (clause?.position === 'fronted' && clause.tokenStart === first) {
    const opener = clause.type === 'nonfinite' ? 'nonfinite' : 'subordinate';
    return { opener, span: absolute(s.paragraph, clause) };
  }

  const phrase = token.phrase === undefined ? undefined : phrases[token.phrase];
  const span = phrase ? absolute(s.paragraph, phrase) : tokenSpan(s, token);
  if (token.pos === 'CCONJ')
    return { opener: 'conjunction', span: tokenSpan(s, token) };
  if (phrase?.type === 'PP' || phrase?.type === 'AdvP' || token.pos === 'ADV') {
    return { opener: 'adverbial', span };
  }
  if (phrase?.type === 'NP') return { opener: 'subject', span };
  if (phrase?.type === 'VP') return { opener: 'verb', span };
  return { opener: 'other', span };
}

/** `word` is the token's text in lower case. */
function isMannerAdverb(token: Token, word: string): boolean {
  return (
    token.pos === 'ADV' &&
    word.length > 4 &&
    word.endsWith('ly') &&
    !NON_MANNER_LY_WORDS.has(word) &&
    !FILLER_WORDS.has(word)
  );
}

/** `word` is the token's text in lower case. */
function isNominalization(token: Token, word: string): boolean {
  return (
    token.pos === 'NOUN' &&
    word.length >= 7 &&
    NOMINALIZATION_SUFFIX.test(word) &&
    !NOMINALIZATION_EXCEPTIONS.has(word) &&
    !NOMINALIZATION_EXCEPTIONS.has(word.replace(/s$/, ''))
  );
}

const NON_LETTER = /[^\p{L}]/gu;

function letterCount(text: string): number {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i) | 0x20;
    if (code < 0x61 || code > 0x7a) return text.replace(NON_LETTER, '').length;
  }
  return text.length;
}

function fillerSpans(s: ScopedSentence): Span[] {
  const spans: Span[] = [];
  const { tokens } = s.sentence;
  const lower = tokens.map((token) => token.text.toLowerCase());
  tokens.forEach((token, k) => {
    const word = lower[k];
    const next = tokens[k + 1];
    if (FILLER_HEADS_WITH_OF.has(word) && lower[k + 1] === 'of') {
      spans.push({ ...tokenSpan(s, token), end: tokenSpan(s, next).end });
    } else if (
      FILLER_WORDS.has(word) &&
      (word !== 'pretty' || token.pos === 'ADV')
    ) {
      spans.push(tokenSpan(s, token));
    }
  });
  return spans;
}

function binWidth(range: number): number {
  const target = Math.ceil(range / HISTOGRAM_MAX_BINS);
  for (let magnitude = 1; ; magnitude *= 10) {
    for (const step of [1, 2, 5]) {
      if (step * magnitude >= target) return step * magnitude;
    }
  }
}

export function histogram(
  prefix: string,
  items: { words: number; span: Span }[],
): HistogramBin[] {
  if (items.length === 0) return [];
  const values = items.map((item) => item.words);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const width = binWidth(max - min + 1);
  const first = Math.floor(min / width) * width;
  const groups = Object.groupBy(items, (item) =>
    Math.floor((item.words - first) / width),
  );
  const bins: HistogramBin[] = [];
  for (let index = 0; first + index * width <= max; index++) {
    const low = first + index * width;
    const high = low + width - 1;
    const key = width === 1 ? String(low) : `${low}-${high}`;
    const spans = groups[index]?.map((item) => item.span) ?? [];
    bins.push({
      key,
      label: width === 1 ? key : `${low}–${high}`,
      count: spans.length,
      highlight: { id: `${prefix}:${key}`, spans },
    });
  }
  return bins;
}

function monotonousRuns(lengths: SentenceLength[], maxSpread: number): Span[] {
  const runs: Span[] = [];
  let start = 0;
  const flush = (end: number) => {
    if (end - start >= MONOTONY_MIN_RUN) {
      runs.push({
        start: lengths[start].span.start,
        end: lengths[end - 1].span.end,
      });
    }
  };
  for (let i = 1; i <= lengths.length; i++) {
    const window = lengths.slice(start, i + 1).map((l) => l.words);
    if (
      i === lengths.length ||
      Math.max(...window) - Math.min(...window) > maxSpread
    ) {
      flush(i);
      start = i;
    }
  }
  return runs;
}

export interface MetricOptions {
  monotonySpread: number;
}

export function computeMetrics(
  scope: MetricScope,
  { monotonySpread }: MetricOptions = {
    monotonySpread: DEFAULT_SETTINGS.monotonySpread,
  },
): MetricsReport {
  const { sentences, paragraphs } = scope;
  const words = sentences.flatMap((s) =>
    s.words.map((token) => ({ s, token })),
  );
  const wordCount = words.length;
  const sentenceCount = sentences.length;
  const per100 = (count: number) =>
    wordCount === 0 ? '—' : formatNumber((100 * count) / wordCount);

  const sentenceLengths: SentenceLength[] = sentences.map((s) => ({
    key: s.key,
    words: s.words.length,
    span: sentenceSpan(s),
  }));
  const lengths = sentenceLengths.map((l) => l.words);
  const shortest = sentenceLengths.reduce<SentenceLength | null>(
    (best, l) => (!best || l.words < best.words ? l : best),
    null,
  );
  const longest = sentenceLengths.reduce<SentenceLength | null>(
    (best, l) => (!best || l.words > best.words ? l : best),
    null,
  );
  const runs = monotonousRuns(sentenceLengths, monotonySpread);
  const paragraphLengths = paragraphs.map((group) => ({
    words: group.reduce((sum, s) => sum + s.words.length, 0),
    span: {
      start: sentenceSpan(group[0]).start,
      end: sentenceSpan(group[group.length - 1]).end,
    },
  }));

  const characters = sentences.reduce(
    (sum, s) => sum + s.sentence.tokens.reduce((n, t) => n + t.text.length, 0),
    0,
  );
  const minutes = wordCount / WORDS_PER_MINUTE;

  const basics: Stat[] = [
    { label: 'Words', value: String(wordCount) },
    { label: 'Sentences', value: String(sentenceCount) },
    { label: 'Paragraphs', value: String(paragraphs.length) },
    {
      label: 'Characters',
      value: String(characters),
      hint: 'Excluding spaces',
    },
    {
      label: 'Reading time',
      value:
        wordCount === 0
          ? '—'
          : minutes < 1
            ? '< 1 min'
            : `${Math.round(minutes)} min`,
      hint: `At ${WORDS_PER_MINUTE} words per minute`,
    },
  ];

  const sentenceStats: Stat[] = [
    {
      label: 'Average length',
      value: formatNumber(mean(lengths)),
      hint: 'Words per sentence',
    },
    {
      label: 'Median length',
      value: formatNumber(median(lengths)),
      hint: 'Median words per sentence.',
    },
    {
      label: 'Variation in length',
      value: formatNumber(standardDeviation(lengths)),
      hint: 'Standard deviation of words per sentence',
    },
    {
      label: 'Shortest sentence',
      value: shortest ? String(shortest.words) : '—',
      hint: 'Shortest sentence by word count.',
      highlight: shortest
        ? { id: 'rhythm:shortest', spans: [shortest.span] }
        : undefined,
    },
    {
      label: 'Longest sentence',
      value: longest ? String(longest.words) : '—',
      hint: 'Longest sentence by word count.',
      highlight: longest
        ? { id: 'rhythm:longest', spans: [longest.span] }
        : undefined,
    },
    {
      label: 'Monotonous runs',
      value: String(runs.length),
      hint: `Stretches of ${MONOTONY_MIN_RUN}+ consecutive sentences whose lengths differ by at most ${monotonySpread} ${monotonySpread === 1 ? 'word' : 'words'}`,
      highlight: { id: 'rhythm:runs', spans: runs },
    },
  ];

  const typeEntries = sentences.map((s): [SentenceType, Span] => [
    s.sentence.type,
    sentenceSpan(s),
  ]);

  const placementEntries = sentences.flatMap((s) =>
    s.sentence.clauses
      .filter(
        (c) => (c.type === 'adverbial' || c.type === 'nonfinite') && c.position,
      )
      .map((c): [ClausePosition, Span] => [
        c.position!,
        absolute(s.paragraph, c),
      ]),
  );

  const openerEntries = sentences.map((s): [Opener, Span] => {
    const { opener, span } = classifyOpener(s);
    return [opener, span];
  });

  const passiveSpans = sentences.flatMap((s) =>
    s.sentence.phrases
      .filter((p) => p.passive)
      .map((p) => absolute(s.paragraph, p)),
  );
  const passiveSentences = sentences.filter((s) =>
    s.sentence.phrases.some((p) => p.passive),
  ).length;
  const clauseCount = sentences.reduce(
    (sum, s) => sum + s.sentence.clauses.length,
    0,
  );
  const dependentClauses = sentences.flatMap((s) =>
    s.sentence.clauses
      .filter((c) => c.type !== 'independent')
      .map((c) => absolute(s.paragraph, c)),
  );

  const syntax: Stat[] = [
    {
      label: 'Clauses per sentence',
      value:
        sentenceCount === 0 ? '—' : formatNumber(clauseCount / sentenceCount),
    },
    {
      label: 'Dependent clauses',
      value: String(dependentClauses.length),
      hint: 'Adverbial, relative, complement, and nonfinite clauses',
      highlight: { id: 'syntax:dependent', spans: dependentClauses },
    },
    {
      label: 'Passive voice',
      value: percent(passiveSentences, sentenceCount),
      hint: `${passiveSpans.length} passive verb phrases; share of sentences containing one`,
      highlight: { id: 'syntax:passive', spans: passiveSpans },
    },
  ];

  const lowerWords = words.map(({ token }) => token.text.toLowerCase());
  const lyAdverbs: Span[] = [];
  const nominalizations: Span[] = [];
  let letters = 0;
  words.forEach(({ s, token }, i) => {
    if (isMannerAdverb(token, lowerWords[i]))
      lyAdverbs.push(tokenSpan(s, token));
    if (isNominalization(token, lowerWords[i]))
      nominalizations.push(tokenSpan(s, token));
    letters += letterCount(token.text);
  });
  const fillers = sentences.flatMap(fillerSpans);
  const diversity = mtld(lowerWords);

  const diction: Stat[] = [
    {
      label: 'Average word length',
      value: wordCount === 0 ? '—' : formatNumber(letters / wordCount),
      hint: 'Letters per word',
    },
    {
      label: 'Lexical diversity',
      value: formatNumber(diversity, 0),
      hint: `MTLD; higher means a more varied vocabulary. Needs at least ${MTLD_MIN_WORDS} words.`,
    },
    {
      label: '-ly adverbs',
      value: String(lyAdverbs.length),
      hint: `${per100(lyAdverbs.length)} per 100 words`,
      highlight: { id: 'diction:ly', spans: lyAdverbs },
    },
    {
      label: 'Filler and hedge words',
      value: String(fillers.length),
      hint: `${per100(fillers.length)} per 100 words`,
      highlight: { id: 'diction:filler', spans: fillers },
    },
    {
      label: 'Nominalizations',
      value: String(nominalizations.length),
      hint: `${per100(nominalizations.length)} per 100 words; nouns formed from verbs or adjectives`,
      highlight: { id: 'diction:nominalizations', spans: nominalizations },
    },
  ];

  const lemmaGroups = new Map<string, typeof words>();
  for (const word of words) {
    if (!REPEATABLE_POS.has(word.token.pos)) continue;
    const lemma = word.token.lemma.toLowerCase();
    if (lemma.length < 3 || REPETITION_STOP_LEMMAS.has(lemma)) continue;
    const uses = lemmaGroups.get(lemma);
    if (uses) uses.push(word);
    else lemmaGroups.set(lemma, [word]);
  }
  const repeated = [...lemmaGroups]
    .filter(([, uses]) => uses.length >= REPEATED_MIN_COUNT)
    .sort(
      ([a, aUses], [b, bUses]) =>
        bUses.length - aUses.length || a.localeCompare(b),
    )
    .slice(0, REPEATED_LIMIT)
    .map(([lemma, uses]) => ({
      key: lemma,
      label: lemma,
      count: uses.length,
      share: uses.length / wordCount,
      highlight: {
        id: `repeated:${lemma}`,
        spans: uses.map(({ s, token }) => tokenSpan(s, token)),
      },
    }));

  const posEntries = words.map(({ s, token }): [PosClass, Span] => [
    posClassOf(token.pos),
    tokenSpan(s, token),
  ]);

  return {
    basics,
    sentenceStats,
    sentenceLengths,
    paragraphLengths: paragraphLengths.map((p) => p.words),
    sentenceHistogram: histogram('histogram:sentence', sentenceLengths),
    paragraphHistogram: histogram('histogram:paragraph', paragraphLengths),
    syntax,
    sentenceTypes: distribution(
      'type',
      SENTENCE_TYPES,
      SENTENCE_TYPE_LABELS,
      typeEntries,
      SENTENCE_TYPE_DESCRIPTIONS,
    ),
    placement: distribution(
      'placement',
      ['fronted', 'medial', 'trailing'],
      POSITION_LABELS,
      placementEntries,
      POSITION_DESCRIPTIONS,
    ),
    openers: distribution(
      'opener',
      Object.keys(OPENER_LABELS) as Opener[],
      OPENER_LABELS,
      openerEntries,
    ),
    diction,
    repeated,
    partsOfSpeech: distribution(
      'pos',
      POS_CLASSES.filter((c) => c !== 'punct'),
      POS_LABELS,
      posEntries,
    ),
  };
}

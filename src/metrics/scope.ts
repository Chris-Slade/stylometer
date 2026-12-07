import {
  sentencesOf,
  type DocModel,
  type DocParagraph,
} from '#/document/model';
import type { Sentence, Token } from '#/parser/types';

const WORD_CHAR = /[\p{L}\p{N}]/u;
const CLITIC = /^(n['’]t|['’](s|d|ll|re|ve|m))$/i;

export interface Span {
  start: number;
  end: number;
}

export interface ScopedSentence {
  key: string;
  paragraph: DocParagraph;
  sentence: Sentence;
  /** Tokens that count as words; contractions like "n't" attach to the preceding word. */
  words: Token[];
}

export interface MetricScope {
  kind: 'document' | 'selection';
  sentences: ScopedSentence[];
  paragraphs: ScopedSentence[][];
}

export function isWord(token: Token): boolean {
  return WORD_CHAR.test(token.text) && !CLITIC.test(token.text);
}

export function absolute(paragraph: DocParagraph, span: Span): Span {
  return {
    start: paragraph.start + span.start,
    end: paragraph.start + span.end,
  };
}

/** Collects the sentences in the document, or only those overlapping a non-empty selection. */
export function scopeOf(doc: DocModel, selection: Span | null): MetricScope {
  const kind =
    selection && selection.end > selection.start ? 'selection' : 'document';
  const sentences: ScopedSentence[] = [];
  const byParagraph = new Map<number, ScopedSentence[]>();

  for (const { paragraph, sentence, key } of sentencesOf(doc)) {
    const span = absolute(paragraph, sentence);
    if (
      kind === 'selection' &&
      (span.end <= selection!.start || span.start >= selection!.end)
    ) {
      continue;
    }
    const scoped = {
      key,
      paragraph,
      sentence,
      words: sentence.tokens.filter(isWord),
    };
    sentences.push(scoped);
    const group = byParagraph.get(paragraph.index) ?? [];
    group.push(scoped);
    byParagraph.set(paragraph.index, group);
  }

  return { kind, sentences, paragraphs: [...byParagraph.values()] };
}

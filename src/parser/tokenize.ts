import model from 'wink-eng-lite-web-model';
/* oxlint-disable typescript/unbound-method -- wink-nlp's `its` helpers are stateless functions passed by reference */
import winkNLP, { type ItsFunction } from 'wink-nlp';

import { COMPLEX_PREPOSITIONS, DEMONSTRATIVES } from './lexicon';
import type { Pos, Token } from './types';

const nlp = winkNLP(model, ['sbd', 'pos']);
const its = nlp.its;
const lemmaOf = its.lemma as unknown as ItsFunction<string>;

const WORD_CHAR = /[\p{L}\p{N}]/u;
const LOWERCASE_START = /^\p{Ll}/u;
const CLOSING_QUOTE = /^["”’']$/;

export function isWordToken(token: Token): boolean {
  return WORD_CHAR.test(token.text);
}

/** Splits a single-line paragraph into sentences of tokens with paragraph-relative offsets. */
export function tokenizeParagraph(text: string): Token[][] {
  const doc = nlp.readDoc(text);
  const tokens = doc.tokens();
  const texts = tokens.out() as string[];
  const spaces = tokens.out(its.precedingSpaces) as string[];
  const tags = tokens.out(its.pos) as Pos[];
  const lemmas = tokens.out(lemmaOf) as string[];

  const spans = doc.sentences().out(its.span) as number[][];
  const sentenceOf = new Int32Array(texts.length).fill(-1);
  spans.forEach(([first, last], index) =>
    sentenceOf.fill(index, first, last + 1),
  );

  const sentences: Token[][] = [];
  let currentSentence = -2;
  let cursor = 0;
  for (let i = 0; i < texts.length; i++) {
    const tokenText = texts[i];
    cursor += spaces[i].length;
    const start = text.startsWith(tokenText, cursor)
      ? cursor
      : text.indexOf(tokenText, cursor);
    if (start < 0) continue;
    cursor = start + tokenText.length;
    if (tags[i] === 'SPACE' || tokenText.trim() === '') continue;
    const token: Token = {
      text: tokenText,
      start,
      end: cursor,
      pos: tags[i],
      lemma: lemmas[i] ?? tokenText.toLowerCase(),
    };
    if (sentenceOf[i] !== currentSentence || sentences.length === 0) {
      currentSentence = sentenceOf[i];
      sentences.push([]);
    }
    sentences.at(-1)!.push(token);
  }

  const merged = mergeDialogueTags(sentences);
  for (const sentence of merged) retag(sentence);
  return merged;
}

function mergeDialogueTags(sentences: Token[][]): Token[][] {
  const merged: Token[][] = [];
  for (const sentence of sentences) {
    const previous = merged.at(-1);
    const first = sentence.find(isWordToken);
    if (
      previous &&
      first &&
      CLOSING_QUOTE.test(previous.at(-1)!.text) &&
      LOWERCASE_START.test(first.text)
    ) {
      previous.push(...sentence);
    } else {
      merged.push(sentence);
    }
  }
  return merged;
}

function retag(tokens: Token[]): void {
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const lower = token.text.toLowerCase();
    const previous = tokens[i - 1];
    const next = tokens[i + 1];

    if (COMPLEX_PREPOSITIONS.get(lower)?.has(next?.text.toLowerCase() ?? '')) {
      token.pos = 'ADP';
      continue;
    }

    if (
      DEMONSTRATIVES.has(lower) &&
      token.pos === 'SCONJ' &&
      next &&
      ['NOUN', 'ADJ', 'PROPN', 'NUM'].includes(next.pos) &&
      (!previous || ['PUNCT', 'ADP', 'CCONJ'].includes(previous.pos))
    ) {
      token.pos = 'DET';
    }
  }
}

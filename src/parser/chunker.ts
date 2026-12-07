import {
  COMPLEX_PREPOSITIONS,
  NEGATION,
  PASSIVE_AUXILIARIES,
  POSSESSIVE_DETERMINERS,
  WH_COMPLEMENTIZERS,
} from './lexicon';
import type { Phrase, PhraseType, Token } from './types';

const NOMINAL_HEADS = new Set(['NOUN', 'PROPN', 'NUM', 'PRON']);
const NP_MODIFIERS = new Set(['ADJ', 'NOUN', 'PROPN', 'NUM']);

function lower(token: Token | undefined): string {
  return token?.text.toLowerCase() ?? '';
}

function isWhWord(token: Token): boolean {
  return WH_COMPLEMENTIZERS.has(lower(token)) || lower(token) === 'that';
}

function isInfinitiveMarker(tokens: Token[], i: number): boolean {
  if (lower(tokens[i]) !== 'to') return false;
  let j = i + 1;
  while (tokens[j]?.pos === 'ADV' || NEGATION.has(lower(tokens[j]))) j++;
  return tokens[j]?.pos === 'VERB' || tokens[j]?.pos === 'AUX';
}

/** Returns the exclusive end of a noun or adjective phrase starting at `i`, or `i` if none starts there. */
function matchNominal(
  tokens: Token[],
  i: number,
): { end: number; type: PhraseType } {
  const first = tokens[i];
  if (!first) return { end: i, type: 'NP' };

  if (first.pos === 'PRON' && !POSSESSIVE_DETERMINERS.has(lower(first))) {
    if (isWhWord(first)) return { end: i, type: 'NP' };
    return { end: i + 1, type: 'NP' };
  }

  let j = i;
  let hasDeterminer = false;
  while (
    tokens[j] &&
    (tokens[j].pos === 'DET' ||
      POSSESSIVE_DETERMINERS.has(lower(tokens[j])) ||
      tokens[j].pos === 'NUM')
  ) {
    if (
      lower(tokens[j]) === 'whose' ||
      (tokens[j].pos !== 'DET' && isWhWord(tokens[j]))
    )
      break;
    hasDeterminer = true;
    j++;
  }

  let lastHead = -1;
  let lastAdjective = -1;
  while (tokens[j]) {
    const token = tokens[j];
    const next = tokens[j + 1];
    if (NP_MODIFIERS.has(token.pos)) {
      if (token.pos === 'ADJ') lastAdjective = j;
      else lastHead = j;
      j++;
    } else if (
      token.pos === 'ADV' &&
      next &&
      (next.pos === 'ADJ' || next.pos === 'ADV')
    ) {
      j++;
    } else if (
      token.pos === 'VERB' &&
      /ing$|ed$/i.test(token.text) &&
      next &&
      NOMINAL_HEADS.has(next.pos) &&
      j > i
    ) {
      j++;
    } else if (
      token.pos === 'PART' &&
      /^['’]s?$/i.test(token.text) &&
      lastHead === j - 1
    ) {
      j++;
    } else if (
      token.text === '-' &&
      next &&
      NP_MODIFIERS.has(next.pos) &&
      j > i
    ) {
      j++;
    } else {
      break;
    }
  }

  if (lastHead >= 0)
    return { end: Math.max(lastHead, lastAdjective) + 1, type: 'NP' };
  if (lastAdjective >= 0)
    return { end: lastAdjective + 1, type: hasDeterminer ? 'NP' : 'AdjP' };
  if (hasDeterminer) return { end: j, type: 'NP' };
  return { end: i, type: 'NP' };
}

function matchVerbal(tokens: Token[], i: number): number {
  let j = i;
  if (isInfinitiveMarker(tokens, j)) j++;
  let sawVerb = false;
  while (tokens[j]) {
    const token = tokens[j];
    if (token.pos === 'AUX') {
      sawVerb = true;
      j++;
    } else if (
      NEGATION.has(lower(token)) ||
      (token.pos === 'PART' && /n['’]t$/i.test(token.text))
    ) {
      j++;
    } else if (token.pos === 'ADV' && j > i && lookaheadVerb(tokens, j + 1)) {
      j++;
    } else if (token.pos === 'VERB') {
      j++;
      sawVerb = true;
      if (!(tokens[j]?.pos === 'VERB' && sawAuxiliaryBefore(tokens, i, j)))
        break;
    } else {
      break;
    }
  }
  if (!sawVerb) return i;
  while (
    j > i &&
    (tokens[j - 1].pos === 'ADV' || NEGATION.has(lower(tokens[j - 1])))
  )
    j--;
  return j;
}

function sawAuxiliaryBefore(
  tokens: Token[],
  from: number,
  to: number,
): boolean {
  for (let k = from; k < to; k++) if (tokens[k].pos === 'AUX') return true;
  return false;
}

function lookaheadVerb(tokens: Token[], j: number): boolean {
  for (let k = j; k < j + 3 && tokens[k]; k++) {
    if (tokens[k].pos === 'VERB' || tokens[k].pos === 'AUX') return true;
    if (tokens[k].pos !== 'ADV' && !NEGATION.has(lower(tokens[k])))
      return false;
  }
  return false;
}

function matchAdverbial(
  tokens: Token[],
  i: number,
): { end: number; type: PhraseType } {
  let j = i;
  while (tokens[j]?.pos === 'ADV' && !isWhWord(tokens[j])) j++;
  if (j > i && tokens[j]?.pos === 'ADJ') {
    while (tokens[j]?.pos === 'ADJ') j++;
    return { end: j, type: 'AdjP' };
  }
  return { end: j, type: 'AdvP' };
}

function isParticleCandidate(tokens: Token[], i: number): boolean {
  const next = tokens[i + 1];
  return (
    !next ||
    next.pos === 'PUNCT' ||
    next.pos === 'CCONJ' ||
    next.pos === 'SCONJ' ||
    next.pos === 'ADP'
  );
}

export function isFiniteVerbPhrase(tokens: Token[], phrase: Phrase): boolean {
  const words = tokens.slice(phrase.tokenStart, phrase.tokenEnd);
  if (lower(words[0]) === 'to') return false;
  if (words.some((token) => token.pos === 'AUX')) return true;
  const head = words.findLast((token) => token.pos === 'VERB');
  return !!head && !/ing$/i.test(head.text);
}

function isPassiveVerbPhrase(tokens: Token[], phrase: Phrase): boolean {
  const words = tokens.slice(phrase.tokenStart, phrase.tokenEnd);
  const auxiliary = words.findIndex((token) =>
    PASSIVE_AUXILIARIES.has(token.lemma.toLowerCase()),
  );
  if (auxiliary < 0) return false;
  return words
    .slice(auxiliary + 1)
    .some(
      (token) =>
        token.pos === 'VERB' &&
        token.text.toLowerCase() !== token.lemma.toLowerCase() &&
        !/ing$/i.test(token.text) &&
        !/s$/i.test(token.text),
    );
}

export function chunk(tokens: Token[]): Phrase[] {
  const phrases: Phrase[] = [];
  const push = (type: PhraseType, tokenStart: number, tokenEnd: number) => {
    phrases.push({
      type,
      tokenStart,
      tokenEnd,
      start: tokens[tokenStart].start,
      end: tokens[tokenEnd - 1].end,
    });
  };

  let i = 0;
  while (i < tokens.length) {
    const token = tokens[i];
    const previousPhrase = phrases.at(-1);

    if (
      token.pos === 'PUNCT' ||
      token.pos === 'CCONJ' ||
      token.pos === 'SCONJ' ||
      token.pos === 'INTJ' ||
      token.pos === 'SYM'
    ) {
      i++;
      continue;
    }

    if (
      token.pos === 'ADP' ||
      (lower(token) === 'to' && !isInfinitiveMarker(tokens, i))
    ) {
      if (
        previousPhrase?.type === 'VP' &&
        previousPhrase.tokenEnd === i &&
        isParticleCandidate(tokens, i)
      ) {
        previousPhrase.tokenEnd = i + 1;
        previousPhrase.end = token.end;
        i++;
        continue;
      }
      const objectStart = COMPLEX_PREPOSITIONS.get(lower(token))?.has(
        lower(tokens[i + 1]),
      )
        ? i + 2
        : i + 1;
      const object = matchNominal(tokens, objectStart);
      if (object.end > objectStart) {
        push('PP', i, object.end);
        i = object.end;
      } else {
        i++;
      }
      continue;
    }

    const verbalEnd = matchVerbal(tokens, i);
    if (verbalEnd > i) {
      push('VP', i, verbalEnd);
      i = verbalEnd;
      continue;
    }

    const nominal = matchNominal(tokens, i);
    if (nominal.end > i) {
      push(nominal.type, i, nominal.end);
      i = nominal.end;
      continue;
    }

    const adverbial = matchAdverbial(tokens, i);
    if (adverbial.end > i) {
      push(adverbial.type, i, adverbial.end);
      i = adverbial.end;
      continue;
    }

    i++;
  }

  for (const phrase of phrases) {
    if (phrase.type !== 'VP') continue;
    phrase.finite = isFiniteVerbPhrase(tokens, phrase);
    phrase.passive = isPassiveVerbPhrase(tokens, phrase);
  }
  return phrases;
}

export function indexPhrases(tokens: Token[], phrases: Phrase[]): void {
  for (const token of tokens) delete token.phrase;
  phrases.forEach((phrase, index) => {
    for (let k = phrase.tokenStart; k < phrase.tokenEnd; k++)
      tokens[k].phrase = index;
  });
}

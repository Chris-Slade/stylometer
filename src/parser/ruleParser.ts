import { chunk, indexPhrases } from './chunker';
import { detectClauses } from './clauses';
import { tokenizeParagraph } from './tokenize';
import type {
  Clause,
  ParagraphParse,
  Parser,
  Phrase,
  Sentence,
  SentenceType,
  Token,
} from './types';

const WORD_CHAR = /[\p{L}\p{N}]/u;
const FINITE_DEPENDENTS = new Set(['adverbial', 'relative', 'complement']);

function addPronounPhrases(tokens: Token[], phrases: Phrase[]): Phrase[] {
  const added = tokens.flatMap((token, k): Phrase[] =>
    token.pos === 'PRON' && token.phrase === undefined && !token.role
      ? [
          {
            type: 'NP',
            tokenStart: k,
            tokenEnd: k + 1,
            start: token.start,
            end: token.end,
          },
        ]
      : [],
  );
  return [...phrases, ...added].sort((a, b) => a.tokenStart - b.tokenStart);
}

function assignRoles(tokens: Token[], phrases: Phrase[]): void {
  tokens.forEach((token, k) => {
    if (token.role) return;
    if (!WORD_CHAR.test(token.text)) {
      token.role = 'punctuation';
      return;
    }
    if (token.pos === 'CCONJ') {
      token.role = 'coordinator';
      return;
    }
    if (token.pos === 'SCONJ') {
      token.role = 'subordinator';
      return;
    }
    const phrase =
      token.phrase === undefined ? undefined : phrases[token.phrase];
    const leadsPrepositionalPhrase =
      phrase?.type === 'PP' && phrase.tokenStart === k;
    if (token.pos === 'ADP' && (leadsPrepositionalPhrase || !phrase))
      token.role = 'preposition';
  });
}

function classify(clauses: Clause[], phrases: Phrase[]): SentenceType {
  if (!phrases.some((phrase) => phrase.type === 'VP' && phrase.finite))
    return 'fragment';
  const independents = clauses.filter(
    (clause) => clause.type === 'independent',
  ).length;
  const dependents = clauses.filter((clause) =>
    FINITE_DEPENDENTS.has(clause.type),
  ).length;
  if (independents === 0) return 'fragment';
  if (independents > 1) return dependents > 0 ? 'compound-complex' : 'compound';
  return dependents > 0 ? 'complex' : 'simple';
}

function buildSentence(tokens: Token[]): Sentence {
  const chunked = chunk(tokens);
  indexPhrases(tokens, chunked);
  const clauses = detectClauses(tokens, chunked);
  const phrases = addPronounPhrases(
    tokens,
    chunked.filter((phrase) => phrase.tokenEnd > phrase.tokenStart),
  );
  indexPhrases(tokens, phrases);
  assignRoles(tokens, phrases);
  return {
    start: tokens[0].start,
    end: tokens.at(-1)!.end,
    tokens,
    phrases,
    clauses,
    type: classify(clauses, phrases),
  };
}

export const ruleParser: Parser = {
  parseParagraph(text: string): ParagraphParse {
    return {
      sentences: tokenizeParagraph(text)
        .filter((tokens) => tokens.length > 0)
        .map(buildSentence),
    };
  },
};

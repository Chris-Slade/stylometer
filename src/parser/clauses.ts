import {
  AMBIGUOUS_SUBORDINATORS,
  BARE_COMPLEMENT_VERBS,
  BOUNDARY_PUNCTUATION,
  CLAUSE_SEPARATORS,
  CLAUSE_TAKING_ADJECTIVES,
  COORDINATORS,
  RELATIVE_ADVERBS,
  STRICT_SUBORDINATORS,
  SUBORDINATOR_PAIRS,
  WH_COMPLEMENTIZERS,
  WH_RELATIVIZERS,
} from './lexicon';
import type { Clause, ClauseType, FunctionRole, Phrase, Token } from './types';

const NOMINAL = new Set(['NOUN', 'PROPN', 'PRON', 'NUM']);
const TERMINAL = /^[.!?…"”’')\]]+$/;

interface Opener {
  type: Exclude<ClauseType, 'independent'>;
  /** Roles for the tokens the opener spans, starting at the opener position. Empty when the clause begins with an ordinary phrase. */
  roles: (FunctionRole | undefined)[];
}

interface OpenClause {
  index: number;
  hasVerb: boolean;
}

function lower(token: Token | undefined): string {
  return token?.text.toLowerCase() ?? '';
}

class SentenceContext {
  readonly phraseStartingAt = new Map<number, Phrase>();

  constructor(
    readonly tokens: Token[],
    readonly phrases: Phrase[],
  ) {
    for (const phrase of phrases)
      this.phraseStartingAt.set(phrase.tokenStart, phrase);
  }

  previousWord(i: number): number {
    let j = i - 1;
    while (j >= 0 && this.tokens[j].pos === 'PUNCT') j--;
    return j;
  }

  isNominal(i: number): boolean {
    const token = this.tokens[i];
    if (!token) return false;
    if (NOMINAL.has(token.pos)) return true;
    return (
      token.phrase !== undefined && this.phrases[token.phrase].type === 'NP'
    );
  }

  isVerbal(i: number): boolean {
    const token = this.tokens[i];
    return !!token && (token.pos === 'VERB' || token.pos === 'AUX');
  }

  finiteVerbPhraseAt(i: number): Phrase | undefined {
    const phrase = this.phraseStartingAt.get(i);
    return phrase?.type === 'VP' && phrase.finite ? phrase : undefined;
  }

  /** True when a subject noun phrase followed by a finite verb phrase starts at `i`. */
  subjectVerbAhead(i: number): boolean {
    let j = i;
    while (this.tokens[j]?.pos === 'ADV') j++;
    const subject = this.phraseStartingAt.get(j);
    if (!subject || subject.type !== 'NP') return false;
    j = subject.tokenEnd;
    while (this.tokens[j]?.pos === 'ADV') j++;
    return !!this.finiteVerbPhraseAt(j);
  }

  verbAhead(i: number): boolean {
    for (let j = i; j < this.tokens.length; j++) {
      if (BOUNDARY_PUNCTUATION.has(this.tokens[j].text)) return false;
      if (this.phraseStartingAt.get(j)?.type === 'VP') return true;
    }
    return false;
  }

  commaBeforeFiniteVerb(i: number): boolean {
    for (let j = i; j < this.tokens.length; j++) {
      if (this.tokens[j].text === ',') return true;
      if (this.finiteVerbPhraseAt(j)) return false;
    }
    return false;
  }
}

const SUBORDINATOR: FunctionRole = 'subordinator';
const RELATIVIZER: FunctionRole = 'relativizer';

function detectOpener(
  ctx: SentenceContext,
  i: number,
  isSentenceStart: boolean,
): Opener | null {
  const { tokens } = ctx;
  const token = tokens[i];
  const word = lower(token);
  const next = lower(tokens[i + 1]);
  const previousIndex = ctx.previousWord(i);
  const previous = tokens[previousIndex];

  if (
    token.pos === 'ADP' &&
    WH_RELATIVIZERS.has(next) &&
    ctx.isNominal(previousIndex)
  ) {
    return { type: 'relative', roles: ['preposition', RELATIVIZER] };
  }

  if (SUBORDINATOR_PAIRS.get(word)?.has(next))
    return { type: 'adverbial', roles: [SUBORDINATOR, SUBORDINATOR] };

  if (word === 'in' && next === 'order' && lower(tokens[i + 2]) === 'to') {
    return { type: 'nonfinite', roles: [SUBORDINATOR, SUBORDINATOR] };
  }

  if (WH_RELATIVIZERS.has(word)) {
    if (isSentenceStart) return null;
    if (ctx.isNominal(previousIndex))
      return { type: 'relative', roles: [RELATIVIZER] };
    if (
      ctx.isVerbal(previousIndex) ||
      previous?.pos === 'ADJ' ||
      previous?.pos === 'ADP'
    ) {
      return { type: 'complement', roles: [SUBORDINATOR] };
    }
    return null;
  }

  if (word === 'that' && token.pos !== 'DET') {
    const clauseFollows =
      ctx.isVerbal(i + 1) ||
      tokens[i + 1]?.pos === 'ADV' ||
      ctx.subjectVerbAhead(i + 1);
    if (!clauseFollows) return null;
    if (ctx.isNominal(previousIndex))
      return { type: 'relative', roles: [RELATIVIZER] };
    if (
      ctx.isVerbal(previousIndex) ||
      previous?.pos === 'ADJ' ||
      CLAUSE_TAKING_ADJECTIVES.has(lower(previous))
    ) {
      return { type: 'complement', roles: [SUBORDINATOR] };
    }
    if (token.pos === 'SCONJ' && ctx.subjectVerbAhead(i + 1))
      return { type: 'complement', roles: [SUBORDINATOR] };
    return null;
  }

  if (
    RELATIVE_ADVERBS.has(word) &&
    ctx.isNominal(previousIndex) &&
    ctx.subjectVerbAhead(i + 1)
  ) {
    return { type: 'relative', roles: [RELATIVIZER] };
  }

  if (
    WH_COMPLEMENTIZERS.has(word) &&
    !isSentenceStart &&
    (ctx.isVerbal(previousIndex) || previous?.pos === 'ADP')
  ) {
    if (ctx.verbAhead(i + 1))
      return { type: 'complement', roles: [SUBORDINATOR] };
  }

  if (STRICT_SUBORDINATORS.has(word) && token.pos !== 'ADP') {
    const isQuestion =
      isSentenceStart &&
      tokens[i + 1]?.pos === 'AUX' &&
      (word === 'when' || word === 'where');
    return isQuestion ? null : { type: 'adverbial', roles: [SUBORDINATOR] };
  }

  if (AMBIGUOUS_SUBORDINATORS.has(word) && ctx.subjectVerbAhead(i + 1)) {
    return { type: 'adverbial', roles: [SUBORDINATOR] };
  }

  const phrase = ctx.phraseStartingAt.get(i);
  if (phrase?.type === 'VP' && !phrase.finite) {
    if (word === 'to') return { type: 'nonfinite', roles: [] };
    if (isSentenceStart && ctx.commaBeforeFiniteVerb(i))
      return { type: 'nonfinite', roles: [] };
    if (
      previous?.text === ',' &&
      /ing$/i.test(tokens[phrase.tokenEnd - 1].text)
    )
      return { type: 'nonfinite', roles: [] };
  }
  if (
    isSentenceStart &&
    token.pos === 'VERB' &&
    /(ed|en)$/i.test(token.text) &&
    ctx.commaBeforeFiniteVerb(i + 1)
  ) {
    return { type: 'nonfinite', roles: [] };
  }

  if (
    previousIndex === i - 1 &&
    previous?.pos === 'VERB' &&
    BARE_COMPLEMENT_VERBS.has(previous.lemma.toLowerCase()) &&
    ctx.subjectVerbAhead(i)
  ) {
    return { type: 'complement', roles: [] };
  }

  return null;
}

function startsCoordinateClause(ctx: SentenceContext, i: number): boolean {
  const token = ctx.tokens[i];
  if (token.pos === 'CCONJ')
    return COORDINATORS.has(lower(token)) && ctx.subjectVerbAhead(i + 1);
  if (CLAUSE_SEPARATORS.has(token.text) || token.text === ',') {
    const j = ctx.tokens[i + 1]?.pos === 'CCONJ' ? i + 2 : i + 1;
    return ctx.subjectVerbAhead(j);
  }
  return false;
}

/** Where the subject of the verb phrase at `verbStart` begins, if a noun phrase sits right before it. */
function subjectStart(
  ctx: SentenceContext,
  verbStart: number,
  floor: number,
): number {
  let j = verbStart - 1;
  while (j > floor && ctx.tokens[j].pos === 'ADV') j--;
  const phraseIndex = ctx.tokens[j]?.phrase;
  if (phraseIndex === undefined) return verbStart;
  const phrase = ctx.phrases[phraseIndex];
  if (phrase.type !== 'NP' || phrase.tokenStart <= floor) return verbStart;
  return phrase.tokenStart;
}

function detachLeadingToken(ctx: SentenceContext, k: number): void {
  const phraseIndex = ctx.tokens[k].phrase;
  if (phraseIndex === undefined) return;
  const phrase = ctx.phrases[phraseIndex];
  if (phrase.tokenStart !== k) return;
  delete ctx.tokens[k].phrase;
  ctx.phraseStartingAt.delete(k);
  phrase.tokenStart = k + 1;
  if (phrase.tokenStart >= phrase.tokenEnd) return;
  phrase.start = ctx.tokens[k + 1].start;
  if (phrase.type === 'PP') phrase.type = 'NP';
  ctx.phraseStartingAt.set(k + 1, phrase);
}

class ClauseBuilder {
  readonly clauses: Clause[] = [];
  readonly stack: OpenClause[] = [];
  root: OpenClause | null = null;
  private readonly orphans: number[] = [];

  constructor(private readonly tokens: Token[]) {}

  get top(): OpenClause | undefined {
    return this.stack.at(-1);
  }

  typeOf(entry: OpenClause | undefined): ClauseType | undefined {
    return entry ? this.clauses[entry.index].type : undefined;
  }

  open(type: ClauseType, at: number): OpenClause {
    const parent = type === 'independent' ? undefined : this.top?.index;
    this.clauses.push({
      type,
      tokenStart: at,
      tokenEnd: at,
      start: 0,
      end: 0,
      parent,
    });
    const entry: OpenClause = {
      index: this.clauses.length - 1,
      hasVerb: false,
    };
    if (type !== 'independent' && parent === undefined)
      this.orphans.push(entry.index);
    this.stack.push(entry);
    return entry;
  }

  close(at: number): void {
    const entry = this.stack.pop();
    if (entry)
      this.clauses[entry.index].tokenEnd = Math.min(at, this.tokens.length);
  }

  openRoot(at: number): void {
    this.root = this.open('independent', at);
    for (const orphan of this.orphans.splice(0))
      this.clauses[orphan].parent = this.root.index;
  }
}

/**
 * Segments a sentence into clauses using function words, punctuation, and finite verb phrases.
 * Sets `role` on clause-introducing tokens and `clause` on every token, and may shorten a phrase
 * whose first token turns out to introduce a clause.
 */
export function detectClauses(tokens: Token[], phrases: Phrase[]): Clause[] {
  const firstWord = tokens.findIndex((token) => token.pos !== 'PUNCT');
  if (firstWord < 0) return [];

  const ctx = new SentenceContext(tokens, phrases);
  const b = new ClauseBuilder(tokens);

  let lastWord = tokens.length - 1;
  while (
    lastWord >= 0 &&
    tokens[lastWord].pos === 'PUNCT' &&
    TERMINAL.test(tokens[lastWord].text)
  )
    lastWord--;

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const isSentenceStart = tokens
      .slice(firstWord, i)
      .every((t) => t.pos === 'ADV' || t.pos === 'PUNCT');

    if (i > lastWord) {
      if (b.root) while (b.stack.length > 1) b.close(i);
      continue;
    }

    if (BOUNDARY_PUNCTUATION.has(token.text)) {
      const top = b.top;
      if (top && b.typeOf(top) !== 'independent' && top.hasVerb) {
        if (b.root) {
          b.close(i);
        } else {
          while (b.stack.length > 1) b.close(i);
          b.close(i + 1);
          b.openRoot(i + 1);
          continue;
        }
      }
      const current = b.top;
      if (
        current &&
        b.typeOf(current) === 'independent' &&
        current.hasVerb &&
        startsCoordinateClause(ctx, i)
      ) {
        b.close(i + 1);
        b.openRoot(i + 1);
      }
      continue;
    }

    if (
      token.pos === 'CCONJ' &&
      b.typeOf(b.top) === 'independent' &&
      b.top!.hasVerb &&
      startsCoordinateClause(ctx, i)
    ) {
      b.close(i);
      b.openRoot(i);
      continue;
    }

    const opener = detectOpener(ctx, i, isSentenceStart);
    if (opener) {
      if (b.stack.length === 0 && !isSentenceStart) b.openRoot(firstWord);
      const entry = b.open(opener.type, i);
      opener.roles.forEach((role, offset) => {
        if (!role) return;
        tokens[i + offset].role = role;
        detachLeadingToken(ctx, i + offset);
      });
      if (opener.type === 'nonfinite') entry.hasVerb = true;
      if (opener.roles.length > 1) i += opener.roles.length - 1;
      if (opener.roles.length > 0) continue;
    }

    if (b.stack.length === 0) b.openRoot(i);

    const phrase = ctx.phraseStartingAt.get(i);
    if (phrase?.type !== 'VP') continue;
    let current = b.top!;
    if (
      phrase.finite &&
      current.hasVerb &&
      b.typeOf(current) !== 'independent'
    ) {
      while (
        b.stack.length > 1 &&
        current.hasVerb &&
        b.typeOf(current) !== 'independent'
      ) {
        b.close(subjectStart(ctx, i, b.clauses[current.index].tokenStart));
        current = b.top!;
      }
      if (!b.root && current.hasVerb && b.typeOf(current) !== 'independent') {
        const subject = subjectStart(
          ctx,
          i,
          b.clauses[current.index].tokenStart,
        );
        b.close(subject);
        b.openRoot(subject);
        current = b.top!;
      }
    }
    current.hasVerb = true;
  }

  while (b.stack.length > 0)
    b.close(b.top === b.root ? tokens.length : lastWord + 1);

  return finalize(tokens, b.clauses);
}

/** Yields the indices of a clause's ancestors, nearest first, stopping if the chain loops. */
function* ancestors(
  clauses: readonly Clause[],
  index: number,
): Generator<number> {
  const seen = new Set([index]);
  for (
    let parent = clauses[index].parent;
    parent !== undefined;
    parent = clauses[parent].parent
  ) {
    if (seen.has(parent)) return;
    seen.add(parent);
    yield parent;
  }
}

function finalize(tokens: Token[], clauses: Clause[]): Clause[] {
  const kept = clauses.filter((clause) => clause.tokenEnd > clause.tokenStart);
  const remap = new Map(
    clauses.map((clause, index) => [index, kept.indexOf(clause)]),
  );
  for (const clause of kept) {
    const parent =
      clause.parent === undefined ? -1 : (remap.get(clause.parent) ?? -1);
    clause.parent = parent < 0 ? undefined : parent;
    clause.start = tokens[clause.tokenStart].start;
    clause.end = tokens[clause.tokenEnd - 1].end;
  }

  const depths = kept.map((_, index) => [...ancestors(kept, index)].length);
  const shallowFirst = kept
    .map((_, index) => index)
    .sort((a, b) => depths[a] - depths[b] || a - b);
  for (const token of tokens) delete token.clause;
  for (const index of shallowFirst) {
    const clause = kept[index];
    for (let k = clause.tokenStart; k < clause.tokenEnd; k++)
      tokens[k].clause = index;
  }

  for (const clause of kept) {
    if (clause.type === 'independent' || clause.parent === undefined) continue;
    let before = false;
    let after = false;
    tokens.forEach((token, k) => {
      if (
        token.clause !== clause.parent ||
        token.pos === 'PUNCT' ||
        token.pos === 'CCONJ'
      )
        return;
      if (k < clause.tokenStart) before = true;
      if (k >= clause.tokenEnd) after = true;
    });
    clause.position = !before ? 'fronted' : !after ? 'trailing' : 'medial';
  }

  return kept;
}

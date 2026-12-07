export type Pos =
  | 'ADJ'
  | 'ADP'
  | 'ADV'
  | 'AUX'
  | 'CCONJ'
  | 'DET'
  | 'INTJ'
  | 'NOUN'
  | 'NUM'
  | 'PART'
  | 'PRON'
  | 'PROPN'
  | 'PUNCT'
  | 'SCONJ'
  | 'SYM'
  | 'VERB'
  | 'X'
  | 'SPACE';

export type FunctionRole =
  | 'coordinator'
  | 'subordinator'
  | 'relativizer'
  | 'preposition'
  | 'punctuation';

export const FUNCTION_ROLES: readonly FunctionRole[] = [
  'punctuation',
  'coordinator',
  'subordinator',
  'relativizer',
  'preposition',
];

export type PhraseType = 'NP' | 'VP' | 'PP' | 'AdjP' | 'AdvP';

export const PHRASE_TYPES: readonly PhraseType[] = [
  'NP',
  'VP',
  'PP',
  'AdjP',
  'AdvP',
];

export type ClauseType =
  | 'independent'
  | 'adverbial'
  | 'relative'
  | 'complement'
  | 'nonfinite';

export const CLAUSE_TYPES: readonly ClauseType[] = [
  'independent',
  'adverbial',
  'relative',
  'complement',
  'nonfinite',
];

export type ClausePosition = 'fronted' | 'medial' | 'trailing';

export type SentenceType =
  | 'simple'
  | 'compound'
  | 'complex'
  | 'compound-complex'
  | 'fragment';

export const SENTENCE_TYPES: readonly SentenceType[] = [
  'simple',
  'compound',
  'complex',
  'compound-complex',
  'fragment',
];

/** Character offsets are relative to the start of the paragraph. */
export interface Span {
  start: number;
  end: number;
}

export interface Token extends Span {
  text: string;
  pos: Pos;
  lemma: string;
  role?: FunctionRole;
  /** Index into `Sentence.phrases`. */
  phrase?: number;
  /** Index into `Sentence.clauses` of the innermost clause containing the token. */
  clause?: number;
}

/** Token ranges are sentence-local and end-exclusive. */
export interface TokenRange {
  tokenStart: number;
  tokenEnd: number;
}

export interface Phrase extends Span, TokenRange {
  type: PhraseType;
  passive?: boolean;
  finite?: boolean;
}

export interface Clause extends Span, TokenRange {
  type: ClauseType;
  parent?: number;
  position?: ClausePosition;
}

export interface Sentence extends Span {
  tokens: Token[];
  phrases: Phrase[];
  clauses: Clause[];
  type: SentenceType;
}

export interface ParagraphParse {
  sentences: Sentence[];
}

export interface Parser {
  parseParagraph(text: string): ParagraphParse;
}

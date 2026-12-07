export const COORDINATORS = new Set([
  'and',
  'but',
  'or',
  'nor',
  'for',
  'so',
  'yet',
]);

/** Words that introduce an adverbial clause regardless of what follows. */
export const STRICT_SUBORDINATORS = new Set([
  'because',
  'although',
  'though',
  'unless',
  'whereas',
  'whenever',
  'wherever',
  'while',
  'whilst',
  'whether',
  'if',
  'when',
  'once',
]);

/** Words that introduce an adverbial clause only when a subject and finite verb follow; otherwise prepositions. */
export const AMBIGUOUS_SUBORDINATORS = new Set([
  'after',
  'before',
  'since',
  'until',
  'till',
  'as',
  'than',
  'where',
]);

/** Two-word subordinators whose first word starts the clause. */
export const SUBORDINATOR_PAIRS: ReadonlyMap<
  string,
  ReadonlySet<string>
> = new Map([
  ['even', new Set(['though', 'if', 'when'])],
  ['as', new Set(['if', 'though'])],
  ['so', new Set(['that'])],
  ['now', new Set(['that'])],
  ['provided', new Set(['that'])],
  ['given', new Set(['that'])],
  ['except', new Set(['that'])],
]);

/** Subordinator-looking words that act as prepositions when followed by these words ("because of"). */
export const COMPLEX_PREPOSITIONS: ReadonlyMap<
  string,
  ReadonlySet<string>
> = new Map([
  ['because', new Set(['of'])],
  ['instead', new Set(['of'])],
  ['rather', new Set(['than'])],
  ['due', new Set(['to'])],
  ['according', new Set(['to'])],
  ['thanks', new Set(['to'])],
]);

export const WH_RELATIVIZERS = new Set(['who', 'whom', 'whose', 'which']);

export const WH_COMPLEMENTIZERS = new Set([
  'what',
  'whether',
  'if',
  'how',
  'why',
  'where',
  'when',
  'who',
  'whom',
  'which',
  'whoever',
  'whatever',
]);

export const RELATIVE_ADVERBS = new Set(['where', 'when', 'why']);

export const POSSESSIVE_DETERMINERS = new Set([
  'my',
  'your',
  'his',
  'her',
  'its',
  'our',
  'their',
  'whose',
]);

export const DEMONSTRATIVES = new Set(['this', 'that', 'these', 'those']);

export const PASSIVE_AUXILIARIES = new Set(['be', 'get']);

/** Adjectives that take a clausal complement ("sure that"), used to read "that" as a complementizer. */
export const CLAUSE_TAKING_ADJECTIVES = new Set([
  'sure',
  'certain',
  'glad',
  'afraid',
  'aware',
  'convinced',
  'happy',
  'sorry',
  'clear',
  'true',
  'likely',
  'possible',
  'obvious',
  'surprised',
]);

export const NEGATION = new Set(['not', "n't", 'never']);

/** Verbs whose clausal complement often omits "that" ("she said he left"). */
export const BARE_COMPLEMENT_VERBS = new Set([
  'say',
  'think',
  'know',
  'believe',
  'feel',
  'hope',
  'wish',
  'suppose',
  'guess',
  'realize',
  'realise',
  'suspect',
  'expect',
  'imagine',
  'remember',
  'notice',
  'decide',
  'admit',
  'claim',
  'insist',
  'assume',
  'figure',
  'fear',
  'bet',
  'swear',
]);

export const BOUNDARY_PUNCTUATION = new Set([
  ',',
  ';',
  ':',
  '—',
  '–',
  '--',
  '(',
  ')',
]);

export const CLAUSE_SEPARATORS = new Set([';', ':', '—', '–', '--']);

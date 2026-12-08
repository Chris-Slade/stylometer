import type {
  ClausePosition,
  ClauseType,
  FunctionRole,
  PhraseType,
  SentenceType,
} from '#/parser/types';
import type { PosClass } from '#/render/nodes';
import type {
  FontChoice,
  FontSize,
  View,
  Measure,
  Redaction,
} from '#/state/settings';

export const PHRASE_LABELS: Record<PhraseType, string> = {
  NP: 'Noun phrase',
  VP: 'Verb phrase',
  PP: 'Prepositional phrase',
  AdjP: 'Adjective phrase',
  AdvP: 'Adverb phrase',
};

export const CLAUSE_LABELS: Record<ClauseType, string> = {
  independent: 'Independent',
  adverbial: 'Adverbial',
  relative: 'Relative',
  complement: 'Complement',
  nonfinite: 'Nonfinite',
};

export const CLAUSE_DESCRIPTIONS: Record<ClauseType, string> = {
  independent: 'Main clause that can stand as a sentence',
  adverbial:
    'Subordinate clause introduced by a word like “because,” “when,” or “although”',
  relative:
    'Clause that modifies a noun, introduced by “who,” “which,” or “that”',
  complement: 'Clause that completes a verb, as in “said that…”',
  nonfinite:
    'Participial or infinitive clause, as in “Running late,” or “to finish it”',
};

export const POSITION_LABELS: Record<ClausePosition, string> = {
  fronted: 'Fronted',
  medial: 'Medial',
  trailing: 'Trailing',
};

export const SENTENCE_TYPE_LABELS: Record<SentenceType, string> = {
  simple: 'Simple',
  compound: 'Compound',
  complex: 'Complex',
  'compound-complex': 'Compound-complex',
  fragment: 'Fragment',
};

export const POS_LABELS: Record<PosClass, string> = {
  noun: 'Noun',
  verb: 'Verb',
  adj: 'Adjective',
  adv: 'Adverb',
  pron: 'Pronoun',
  det: 'Determiner',
  adp: 'Preposition',
  conj: 'Conjunction',
  num: 'Number',
  punct: 'Punctuation',
  other: 'Other',
};

export const ROLE_LABELS: Record<FunctionRole, string> = {
  punctuation: 'Punctuation',
  coordinator: 'Coordinating conjunctions',
  subordinator: 'Subordinating conjunctions',
  relativizer: 'Relative pronouns',
  preposition: 'Prepositions',
};

export const ROLE_NAMES: Record<FunctionRole, string> = {
  punctuation: 'Punctuation',
  coordinator: 'Coordinating conjunction',
  subordinator: 'Subordinating conjunction',
  relativizer: 'Relative pronoun',
  preposition: 'Preposition',
};

export const VIEW_LABELS: Record<View, string> = {
  combined: 'Combined',
  clauses: 'Clauses',
  phrases: 'Phrases',
  pos: 'Parts of speech',
};

export const REDACTION_LABELS: Record<Redaction, string> = {
  words: 'Word bars',
  phrases: 'Phrase bars',
};

export const FONT_LABELS: Record<FontChoice, string> = {
  serif: 'Serif',
  sans: 'Sans',
  mono: 'Mono',
};

export function fontSizeLabel(size: FontSize): string {
  return `${size} pt`;
}

export function measureLabel(measure: Measure): string {
  return measure === 'fill' ? 'Full width' : `${measure} characters`;
}

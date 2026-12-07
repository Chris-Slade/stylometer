import { sentenceKey, tokenKey, type DocParagraph } from '#/document/model';
import type { Pos, Sentence, Token } from '#/parser/types';

export type PosClass =
  | 'noun'
  | 'verb'
  | 'adj'
  | 'adv'
  | 'pron'
  | 'det'
  | 'adp'
  | 'conj'
  | 'num'
  | 'punct'
  | 'other';

export const POS_CLASSES: readonly PosClass[] = [
  'noun',
  'verb',
  'adj',
  'adv',
  'pron',
  'det',
  'adp',
  'conj',
  'num',
  'punct',
  'other',
];

const POS_CLASS: Partial<Record<Pos, PosClass>> = {
  NOUN: 'noun',
  PROPN: 'noun',
  VERB: 'verb',
  AUX: 'verb',
  ADJ: 'adj',
  ADV: 'adv',
  PRON: 'pron',
  DET: 'det',
  ADP: 'adp',
  CCONJ: 'conj',
  SCONJ: 'conj',
  NUM: 'num',
  PUNCT: 'punct',
  SYM: 'punct',
};

export function posClassOf(pos: Pos): PosClass {
  return POS_CLASS[pos] ?? 'other';
}

export type Attributes = Record<`data-${string}`, string>;

export interface ElementNode {
  attrs: Attributes;
  children: RenderNode[];
}

/** A plain description of the rendered markup; every source character appears exactly once, in order. */
export type RenderNode = string | ElementNode;

function tokenNode(
  paragraph: number,
  sentenceIndex: number,
  sentence: Sentence,
  k: number,
): ElementNode {
  const token = sentence.tokens[k];
  const attrs: Attributes = {
    'data-t': tokenKey(paragraph, sentenceIndex, k),
    'data-pos': posClassOf(token.pos),
  };
  if (token.role) attrs['data-role'] = token.role;
  if (token.phrase !== undefined) {
    attrs['data-ph'] = sentence.phrases[token.phrase].type;
    attrs['data-phid'] = `${paragraph}.${sentenceIndex}.${token.phrase}`;
  }
  if (token.clause !== undefined) {
    attrs['data-cl'] = sentence.clauses[token.clause].type;
    attrs['data-clid'] = `${paragraph}.${sentenceIndex}.${token.clause}`;
  }
  return { attrs, children: [token.text] };
}

function gapNode(
  paragraph: number,
  sentenceIndex: number,
  sentence: Sentence,
  before: Token,
  after: Token,
  text: string,
): ElementNode {
  const attrs: Attributes = { 'data-g': '' };
  if (before.phrase !== undefined && before.phrase === after.phrase) {
    attrs['data-ph'] = sentence.phrases[before.phrase].type;
    attrs['data-phid'] = `${paragraph}.${sentenceIndex}.${before.phrase}`;
  }
  if (before.clause !== undefined && before.clause === after.clause) {
    attrs['data-cl'] = sentence.clauses[before.clause].type;
    attrs['data-clid'] = `${paragraph}.${sentenceIndex}.${before.clause}`;
  }
  return { attrs, children: [text] };
}

function genericNodes(text: string): RenderNode[] {
  return text
    .split(/(\s+)/)
    .filter((part) => part !== '')
    .map((part) =>
      /^\s+$/.test(part) ? part : { attrs: { 'data-w': '' }, children: [part] },
    );
}

export function paragraphNodes(paragraph: DocParagraph): RenderNode[] {
  const { text, parse, index } = paragraph;
  if (!parse) return genericNodes(text);

  const nodes: RenderNode[] = [];
  let cursor = 0;
  parse.sentences.forEach((sentence, s) => {
    if (sentence.start > cursor) nodes.push(text.slice(cursor, sentence.start));
    const children: RenderNode[] = [];
    sentence.tokens.forEach((token, k) => {
      const previous = sentence.tokens[k - 1];
      if (previous && token.start > previous.end) {
        const gap = gapNode(
          index,
          s,
          sentence,
          previous,
          token,
          text.slice(previous.end, token.start),
        );
        gap.attrs['data-gt'] = tokenKey(index, s, k);
        children.push(gap);
      }
      children.push(tokenNode(index, s, sentence, k));
    });
    nodes.push({ attrs: { 'data-s': sentenceKey(index, s) }, children });
    cursor = sentence.end;
  });
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

export function textOf(nodes: RenderNode[]): string {
  return nodes
    .map((node) => (typeof node === 'string' ? node : textOf(node.children)))
    .join('');
}

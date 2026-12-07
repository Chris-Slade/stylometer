import { describe, expect, it } from 'vite-plus/test';

import { assembleDocument } from '#/document/model';
import { ruleParser } from '#/parser/ruleParser';

import { paragraphNodes, textOf, type ElementNode } from './nodes';

const SAMPLES = [
  'Because of this, that other thing happened.',
  `  "Go!" he shouted — and left.   She didn't stop; it's fine…  `,
  'Tabs\tand  doubled  spaces, (parentheses), and 3.5% numbers — all here.',
  '',
];

function docFor(line: string, parsed: boolean) {
  return assembleDocument(
    line,
    parsed ? new Map([[line, ruleParser.parseParagraph(line)]]) : new Map(),
  );
}

describe('paragraphNodes', () => {
  it.each(SAMPLES)('reproduces the source text exactly: %j', (line) => {
    for (const parsed of [true, false]) {
      const [paragraph] = docFor(line, parsed).paragraphs;
      expect(textOf(paragraphNodes(paragraph))).toBe(line);
    }
  });

  it('marks gaps inside a phrase with the phrase type', () => {
    const [paragraph] = docFor('The old man slept.', true).paragraphs;
    const sentence = paragraphNodes(paragraph)[0] as ElementNode;
    const gaps = sentence.children.filter(
      (node): node is ElementNode =>
        typeof node !== 'string' && 'data-g' in node.attrs,
    );
    expect(gaps[0].attrs['data-ph']).toBe('NP');
    expect(gaps.at(-1)?.attrs['data-ph']).toBeUndefined();
  });
});

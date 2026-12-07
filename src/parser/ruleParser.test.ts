import { describe, expect, it } from 'vite-plus/test';

import { SAMPLE_TEXT } from '#/content/sample';

import { ruleParser } from './ruleParser';
import type { Sentence } from './types';

function parseOne(text: string): Sentence {
  const { sentences } = ruleParser.parseParagraph(text);
  expect(sentences).toHaveLength(1);
  return sentences[0];
}

function clausesOf(text: string) {
  const sentence = parseOne(text);
  return sentence.clauses.map((clause) => ({
    type: clause.type,
    position: clause.position,
    text: text.slice(clause.start, clause.end),
  }));
}

function phrasesOf(text: string) {
  const sentence = parseOne(text);
  return sentence.phrases.map(
    (phrase) => `${phrase.type}:${text.slice(phrase.start, phrase.end)}`,
  );
}

function roleOf(text: string, word: string) {
  return parseOne(text).tokens.find((token) => token.text === word)?.role;
}

describe('tokenization', () => {
  it('keeps offsets aligned with the source text', () => {
    const text = `Because of this, that other thing happened.  "Go!" he shouted — and left. She didn't stop; it's fine.`;
    const { sentences } = ruleParser.parseParagraph(text);
    for (const sentence of sentences) {
      for (const token of sentence.tokens)
        expect(text.slice(token.start, token.end)).toBe(token.text);
    }
  });

  it('keeps a dialogue tag in the same sentence as the quote', () => {
    const { sentences } = ruleParser.parseParagraph(
      `"Go!" he shouted — and left.`,
    );
    expect(sentences).toHaveLength(1);
  });
});

describe('phrases', () => {
  it('chunks noun, verb, and prepositional phrases', () => {
    expect(phrasesOf('The old man walked slowly to the store.')).toEqual([
      'NP:The old man',
      'VP:walked',
      'AdvP:slowly',
      'PP:to the store',
    ]);
  });

  it('reads a sentence-initial demonstrative as a determiner', () => {
    expect(phrasesOf('Because of this, that other thing happened.')).toContain(
      'NP:that other thing',
    );
  });

  it('marks passive verb phrases', () => {
    const sentence = parseOne('The man was seen by me.');
    expect(
      sentence.phrases.find((phrase) => phrase.type === 'VP')?.passive,
    ).toBe(true);
  });
});

describe('clauses', () => {
  it('treats a fronted prepositional phrase as part of the main clause', () => {
    expect(clausesOf('Because of this, that other thing happened.')).toEqual([
      {
        type: 'independent',
        position: undefined,
        text: 'Because of this, that other thing happened.',
      },
    ]);
    expect(
      roleOf('Because of this, that other thing happened.', 'Because'),
    ).toBe('preposition');
  });

  it('finds a fronted adverbial clause', () => {
    expect(clausesOf('Because he left, she cried.')).toEqual([
      { type: 'adverbial', position: 'fronted', text: 'Because he left,' },
      { type: 'independent', position: undefined, text: 'she cried.' },
    ]);
  });

  it('finds a trailing adverbial clause', () => {
    expect(clausesOf('She cried because he left.')).toContainEqual({
      type: 'adverbial',
      position: 'trailing',
      text: 'because he left',
    });
  });

  it('finds a medial adverbial clause', () => {
    expect(clausesOf('She, because he left, cried.')).toContainEqual({
      type: 'adverbial',
      position: 'medial',
      text: 'because he left',
    });
  });

  it('closes a fronted clause without a comma at the next subject', () => {
    expect(clausesOf('When he came home he ate.')).toEqual([
      { type: 'adverbial', position: 'fronted', text: 'When he came home' },
      { type: 'independent', position: undefined, text: 'he ate.' },
    ]);
  });

  it('finds restrictive relative clauses', () => {
    expect(clausesOf('The man who lived here was seen by me.')).toContainEqual({
      type: 'relative',
      position: 'medial',
      text: 'who lived here',
    });
  });

  it('closes clauses nested inside a fronted clause before the main clause', () => {
    expect(
      clausesOf('Because the man who lived here left, she cried.'),
    ).toEqual([
      {
        type: 'adverbial',
        position: 'fronted',
        text: 'Because the man who lived here left,',
      },
      { type: 'relative', position: 'medial', text: 'who lived here' },
      { type: 'independent', position: undefined, text: 'she cried.' },
    ]);
  });

  it('closes a clause still open inside a fronted clause at the comma', () => {
    expect(clausesOf('Because he said that she left, I cried.')).toEqual([
      {
        type: 'adverbial',
        position: 'fronted',
        text: 'Because he said that she left,',
      },
      { type: 'complement', position: 'trailing', text: 'that she left' },
      { type: 'independent', position: undefined, text: 'I cried.' },
    ]);
    expect(clausesOf('When she wanted to leave, he cried.')).toEqual([
      {
        type: 'adverbial',
        position: 'fronted',
        text: 'When she wanted to leave,',
      },
      { type: 'nonfinite', position: 'trailing', text: 'to leave' },
      { type: 'independent', position: undefined, text: 'he cried.' },
    ]);
  });

  it('finds relative clauses introduced by a preposition', () => {
    expect(clausesOf('The house in which she lived burned.')).toContainEqual({
      type: 'relative',
      position: 'medial',
      text: 'in which she lived',
    });
  });

  it('finds that-complements', () => {
    expect(clausesOf("I said that he'd run.")).toContainEqual({
      type: 'complement',
      position: 'trailing',
      text: "that he'd run",
    });
  });

  it('finds fronted participial clauses', () => {
    expect(clausesOf("Running late, she didn't stop.")).toEqual([
      { type: 'nonfinite', position: 'fronted', text: 'Running late,' },
      { type: 'independent', position: undefined, text: "she didn't stop." },
    ]);
  });

  it('finds infinitival clauses', () => {
    expect(clausesOf('She wanted to finish it before noon.')).toContainEqual({
      type: 'nonfinite',
      position: 'trailing',
      text: 'to finish it before noon',
    });
  });

  it('splits coordinated independent clauses', () => {
    expect(
      clausesOf('He ran and she walked.').map((clause) => clause.type),
    ).toEqual(['independent', 'independent']);
  });

  it('keeps coordinated verbs in one clause', () => {
    expect(
      clausesOf('He ran and jumped.').map((clause) => clause.type),
    ).toEqual(['independent']);
  });

  it('splits comma-spliced clauses', () => {
    expect(
      clausesOf('I came, I saw, I conquered.').map((clause) => clause.type),
    ).toEqual(['independent', 'independent', 'independent']);
  });
});

describe('invariants', () => {
  const passage = [
    'It was late in the afternoon when the letter finally arrived, and nobody in the house wanted to open it.',
    'Margaret, who had waited for weeks, turned it over twice before she set it down on the table.',
    '"Read it," her brother said, although he didn\'t move from the window.',
    'Outside, the rain kept falling; the street had emptied hours ago.',
    'To be fair, none of them knew what it said or why it had taken so long to come.',
    'Exhausted by the waiting, she laughed — a short, dry sound that surprised everyone.',
  ].join(' ');
  const sentences = [passage, ...SAMPLE_TEXT.split('\n')].flatMap(
    (paragraph) => ruleParser.parseParagraph(paragraph).sentences,
  );

  it('assigns every token to exactly one clause', () => {
    for (const sentence of sentences) {
      for (const token of sentence.tokens)
        expect(token.clause).toBeTypeOf('number');
    }
  });

  it('produces ordered, non-overlapping phrases', () => {
    for (const sentence of sentences) {
      let previousEnd = 0;
      for (const phrase of sentence.phrases) {
        expect(phrase.tokenStart).toBeGreaterThanOrEqual(previousEnd);
        expect(phrase.tokenEnd).toBeGreaterThan(phrase.tokenStart);
        previousEnd = phrase.tokenEnd;
      }
    }
  });

  it('never makes a clause its own ancestor', () => {
    for (const sentence of sentences) {
      sentence.clauses.forEach((_, index) => {
        const seen = new Set<number>();
        for (
          let c: number | undefined = index;
          c !== undefined;
          c = sentence.clauses[c].parent
        ) {
          expect(seen.has(c)).toBe(false);
          seen.add(c);
        }
      });
    }
  });

  it('nests clauses inside their parents', () => {
    for (const sentence of sentences) {
      for (const clause of sentence.clauses) {
        if (clause.parent === undefined || clause.position === 'fronted')
          continue;
        const parent = sentence.clauses[clause.parent];
        expect(clause.tokenStart).toBeGreaterThanOrEqual(parent.tokenStart);
        expect(clause.tokenEnd).toBeLessThanOrEqual(parent.tokenEnd);
      }
    }
  });
});

describe('sentence types', () => {
  it.each([
    ['The dog barked.', 'simple'],
    ['The dog barked, and the cat ran.', 'compound'],
    ['The dog barked because the cat ran.', 'complex'],
    [
      'The dog barked because the cat ran, and the bird flew.',
      'compound-complex',
    ],
    ['Silence.', 'fragment'],
  ])('classifies %s as %s', (text, type) => {
    expect(parseOne(text).type).toBe(type);
  });
});

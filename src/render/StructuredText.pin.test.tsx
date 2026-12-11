// @vitest-environment happy-dom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import { assembleDocument, type DocModel } from '#/document/model';
import { CORPORA, digest, parsed, pin } from '#/test/corpus';

import { ALL_PARAGRAPHS, NO_PARAGRAPHS } from './paragraphRange';
import { StructuredText } from './StructuredText';

/** Markup is pinned on a leading excerpt; happy-dom cannot hold a novel's worth of spans. */
const EXCERPT_LINES = 1500;

/** Markup with attribute-less wrappers removed, since they carry no styling hooks. */
function significantMarkup(doc: DocModel): string {
  const { container, unmount } = render(
    <StructuredText doc={doc} rich={ALL_PARAGRAPHS} />,
  );
  const copy = container.cloneNode(true) as HTMLElement;
  unmount();
  for (const element of [...copy.querySelectorAll('div, span')].reverse())
    if (element.attributes.length === 0)
      element.replaceWith(...element.childNodes);
  copy.normalize();
  return copy.innerHTML;
}

describe.each(CORPORA)('StructuredText on $name', (corpus) => {
  const excerpt = corpus.text.split('\n').slice(0, EXCERPT_LINES).join('\n');
  const docs = () => ({
    parsed: assembleDocument(excerpt, parsed(corpus).parses),
    unparsed: assembleDocument(excerpt, new Map()),
  });
  const paragraphCount = excerpt.split('\n').length;
  const middleThird = {
    start: Math.floor(paragraphCount / 3),
    end: Math.floor((2 * paragraphCount) / 3),
  };

  it.each([
    ['parsed', ALL_PARAGRAPHS],
    ['unparsed', ALL_PARAGRAPHS],
    ['parsed', NO_PARAGRAPHS],
    ['parsed', middleThird],
  ] as const)(
    'reproduces the %s text exactly with spans in %o',
    (kind, rich) => {
      const { container, unmount } = render(
        <StructuredText doc={docs()[kind]} rich={rich} />,
      );
      expect(container.textContent).toBe(
        `${excerpt}${excerpt.endsWith('\n') ? ' ' : ''}`,
      );
      unmount();
    },
  );

  it('splits only the paragraphs in range into spans', () => {
    const { container, unmount } = render(
      <StructuredText doc={docs().parsed} rich={middleThird} />,
    );
    const split = [...container.querySelectorAll('[data-p]')]
      .filter((paragraph) => paragraph.querySelector('span'))
      .map((paragraph) => Number(paragraph.getAttribute('data-p')));
    expect(split.length).toBeGreaterThan(0);
    expect(
      split.every(
        (index) => index >= middleThird.start && index < middleThird.end,
      ),
    ).toBe(true);
    unmount();
  });

  it.each(['parsed', 'unparsed'] as const)(
    'renders the pinned %s markup',
    async (kind) => {
      await pin(
        corpus,
        `structured-text-${kind}`,
        digest(significantMarkup(docs()[kind])),
      );
    },
  );

  it('renders a trailing space for an empty or newline-terminated text', () => {
    for (const text of ['', 'One.\n']) {
      const { container, unmount } = render(
        <StructuredText doc={assembleDocument(text, new Map())} />,
      );
      expect(container.textContent).toBe(`${text} `);
      unmount();
    }
  });
});

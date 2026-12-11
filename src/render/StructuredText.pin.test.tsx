// @vitest-environment happy-dom
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import { assembleDocument, type DocModel } from '#/document/model';
import { CORPORA, digest, parsed, pin } from '#/test/corpus';

import { StructuredText } from './StructuredText';

/** Markup is pinned on a leading excerpt; happy-dom cannot hold a novel's worth of spans. */
const EXCERPT_LINES = 1500;

/** Markup with attribute-less wrappers removed, since they carry no styling hooks. */
function significantMarkup(doc: DocModel): string {
  const { container, unmount } = render(<StructuredText doc={doc} />);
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

  it.each(['parsed', 'unparsed'] as const)(
    'reproduces the %s text exactly',
    (kind) => {
      const { container, unmount } = render(
        <StructuredText doc={docs()[kind]} />,
      );
      expect(container.textContent).toBe(
        `${excerpt}${excerpt.endsWith('\n') ? ' ' : ''}`,
      );
      unmount();
    },
  );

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

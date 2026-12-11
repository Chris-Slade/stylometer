import { createElement, Fragment, memo, useMemo, type ReactNode } from 'react';

import type { DocModel, DocParagraph } from '#/document/model';

import { paragraphNodes, type RenderNode } from './nodes';

/**
 * Paragraphs per wrapper span. Without wrappers React inserts every new paragraph as a sibling
 * of the others, and finding each insertion point scans the pending siblings, which is quadratic.
 */
const CHUNK_SIZE = 100;

function toElements(nodes: RenderNode[]): ReactNode[] {
  return nodes.map((node, i) =>
    typeof node === 'string'
      ? node
      : createElement(
          'span',
          { key: i, ...node.attrs },
          ...toElements(node.children),
        ),
  );
}

function sameParagraph(a: DocParagraph, b: DocParagraph): boolean {
  return a.index === b.index && a.text === b.text && a.parse === b.parse;
}

const Paragraph = memo(
  function Paragraph({ paragraph }: { paragraph: DocParagraph }) {
    const elements = useMemo(
      () => toElements(paragraphNodes(paragraph)),
      [paragraph],
    );
    return <span data-p={paragraph.index}>{elements}</span>;
  },
  (previous, next) => sameParagraph(previous.paragraph, next.paragraph),
);

const Chunk = memo(
  function Chunk({
    paragraphs,
    endsDocument,
  }: {
    paragraphs: DocParagraph[];
    endsDocument: boolean;
  }) {
    const last = paragraphs.length - 1;
    return (
      <span>
        {paragraphs.map((paragraph, i) => (
          // A paragraph whose parse arrives is replaced whole rather than diffed span by span.
          <Fragment key={`${paragraph.index}:${paragraph.parse ? 'p' : 'u'}`}>
            <Paragraph paragraph={paragraph} />
            {endsDocument && i === last ? null : '\n'}
          </Fragment>
        ))}
      </span>
    );
  },
  (previous, next) =>
    previous.endsDocument === next.endsDocument &&
    previous.paragraphs.length === next.paragraphs.length &&
    previous.paragraphs.every((paragraph, i) =>
      sameParagraph(paragraph, next.paragraphs[i]),
    ),
);

/**
 * Renders the document as inline spans that reproduce the source text exactly, so that any two
 * containers with identical typography and width wrap it identically. Styling is applied by the
 * container through the `data-*` attributes on each span.
 */
export const StructuredText = memo(function StructuredText({
  doc,
}: {
  doc: DocModel;
}) {
  const chunks: DocParagraph[][] = [];
  for (let start = 0; start < doc.paragraphs.length; start += CHUNK_SIZE)
    chunks.push(doc.paragraphs.slice(start, start + CHUNK_SIZE));
  return (
    <>
      {chunks.map((paragraphs, k) => (
        <Chunk
          key={k}
          paragraphs={paragraphs}
          endsDocument={k === chunks.length - 1}
        />
      ))}
      {doc.text === '' || doc.text.endsWith('\n') ? ' ' : null}
    </>
  );
});

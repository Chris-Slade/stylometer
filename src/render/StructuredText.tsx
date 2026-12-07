import { createElement, Fragment, memo, useMemo, type ReactNode } from 'react';

import type { DocModel, DocParagraph } from '#/document/model';

import { paragraphNodes, type RenderNode } from './nodes';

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

const Paragraph = memo(
  function Paragraph({ paragraph }: { paragraph: DocParagraph }) {
    const elements = useMemo(
      () => toElements(paragraphNodes(paragraph)),
      [paragraph],
    );
    return <span data-p={paragraph.index}>{elements}</span>;
  },
  (previous, next) =>
    previous.paragraph.index === next.paragraph.index &&
    previous.paragraph.text === next.paragraph.text &&
    previous.paragraph.parse === next.paragraph.parse,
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
  const last = doc.paragraphs.length - 1;
  return (
    <>
      {doc.paragraphs.map((paragraph) => (
        <Fragment key={paragraph.index}>
          <Paragraph paragraph={paragraph} />
          {paragraph.index < last ? '\n' : null}
        </Fragment>
      ))}
      {doc.text === '' || doc.text.endsWith('\n') ? ' ' : null}
    </>
  );
});

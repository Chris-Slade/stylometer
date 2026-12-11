import {
  createElement,
  memo,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';

import type { DocModel, DocParagraph } from '#/document/model';

import { paragraphNodes, type RenderNode } from './nodes';
import {
  covers,
  NO_PARAGRAPHS,
  paragraphsWithin,
  sliceRange,
  type ParagraphRange,
} from './paragraphRange';

/**
 * Paragraphs per wrapper. Without wrappers React inserts every new paragraph as a sibling
 * of the others, and finding each insertion point scans the pending siblings, which is quadratic.
 */
const CHUNK_SIZE = 100;

/** Bands around the viewport, in viewport heights, that decide which paragraphs get spans. */
const REQUIRED_BAND = { top: -0.5, bottom: 1.5 };
const RENDERED_BAND = { top: -1, bottom: 2 };
const TOLERATED_BAND = { top: -3, bottom: 4 };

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

function sameRange(a: ParagraphRange, b: ParagraphRange): boolean {
  return a.start === b.start && a.end === b.end;
}

/**
 * Tracks the paragraphs near the viewport, measuring once per frame after scrolling, resizing
 * or a change in paragraph count. The range only moves once it stops covering the required
 * band, so scrolling re-renders spans about once per viewport height rather than every frame.
 */
function useNearbyParagraphs(
  root: RefObject<HTMLElement | null> | null,
  count: number,
): ParagraphRange {
  const [range, setRange] = useState(NO_PARAGRAPHS);
  const current = useRef(range);
  current.current = range;

  useEffect(() => {
    const element = root?.current;
    if (!element) return;
    const extentOf = (index: number) => {
      const rect =
        element.children[Math.floor(index / CHUNK_SIZE)].children[
          index % CHUNK_SIZE
        ].getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom };
    };
    const within = (band: { top: number; bottom: number }) =>
      paragraphsWithin(count, extentOf, {
        top: band.top * window.innerHeight,
        bottom: band.bottom * window.innerHeight,
      });

    let frame = 0;
    const update = () => {
      frame = 0;
      if (
        covers(current.current, within(REQUIRED_BAND)) &&
        covers(within(TOLERATED_BAND), current.current)
      )
        return;
      const next = within(RENDERED_BAND);
      if (!sameRange(next, current.current)) setRange(next);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    const resizes = new ResizeObserver(schedule);
    resizes.observe(element);
    document.addEventListener('scroll', schedule, {
      capture: true,
      passive: true,
    });
    window.addEventListener('resize', schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      resizes.disconnect();
      document.removeEventListener('scroll', schedule, { capture: true });
      window.removeEventListener('resize', schedule);
    };
  }, [root, count]);

  return range;
}

const Paragraph = memo(
  function Paragraph({
    paragraph,
    endsDocument,
    rich,
  }: {
    paragraph: DocParagraph;
    endsDocument: boolean;
    rich: boolean;
  }) {
    const content = useMemo(
      () => (rich ? toElements(paragraphNodes(paragraph)) : paragraph.text),
      [paragraph, rich],
    );
    return (
      <div data-p={paragraph.index}>
        {content}
        {endsDocument ? null : '\n'}
      </div>
    );
  },
  (previous, next) =>
    previous.endsDocument === next.endsDocument &&
    previous.rich === next.rich &&
    sameParagraph(previous.paragraph, next.paragraph),
);

const Chunk = memo(
  function Chunk({
    paragraphs,
    endsDocument,
    rich,
  }: {
    paragraphs: DocParagraph[];
    endsDocument: boolean;
    rich: ParagraphRange;
  }) {
    const last = paragraphs.length - 1;
    return (
      <div>
        {paragraphs.map((paragraph, i) => (
          // A paragraph whose parse arrives is replaced whole rather than diffed span by span.
          <Paragraph
            key={`${paragraph.index}:${paragraph.parse ? 'p' : 'u'}`}
            paragraph={paragraph}
            endsDocument={endsDocument && i === last}
            rich={rich.start <= i && i < rich.end}
          />
        ))}
      </div>
    );
  },
  (previous, next) =>
    previous.endsDocument === next.endsDocument &&
    sameRange(previous.rich, next.rich) &&
    previous.paragraphs.length === next.paragraphs.length &&
    previous.paragraphs.every((paragraph, i) =>
      sameParagraph(paragraph, next.paragraphs[i]),
    ),
);

/**
 * Renders the document so that it reproduces the source text exactly, so that any two
 * containers with identical typography and width wrap it identically. Styling is applied by the
 * container through the `data-*` attributes on each span.
 *
 * Each paragraph is its own block, ending in its newline, so that the browser lays out and
 * resolves text direction for an edited paragraph without revisiting the rest of the document.
 * Only paragraphs in `rich`, by default those near the viewport, are split into spans; the
 * rest are plain text, which wraps identically because the spans never change glyph metrics.
 */
export const StructuredText = memo(function StructuredText({
  doc,
  rich,
}: {
  doc: DocModel;
  rich?: ParagraphRange;
}) {
  const root = useRef<HTMLDivElement>(null);
  const nearby = useNearbyParagraphs(rich ? null : root, doc.paragraphs.length);
  const range = rich ?? nearby;

  const chunks: DocParagraph[][] = [];
  for (let start = 0; start < doc.paragraphs.length; start += CHUNK_SIZE)
    chunks.push(doc.paragraphs.slice(start, start + CHUNK_SIZE));
  return (
    <div ref={root}>
      {chunks.map((paragraphs, k) => (
        <Chunk
          key={k}
          paragraphs={paragraphs}
          endsDocument={k === chunks.length - 1}
          rich={sliceRange(range, k * CHUNK_SIZE, (k + 1) * CHUNK_SIZE)}
        />
      ))}
      {doc.text === '' || doc.text.endsWith('\n') ? ' ' : null}
    </div>
  );
});

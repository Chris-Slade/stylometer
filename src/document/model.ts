import type { ParagraphParse, Sentence, Token } from '#/parser/types';

/** One line of the source text. Blank lines are kept so that line indices match the textarea. */
export interface DocParagraph {
  index: number;
  start: number;
  end: number;
  text: string;
  parse: ParagraphParse | null;
}

export interface DocModel {
  text: string;
  paragraphs: DocParagraph[];
  complete: boolean;
}

export interface LocatedSentence {
  paragraph: DocParagraph;
  sentence: Sentence;
  index: number;
  key: string;
}

const EMPTY_PARSE: ParagraphParse = { sentences: [] };

export function isBlank(text: string): boolean {
  return text.trim() === '';
}

export function assembleDocument(
  text: string,
  parses: ReadonlyMap<string, ParagraphParse>,
): DocModel {
  const paragraphs: DocParagraph[] = [];
  let start = 0;
  let complete = true;
  text.split('\n').forEach((line, index) => {
    const parse = isBlank(line) ? EMPTY_PARSE : (parses.get(line) ?? null);
    if (!parse) complete = false;
    paragraphs.push({
      index,
      start,
      end: start + line.length,
      text: line,
      parse,
    });
    start += line.length + 1;
  });
  return { text, paragraphs, complete };
}

export function sentenceKey(paragraph: number, sentence: number): string {
  return `${paragraph}.${sentence}`;
}

export function tokenKey(
  paragraph: number,
  sentence: number,
  token: number,
): string {
  return `${paragraph}.${sentence}.${token}`;
}

export function* sentencesOf(doc: DocModel): Generator<LocatedSentence> {
  for (const paragraph of doc.paragraphs) {
    const sentences = paragraph.parse?.sentences ?? [];
    for (let index = 0; index < sentences.length; index++) {
      yield {
        paragraph,
        sentence: sentences[index],
        index,
        key: sentenceKey(paragraph.index, index),
      };
    }
  }
}

export function sentenceAt(
  doc: DocModel,
  offset: number,
): LocatedSentence | null {
  const paragraph = doc.paragraphs.find(
    (p) => offset >= p.start && offset <= p.end,
  );
  const sentences = paragraph?.parse?.sentences;
  if (!paragraph || !sentences?.length) return null;
  const relative = offset - paragraph.start;
  let index = sentences.findIndex((sentence) => relative <= sentence.end);
  if (index < 0) index = sentences.length - 1;
  return {
    paragraph,
    sentence: sentences[index],
    index,
    key: sentenceKey(paragraph.index, index),
  };
}

export function absoluteSpan(
  paragraph: DocParagraph,
  span: { start: number; end: number },
) {
  return {
    start: paragraph.start + span.start,
    end: paragraph.start + span.end,
  };
}

export function tokenAt(
  doc: DocModel,
  key: string,
): { paragraph: DocParagraph; sentence: Sentence; token: Token } | null {
  const [p, s, t] = key.split('.').map(Number);
  const paragraph = doc.paragraphs[p];
  const sentence = paragraph?.parse?.sentences[s];
  const token = sentence?.tokens[t];
  return paragraph && sentence && token ? { paragraph, sentence, token } : null;
}

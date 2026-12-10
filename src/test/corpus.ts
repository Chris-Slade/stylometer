import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { expect } from 'vite-plus/test';

import { SAMPLE_TEXT } from '#/content/sample';
import { assembleDocument, isBlank, type DocModel } from '#/document/model';
import { ruleParser } from '#/parser/ruleParser';
import type { ParagraphParse } from '#/parser/types';

const ROOT = process.cwd();
const CORPUS_PATH = resolve(
  ROOT,
  process.env.STYLOMETER_CORPUS ?? 'corpus/corpus.txt',
);

export interface Corpus {
  name: string;
  text: string;
  /** Where pinned outputs for this text are recorded. */
  pinDir: string;
  /** Where benchmark baselines for this text are recorded. */
  baselineDir: string;
}

function digestText(text: string): string {
  return createHash('sha256').update(text).digest('hex').slice(0, 12);
}

function loadCorpus(): Corpus | null {
  if (!existsSync(CORPUS_PATH)) return null;
  const text = readFileSync(CORPUS_PATH, 'utf8').replace(/\r\n?/g, '\n');
  const id = digestText(text);
  return {
    name: `corpus ${id}`,
    text,
    pinDir: resolve(ROOT, 'corpus/pins', id),
    baselineDir: resolve(ROOT, 'corpus/baselines', id),
  };
}

export const SAMPLE: Corpus = {
  name: 'sample text',
  text: SAMPLE_TEXT,
  pinDir: resolve(ROOT, 'src/test/pins/sample'),
  baselineDir: resolve(ROOT, 'corpus/baselines/sample'),
};

/**
 * Text read from `STYLOMETER_CORPUS` (default `corpus/corpus.txt`), or null when absent.
 * Any prose works; its pins and baselines are keyed by a digest of its content.
 */
export const CORPUS = loadCorpus();

export const CORPORA: Corpus[] = CORPUS ? [SAMPLE, CORPUS] : [SAMPLE];

export function uniqueLines(text: string): string[] {
  return [...new Set(text.split('\n').filter((line) => !isBlank(line)))];
}

export function parseAll(text: string): Map<string, ParagraphParse> {
  return new Map(
    uniqueLines(text).map((line) => [line, ruleParser.parseParagraph(line)]),
  );
}

const parsedCorpora = new Map<
  Corpus,
  { parses: Map<string, ParagraphParse>; doc: DocModel }
>();

export function parsed(corpus: Corpus) {
  let result = parsedCorpora.get(corpus);
  if (!result) {
    const parses = parseAll(corpus.text);
    result = { parses, doc: assembleDocument(corpus.text, parses) };
    parsedCorpora.set(corpus, result);
  }
  return result;
}

/** A span covering the middle tenth of the text. */
export function middleSelection(text: string) {
  return {
    start: Math.floor(text.length * 0.45),
    end: Math.floor(text.length * 0.55),
  };
}

export function digest(value: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify(value))
    .digest('hex')
    .slice(0, 16);
}

/** Digests of consecutive chunks, so a mismatch points at the region that changed. */
export function chunkedDigests<T>(
  items: readonly T[],
  size: number,
  project: (item: T) => unknown = (item) => item,
): Record<string, string> {
  const digests: Record<string, string> = {};
  for (let start = 0; start < items.length; start += size) {
    const end = Math.min(start + size, items.length);
    digests[`${start}-${end - 1}`] = digest(
      items.slice(start, end).map(project),
    );
  }
  return digests;
}

/** Compares `value` with the output recorded for this corpus, recording it on first run. */
export async function pin(corpus: Corpus, name: string, value: unknown) {
  await expect(`${JSON.stringify(value, null, 2)}\n`).toMatchFileSnapshot(
    resolve(corpus.pinDir, `${name}.json`),
  );
}

import type { ParseRequest, ParseResponse } from '#/parser/protocol';
import type { ParagraphParse } from '#/parser/types';

import { assembleDocument, isBlank, type DocModel } from './model';

const CACHE_SLACK = 64;

export interface DocumentParser {
  /** Assembles `text` from cached parses; paragraphs awaiting a parse have `parse: null`. */
  assemble: (text: string) => DocModel;
  /** Queues background parses for the paragraphs of `text` not yet cached or in flight. */
  request: (text: string) => void;
}

/** Parses paragraphs on a worker, calling `onParsed` whenever new parses arrive. */
export function createDocumentParser(onParsed: () => void): DocumentParser {
  const cache = new Map<string, ParagraphParse>();
  const pending = new Set<string>();
  let worker: Worker | null = null;

  const ensureWorker = () => {
    if (worker) return worker;
    worker = new Worker(
      new URL('../parser/parser.worker.ts', import.meta.url),
      { type: 'module' },
    );
    worker.addEventListener('message', (event: MessageEvent<ParseResponse>) => {
      for (const { text, parse } of event.data.results) {
        cache.set(text, parse);
        pending.delete(text);
      }
      onParsed();
    });
    return worker;
  };

  return {
    assemble: (text) => assembleDocument(text, cache),
    request: (text) => {
      const lines = new Set(text.split('\n').filter((line) => !isBlank(line)));
      const missing = [...lines].filter(
        (line) => !cache.has(line) && !pending.has(line),
      );
      if (missing.length > 0) {
        for (const line of missing) pending.add(line);
        const request: ParseRequest = { paragraphs: missing };
        ensureWorker().postMessage(request);
      }
      if (cache.size > lines.size + CACHE_SLACK) {
        for (const key of cache.keys()) if (!lines.has(key)) cache.delete(key);
      }
    },
  };
}

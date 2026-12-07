import { useEffect, useMemo, useRef, useState } from 'react';

import type { ParseRequest, ParseResponse } from '#/parser/protocol';
import type { ParagraphParse } from '#/parser/types';

import { assembleDocument, isBlank, type DocModel } from './model';

const CACHE_SLACK = 64;

export interface ParsedDocuments {
  /** Reflects the current text immediately; paragraphs awaiting a parse have `parse: null`. */
  live: DocModel;
  /** The most recent document whose paragraphs are all parsed. */
  settled: DocModel;
}

export function useParsedDocument(text: string): ParsedDocuments {
  const cache = useRef(new Map<string, ParagraphParse>());
  const pending = useRef(new Set<string>());
  const worker = useRef<Worker | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const instance = new Worker(
      new URL('../parser/parser.worker.ts', import.meta.url),
      {
        type: 'module',
      },
    );
    instance.addEventListener(
      'message',
      (event: MessageEvent<ParseResponse>) => {
        for (const { text: paragraph, parse } of event.data.results) {
          cache.current.set(paragraph, parse);
          pending.current.delete(paragraph);
        }
        setVersion((v) => v + 1);
      },
    );
    worker.current = instance;
    setVersion((v) => v + 1);
    return () => {
      instance.terminate();
      worker.current = null;
      pending.current.clear();
    };
  }, []);

  useEffect(() => {
    if (!worker.current) return;
    const lines = new Set(text.split('\n').filter((line) => !isBlank(line)));
    const missing = [...lines].filter(
      (line) => !cache.current.has(line) && !pending.current.has(line),
    );
    if (missing.length > 0) {
      for (const line of missing) pending.current.add(line);
      const request: ParseRequest = { paragraphs: missing };
      worker.current.postMessage(request);
    }
    if (cache.current.size > lines.size + CACHE_SLACK) {
      for (const key of cache.current.keys())
        if (!lines.has(key)) cache.current.delete(key);
    }
  }, [text, version]);

  const live = useMemo(
    () => assembleDocument(text, cache.current),
    [text, version],
  );
  const [settled, setSettled] = useState(live);
  useEffect(() => {
    if (live.complete) setSettled(live);
  }, [live]);

  return { live, settled: live.complete ? live : settled };
}

import { vi } from 'vite-plus/test';

import type { ParseRequest, ParseResponse } from '#/parser/protocol';
import { ruleParser } from '#/parser/ruleParser';
import type { ParagraphParse } from '#/parser/types';

/** Stands in for the parser worker: records requests and answers them on demand. */
export class FakeWorker {
  static instances: FakeWorker[] = [];
  requests: ParseRequest[] = [];
  private listeners: ((event: MessageEvent<ParseResponse>) => void)[] = [];

  constructor() {
    FakeWorker.instances.push(this);
  }

  addEventListener(
    _type: 'message',
    listener: (event: MessageEvent<ParseResponse>) => void,
  ) {
    this.listeners.push(listener);
  }

  postMessage(request: ParseRequest) {
    this.requests.push(request);
  }

  /** Answers every request received so far, taking parses from `cache` when present. */
  respond(cache?: ReadonlyMap<string, ParagraphParse>) {
    const requests = this.requests.splice(0);
    for (const request of requests) {
      const data: ParseResponse = {
        results: request.paragraphs.map((text) => ({
          text,
          parse: cache?.get(text) ?? ruleParser.parseParagraph(text),
        })),
      };
      for (const listener of this.listeners)
        listener({ data } as MessageEvent<ParseResponse>);
    }
  }
}

export function installFakeWorker() {
  FakeWorker.instances = [];
  vi.stubGlobal('Worker', FakeWorker);
}

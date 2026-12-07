import type { ParseRequest, ParseResponse } from './protocol';
import { ruleParser } from './ruleParser';

const scope = globalThis as unknown as Worker;

scope.addEventListener('message', (event: MessageEvent<ParseRequest>) => {
  const response: ParseResponse = {
    results: event.data.paragraphs.map((text) => ({
      text,
      parse: ruleParser.parseParagraph(text),
    })),
  };
  scope.postMessage(response);
});

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vite-plus/test';

import { FakeWorker, installFakeWorker } from '#/test/fakeWorker';

import { createDocumentParser } from './documentParser';

beforeEach(installFakeWorker);
afterEach(() => vi.unstubAllGlobals());

function setup() {
  const onParsed = vi.fn();
  const parser = createDocumentParser(onParsed);
  const worker = () => FakeWorker.instances[0];
  return { parser, onParsed, worker };
}

describe('createDocumentParser', () => {
  it('does not start a worker until something needs parsing', () => {
    const { parser } = setup();
    parser.request('\n   \n');
    expect(FakeWorker.instances).toHaveLength(0);
  });

  it('requests each distinct non-blank line once', () => {
    const { parser, worker } = setup();
    parser.request('One.\n\nTwo.\nOne.\n  ');
    expect(worker().requests).toEqual([{ paragraphs: ['One.', 'Two.'] }]);
  });

  it('does not re-request lines that are pending or cached', () => {
    const { parser, worker, onParsed } = setup();
    parser.request('One.\nTwo.');
    parser.request('One.\nTwo.\nThree.');
    expect(worker().requests).toEqual([
      { paragraphs: ['One.', 'Two.'] },
      { paragraphs: ['Three.'] },
    ]);
    worker().respond();
    expect(onParsed).toHaveBeenCalledTimes(2);
    parser.request('Three.\nTwo.\nOne.');
    expect(worker().requests).toEqual([]);
  });

  it('assembles parsed lines from the cache and leaves the rest unparsed', () => {
    const { parser, worker } = setup();
    parser.request('One.');
    worker().respond();
    const doc = parser.assemble('One.\n\nTwo.');
    expect(doc.paragraphs.map((p) => p.parse !== null)).toEqual([
      true,
      true,
      false,
    ]);
    expect(doc.complete).toBe(false);
    expect(parser.assemble('One.').complete).toBe(true);
  });

  it('evicts lines absent from the text once the cache outgrows it', () => {
    const { parser, worker } = setup();
    const old = Array.from({ length: 70 }, (_, i) => `Old ${i}.`).join('\n');
    parser.request(old);
    worker().respond();
    parser.request('New.');
    worker().respond();
    expect(parser.assemble('Old 0.').complete).toBe(false);
    expect(parser.assemble('New.').complete).toBe(true);
  });

  it('keeps lines absent from the text while the cache is within slack', () => {
    const { parser, worker } = setup();
    parser.request('Old.');
    worker().respond();
    parser.request('New.');
    worker().respond();
    expect(parser.assemble('Old.').complete).toBe(true);
  });
});

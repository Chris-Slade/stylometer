import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vite-plus/test';

import { FakeWorker, installFakeWorker } from '#/test/fakeWorker';

async function freshStore() {
  vi.resetModules();
  const { useAppStore } = await import('./appStore');
  return useAppStore;
}

const worker = () => FakeWorker.instances[0];

beforeEach(() => {
  installFakeWorker();
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('appStore', () => {
  it('reflects typed text immediately and keeps the last settled document', async () => {
    const store = await freshStore();
    const settled = store.getState().settled;
    store.getState().setText('One. Two.\nThree.');
    const state = store.getState();
    expect(state.text).toBe('One. Two.\nThree.');
    expect(state.live.text).toBe('One. Two.\nThree.');
    expect(state.live.paragraphs.map((p) => p.parse)).toEqual([null, null]);
    expect(state.live.complete).toBe(false);
    expect(state.settled).toBe(settled);
  });

  it('requests a parse once typing pauses', async () => {
    const store = await freshStore();
    store.getState().setText('One.');
    store.getState().setText('One. Two.');
    vi.advanceTimersByTime(299);
    expect(FakeWorker.instances).toHaveLength(0);
    vi.advanceTimersByTime(1);
    expect(worker().requests).toEqual([{ paragraphs: ['One. Two.'] }]);
  });

  it('settles the document when parses arrive', async () => {
    const store = await freshStore();
    store.getState().setText('One.\n\nTwo.');
    vi.advanceTimersByTime(300);
    worker().respond();
    const { live, settled } = store.getState();
    expect(live.complete).toBe(true);
    expect(settled).toBe(live);
    expect(settled.paragraphs.map((p) => p.parse?.sentences.length)).toEqual([
      1, 0, 1,
    ]);
  });

  it('keeps the settled document while an edit awaits its parse', async () => {
    const store = await freshStore();
    store.getState().setText('One.');
    vi.advanceTimersByTime(300);
    worker().respond();
    const settled = store.getState().settled;
    store.getState().setText('One. Two.');
    expect(store.getState().settled).toBe(settled);
    expect(store.getState().live.complete).toBe(false);
  });

  it('clears the active highlight when the text changes', async () => {
    const store = await freshStore();
    store.getState().toggleHighlight({ id: 'a', spans: [] });
    expect(store.getState().highlight?.id).toBe('a');
    store.getState().setText('Changed.');
    expect(store.getState().highlight).toBeNull();
  });

  it('toggles a highlight off when it is selected again', async () => {
    const store = await freshStore();
    store.getState().toggleHighlight({ id: 'a', spans: [] });
    store.getState().toggleHighlight({ id: 'b', spans: [] });
    expect(store.getState().highlight?.id).toBe('b');
    store.getState().toggleHighlight({ id: 'b', spans: [] });
    expect(store.getState().highlight).toBeNull();
  });

  it('stores the selection', async () => {
    const store = await freshStore();
    store.getState().setSelection({ start: 2, end: 5 });
    expect(store.getState().selection).toEqual({ start: 2, end: 5 });
  });

  it('keeps the selection unchanged when the range is the same', async () => {
    const store = await freshStore();
    store.getState().setSelection({ start: 2, end: 5 });
    const selection = store.getState().selection;
    const listener = vi.fn();
    const unsubscribe = store.subscribe(listener);
    store.getState().setSelection({ start: 2, end: 5 });
    unsubscribe();
    expect(store.getState().selection).toBe(selection);
    expect(listener).not.toHaveBeenCalled();
  });
});

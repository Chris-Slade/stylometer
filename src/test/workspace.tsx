import { ThemeProvider } from '@mui/material/styles';
import { fireEvent, render } from '@testing-library/react';
import { act, Profiler, type ReactNode } from 'react';
import { vi } from 'vite-plus/test';

import type { ParagraphParse } from '#/parser/types';
import { theme } from '#/theme/theme';

import { FakeWorker, installFakeWorker } from './fakeWorker';

export type PaneName = 'toolbar' | 'editor' | 'structure' | 'metrics';

const PARSE_DELAY_MS = 300;
const OBSERVED_WIDTH = 480;

/** happy-dom does no layout, so every observed element reports the same width. */
class FixedWidthResizeObserver {
  constructor(private readonly callback: ResizeObserverCallback) {}
  observe(target: Element) {
    const entry = {
      target,
      contentRect: { width: OBSERVED_WIDTH, height: 0 },
    } as unknown as ResizeObserverEntry;
    this.callback([entry], this as unknown as ResizeObserver);
  }
  unobserve() {}
  disconnect() {}
}

/**
 * Mounts the workspace panes against a fresh store and a fake parser worker, each pane in its
 * own Profiler so interactions can be measured by which panes commit.
 * Call from a test running in the happy-dom environment.
 */
export async function mountWorkspace(
  cache?: ReadonlyMap<string, ParagraphParse>,
) {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  installFakeWorker();
  vi.stubGlobal('ResizeObserver', FixedWidthResizeObserver);
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  vi.resetModules();
  const [
    { useAppStore },
    { Toolbar },
    { Editor },
    { StructureView },
    { MetricsPanel },
  ] = await Promise.all([
    import('#/state/appStore'),
    import('#/components/Toolbar'),
    import('#/components/Editor'),
    import('#/components/StructureView'),
    import('#/components/MetricsPanel'),
  ]);

  const commits: Record<PaneName, number> = {
    toolbar: 0,
    editor: 0,
    structure: 0,
    metrics: 0,
  };
  const pane = (id: PaneName, children: ReactNode) => (
    <Profiler id={id} onRender={() => commits[id]++}>
      {children}
    </Profiler>
  );

  const view = render(
    <ThemeProvider theme={theme}>
      {pane('toolbar', <Toolbar />)}
      {pane('editor', <Editor />)}
      {pane('structure', <StructureView />)}
      {pane('metrics', <MetricsPanel />)}
    </ThemeProvider>,
  );
  const textarea = view.container.querySelector('textarea')!;
  textarea.focus();

  const setValue = (value: string, caret = value.length) => {
    fireEvent.change(textarea, { target: { value } });
    textarea.setSelectionRange(caret, caret);
  };

  return {
    store: useAppStore,
    container: view.container,
    unmount: () => {
      view.unmount();
      vi.useRealTimers();
      vi.unstubAllGlobals();
    },
    /** Counts commits per pane during `interaction`. */
    commitsDuring(interaction: () => void): Record<PaneName, number> {
      for (const key of Object.keys(commits) as PaneName[]) commits[key] = 0;
      interaction();
      return { ...commits };
    },
    /** Replaces the text the way a paste does. */
    paste(text: string) {
      act(() => {
        setValue(text);
        fireEvent.select(textarea);
      });
    },
    /** Types one character at the caret. */
    type(character: string) {
      act(() => {
        const { value, selectionStart } = textarea;
        fireEvent.keyDown(textarea, { key: character });
        setValue(
          value.slice(0, selectionStart) +
            character +
            value.slice(selectionStart),
          selectionStart + character.length,
        );
        fireEvent.keyUp(textarea, { key: character });
      });
    },
    /** Deletes the character before the caret. */
    backspace() {
      act(() => {
        const { value, selectionStart } = textarea;
        fireEvent.keyDown(textarea, { key: 'Backspace' });
        setValue(
          value.slice(0, selectionStart - 1) + value.slice(selectionStart),
          selectionStart - 1,
        );
        fireEvent.keyUp(textarea, { key: 'Backspace' });
      });
    },
    /** Moves the caret without editing, as a click or arrow key does. */
    moveCaret(offset: number) {
      act(() => {
        textarea.setSelectionRange(offset, offset);
        fireEvent.mouseUp(textarea);
      });
    },
    /** Selects a range of text, as dragging or shift-arrowing does. */
    select(start: number, end: number) {
      act(() => {
        textarea.setSelectionRange(start, end);
        fireEvent.mouseUp(textarea);
      });
    },
    /** Lets the parse delay elapse so the pending parse request is sent. */
    pause() {
      act(() => {
        vi.advanceTimersByTime(PARSE_DELAY_MS);
      });
    },
    /** Delivers the worker's answers to every pending parse request. */
    deliverParses() {
      act(() => FakeWorker.instances[0]?.respond(cache));
    },
    /** Pauses and delivers parses, leaving the document settled. */
    settle() {
      this.pause();
      this.deliverParses();
    },
  };
}

export type MountedWorkspace = Awaited<ReturnType<typeof mountWorkspace>>;

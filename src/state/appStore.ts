import { create } from 'zustand';

import { createDocumentParser } from '#/document/documentParser';
import type { DocModel } from '#/document/model';
import type { Highlight } from '#/metrics/metrics';

import { DEFAULT_SETTINGS, type ViewSettings } from './settings';

const PARSE_DELAY_MS = 300;

export interface TextRange {
  start: number;
  end: number;
}

/** The token under the pointer in the structure view, and the phrase containing it. */
export interface HoverTarget {
  tokenKey: string;
  phraseId?: string;
}

interface AppState {
  text: string;
  /** Reflects the current text immediately; paragraphs awaiting a parse have `parse: null`. */
  live: DocModel;
  /** The most recent document whose paragraphs are all parsed. */
  settled: DocModel;
  settings: ViewSettings;
  selection: TextRange;
  highlight: Highlight | null;
  hover: HoverTarget | null;
  metricsOpen: boolean;
  setText: (text: string) => void;
  updateSettings: (patch: Partial<ViewSettings>) => void;
  setSelection: (selection: TextRange) => void;
  toggleHighlight: (highlight: Highlight) => void;
  setHover: (hover: HoverTarget | null) => void;
  setMetricsOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>()((set, get) => {
  const documents = (live: DocModel) => ({
    live,
    settled: live.complete ? live : get().settled,
  });

  const parser = createDocumentParser(() =>
    set(documents(parser.assemble(get().text))),
  );

  let parseTimer: ReturnType<typeof setTimeout> | undefined;
  const scheduleParse = () => {
    clearTimeout(parseTimer);
    parseTimer = setTimeout(() => parser.request(get().text), PARSE_DELAY_MS);
  };

  const empty = parser.assemble('');

  return {
    text: '',
    live: empty,
    settled: empty,
    settings: DEFAULT_SETTINGS,
    selection: { start: 0, end: 0 },
    highlight: null,
    hover: null,
    metricsOpen: true,
    setText: (text) => {
      scheduleParse();
      set({ text, highlight: null, ...documents(parser.assemble(text)) });
    },
    updateSettings: (patch) =>
      set((state) => ({ settings: { ...state.settings, ...patch } })),
    setSelection: (selection) => {
      const current = get().selection;
      if (current.start !== selection.start || current.end !== selection.end)
        set({ selection });
    },
    toggleHighlight: (highlight) =>
      set((state) => ({
        highlight: state.highlight?.id === highlight.id ? null : highlight,
      })),
    setHover: (hover) => set({ hover }),
    setMetricsOpen: (metricsOpen) => set({ metricsOpen }),
  };
});

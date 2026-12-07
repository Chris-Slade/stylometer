import {
  createContext,
  use,
  useCallback,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { DocModel } from '#/document/model';
import { useParsedDocument } from '#/document/useParsedDocument';
import type { Highlight } from '#/metrics/metrics';

import { DEFAULT_SETTINGS, type ViewSettings } from './settings';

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
  setText: (text: string) => void;
  live: DocModel;
  settled: DocModel;
  settings: ViewSettings;
  updateSettings: (patch: Partial<ViewSettings>) => void;
  selection: TextRange;
  setSelection: (selection: TextRange) => void;
  highlight: Highlight | null;
  toggleHighlight: (highlight: Highlight) => void;
  hover: HoverTarget | null;
  setHover: (hover: HoverTarget | null) => void;
  metricsOpen: boolean;
  setMetricsOpen: (open: boolean) => void;
}

const AppStateContext = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [text, setTextState] = useState('');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [selection, setSelection] = useState<TextRange>({ start: 0, end: 0 });
  const [highlight, setHighlight] = useState<Highlight | null>(null);
  const [hover, setHover] = useState<HoverTarget | null>(null);
  const [metricsOpen, setMetricsOpen] = useState(true);
  const { live, settled } = useParsedDocument(text);

  const setText = useCallback((next: string) => {
    setTextState(next);
    setHighlight(null);
  }, []);

  const toggleHighlight = useCallback((next: Highlight) => {
    setHighlight((current) => (current?.id === next.id ? null : next));
  }, []);

  const value = useMemo<AppState>(
    () => ({
      text,
      setText,
      live,
      settled,
      settings,
      updateSettings: (patch) =>
        setSettings((current) => ({ ...current, ...patch })),
      selection,
      setSelection,
      highlight,
      toggleHighlight,
      hover,
      setHover,
      metricsOpen,
      setMetricsOpen,
    }),
    [
      text,
      setText,
      live,
      settled,
      settings,
      selection,
      highlight,
      toggleHighlight,
      hover,
      metricsOpen,
    ],
  );

  return <AppStateContext value={value}>{children}</AppStateContext>;
}

export function useAppState(): AppState {
  const state = use(AppStateContext);
  if (!state)
    throw new Error('useAppState must be used inside AppStateProvider');
  return state;
}

import { createContext, use, useMemo, useState, type ReactNode } from 'react';

import type { DocModel } from '#/document/model';
import { useParsedDocument } from '#/document/useParsedDocument';

import { DEFAULT_SETTINGS, type ViewSettings } from './settings';

export interface TextRange {
  start: number;
  end: number;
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
}

const AppStateContext = createContext<AppState | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [text, setText] = useState('');
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [selection, setSelection] = useState<TextRange>({ start: 0, end: 0 });
  const { live, settled } = useParsedDocument(text);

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
    }),
    [text, live, settled, settings, selection],
  );

  return <AppStateContext value={value}>{children}</AppStateContext>;
}

export function useAppState(): AppState {
  const state = use(AppStateContext);
  if (!state)
    throw new Error('useAppState must be used inside AppStateProvider');
  return state;
}

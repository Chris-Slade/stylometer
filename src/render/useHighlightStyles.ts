import type { CSSObject, Theme } from '@mui/material/styles';
import { useMemo } from 'react';

import type { DocModel } from '#/document/model';
import { useAppStore } from '#/state/appStore';

import { highlightedKeys, highlightStyles } from './highlight';

/** Styles that tint the active metric's instances within a rendering of `doc`. */
export function useHighlightStyles(doc: DocModel): (theme: Theme) => CSSObject {
  const highlight = useAppStore((state) => state.highlight);
  const keys = useMemo(
    () => highlightedKeys(doc, highlight?.spans ?? []),
    [doc, highlight],
  );
  return useMemo(
    () => (theme: Theme) =>
      highlightStyles(keys, theme.vars!.palette.structure.match),
    [keys],
  );
}

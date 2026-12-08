import type { CSSObject, Theme } from '@mui/material/styles';
import { useMemo } from 'react';

import { sentenceAt, type DocModel } from '#/document/model';
import { useAppStore } from '#/state/appStore';

/**
 * Styles that echo pointer and caret position across panes: the hovered phrase (or token) and,
 * when `showCursor` is set, the sentence containing the textarea caret.
 */
export function useLinkStyles(
  doc: DocModel,
  showCursor: boolean,
): (theme: Theme) => CSSObject {
  const hover = useAppStore((state) => state.hover);
  const selection = useAppStore((state) => state.selection);
  const cursorSentence = useMemo(
    () => (showCursor ? sentenceAt(doc, selection.start)?.key : undefined),
    [doc, selection.start, showCursor],
  );

  return useMemo(
    () => (theme: Theme) => {
      const colors = theme.vars!.palette.structure;
      const styles: CSSObject = {};
      if (cursorSentence)
        styles[`& [data-s="${cursorSentence}"]`] = {
          backgroundColor: colors.cursor,
        };
      if (hover) {
        const selector = hover.phraseId
          ? `& [data-phid="${hover.phraseId}"]`
          : `& [data-t="${hover.tokenKey}"]`;
        styles[selector] = { backgroundColor: colors.hover };
      }
      return styles;
    },
    [cursorSentence, hover],
  );
}

import type { CSSObject } from '@mui/material/styles';
import type { Theme } from '@mui/material/styles';

import { CLAUSE_TYPES, PHRASE_TYPES } from '#/parser/types';
import { FONT_STACKS, type ViewSettings } from '#/state/settings';

import { POS_CLASSES } from './nodes';

export const PROSE_PADDING_X = 32;
export const PROSE_PADDING_Y = 24;

/** Everything that affects line breaking. Both panes and the textarea must share it exactly. */
export function proseTypography(settings: ViewSettings): CSSObject {
  return {
    fontFamily: FONT_STACKS[settings.font],
    fontSize: `${settings.fontSize}pt`,
    fontWeight: 400,
    fontStyle: 'normal',
    lineHeight: 1.8,
    letterSpacing: 'normal',
    wordSpacing: 'normal',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'anywhere',
    wordBreak: 'normal',
    tabSize: 4,
    textAlign: 'left',
  };
}

export function proseColumn(settings: ViewSettings): CSSObject {
  return {
    position: 'relative',
    boxSizing: 'border-box',
    width: '100%',
    maxWidth:
      settings.measure === 'fill'
        ? 'none'
        : `calc(${settings.measure}ch + ${2 * PROSE_PADDING_X}px)`,
    minHeight: '100%',
    marginInline: 'auto',
    padding: `${PROSE_PADDING_Y}px ${PROSE_PADDING_X}px`,
  };
}

const SPANS = '& [data-t], & [data-g], & [data-w]';
const BAR_INSET = '0.15em';

/**
 * Paints redaction bars and clause bands with background images only, so the styling never
 * changes glyph metrics and the structure view wraps exactly like the source text.
 */
export function structureStyles(
  theme: Theme,
  settings: ViewSettings,
): CSSObject {
  const s = theme.vars!.palette.structure;
  const styles: CSSObject = {
    [SPANS]: {
      '--bar': 'transparent',
      '--band': 'transparent',
      '--inset-start': '0px',
      '--inset-end': '0px',
      backgroundImage:
        'linear-gradient(var(--bar), var(--bar)), linear-gradient(var(--band), var(--band))',
      backgroundRepeat: 'no-repeat',
      backgroundSize:
        'calc(100% - var(--inset-start) - var(--inset-end)) 0.74em, 100% 0.15em',
      backgroundPosition: 'var(--inset-start) 38%, 0 100%',
    },
    '& [data-t], & [data-w]': { color: 'transparent', '--bar': s.neutral },
  };

  const mergeGaps = settings.redaction === 'phrases';
  const fill = (selector: string, color: string) => {
    styles[`& [data-t]${selector}`] = { '--bar': color };
    if (mergeGaps) styles[`& [data-g]${selector}`] = { '--bar': color };
  };

  if (settings.view === 'combined' || settings.view === 'phrases') {
    for (const type of PHRASE_TYPES)
      fill(`[data-ph="${type}"]`, s.phrase[type]);
  }
  if (settings.view === 'clauses') {
    for (const type of CLAUSE_TYPES)
      fill(`[data-cl="${type}"]`, s.clauseFill[type]);
  }
  if (settings.view === 'pos') {
    for (const type of POS_CLASSES)
      styles[`& [data-t][data-pos="${type}"]`] = { '--bar': s.pos[type] };
  }
  if (settings.view === 'combined') {
    for (const type of CLAUSE_TYPES) {
      styles[`& [data-t][data-cl="${type}"], & [data-g][data-cl="${type}"]`] = {
        '--band': s.clauseBand[type],
      };
    }
  }

  for (const role of settings.visibleRoles) {
    const visible = `[data-t][data-role="${role}"]`;
    styles[`& ${visible}`] = { color: s.functionText, '--bar': 'transparent' };
    styles[`& ${visible} + *`] = { '--inset-start': BAR_INSET };
    styles[`& *:has(+ ${visible})`] = { '--inset-end': BAR_INSET };
  }
  return styles;
}

import { createTheme } from '@mui/material/styles';

import type { ClauseType, PhraseType } from '#/parser/types';
import type { PosClass } from '#/render/nodes';

export interface StructurePalette {
  phrase: Record<PhraseType, string>;
  clauseFill: Record<ClauseType, string>;
  clauseBand: Record<ClauseType, string>;
  pos: Record<PosClass, string>;
  neutral: string;
  functionText: string;
  hover: string;
  cursor: string;
  match: string;
}

declare module '@mui/material/styles' {
  interface Palette {
    structure: StructurePalette;
    logo: string;
  }
  interface PaletteOptions {
    structure?: StructurePalette;
    logo?: string;
  }
}

const light: StructurePalette = {
  phrase: {
    NP: '#9db8d6',
    VP: '#e2a68b',
    PP: '#a9c7a1',
    AdjP: '#c4b0d9',
    AdvP: '#e3cf8f',
  },
  clauseFill: {
    independent: '#c9c9c6',
    adverbial: '#f0b48f',
    relative: '#a9bff0',
    complement: '#a6d4b2',
    nonfinite: '#dfa9e3',
  },
  clauseBand: {
    independent: '#5c5c58',
    adverbial: '#c2410c',
    relative: '#1d4ed8',
    complement: '#15803d',
    nonfinite: '#a21caf',
  },
  pos: {
    noun: '#9db8d6',
    verb: '#e2a68b',
    adj: '#c4b0d9',
    adv: '#e3cf8f',
    pron: '#bfd3e6',
    det: '#d3d8dd',
    adp: '#a9c7a1',
    conj: '#bdbdb8',
    num: '#d9c3a5',
    punct: '#d4d4d0',
    other: '#d4d4d0',
  },
  neutral: '#d4d4d0',
  functionText: '#3d3d3a',
  hover: 'rgba(0, 0, 0, 0.09)',
  cursor: 'rgba(120, 110, 60, 0.12)',
  match: '#ffd966',
};

const dark: StructurePalette = {
  phrase: {
    NP: '#3e5f80',
    VP: '#8a5640',
    PP: '#4c6e48',
    AdjP: '#66547f',
    AdvP: '#7d6c3a',
  },
  clauseFill: {
    independent: '#4a4a48',
    adverbial: '#8a4a26',
    relative: '#34508c',
    complement: '#2f6b41',
    nonfinite: '#7a3780',
  },
  clauseBand: {
    independent: '#a3a3a0',
    adverbial: '#fb923c',
    relative: '#60a5fa',
    complement: '#4ade80',
    nonfinite: '#e879f9',
  },
  pos: {
    noun: '#3e5f80',
    verb: '#8a5640',
    adj: '#66547f',
    adv: '#7d6c3a',
    pron: '#4f6a80',
    det: '#4d545b',
    adp: '#4c6e48',
    conj: '#575755',
    num: '#6e5f48',
    punct: '#4a4a48',
    other: '#4a4a48',
  },
  neutral: '#4a4a48',
  functionText: '#d6d6d2',
  hover: 'rgba(255, 255, 255, 0.12)',
  cursor: 'rgba(255, 240, 180, 0.08)',
  match: '#7a6414',
};

export const SANS_STACK = '"Source Sans 3 Variable", system-ui, sans-serif';

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: {
      palette: {
        background: { default: '#fbfbfa', paper: '#fbfbfa' },
        text: { primary: '#1f1f1d', secondary: '#62625e' },
        divider: '#e3e3df',
        primary: { main: '#3a5f8a' },
        structure: light,
        logo: '#c9803a',
      },
    },
    dark: {
      palette: {
        background: { default: '#171716', paper: '#171716' },
        text: { primary: '#e8e8e4', secondary: '#a0a09b' },
        divider: '#2f2f2d',
        primary: { main: '#8fb2d9' },
        structure: dark,
        logo: '#c9803a',
      },
    },
  },
  typography: { fontFamily: SANS_STACK, button: { textTransform: 'none' } },
  shape: { borderRadius: 4 },
  components: {
    MuiButtonBase: {
      defaultProps: { disableRipple: true },
      styleOverrides: {
        root: ({ theme }) => ({
          '&.Mui-focusVisible': {
            outline: `2px solid ${theme.vars!.palette.primary.main}`,
            outlineOffset: -2,
          },
        }),
      },
    },
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiTooltip: { defaultProps: { disableInteractive: true } },
  },
});

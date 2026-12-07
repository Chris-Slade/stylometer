import { FUNCTION_ROLES, type FunctionRole } from '#/parser/types';

export type Lens = 'combined' | 'clauses' | 'phrases' | 'pos';
export type Redaction = 'words' | 'phrases';
export type FontChoice = 'serif' | 'sans' | 'mono';
export type Measure = 'fill' | 80 | 70 | 60;

export interface ViewSettings {
  lens: Lens;
  redaction: Redaction;
  visibleRoles: readonly FunctionRole[];
  font: FontChoice;
  measure: Measure;
}

export const DEFAULT_SETTINGS: ViewSettings = {
  lens: 'combined',
  redaction: 'words',
  visibleRoles: FUNCTION_ROLES,
  font: 'serif',
  measure: 'fill',
};

export const FONT_STACKS: Record<FontChoice, string> = {
  serif: '"Source Serif 4 Variable", Georgia, serif',
  sans: '"Source Sans 3 Variable", system-ui, sans-serif',
  mono: '"Source Code Pro Variable", ui-monospace, monospace',
};

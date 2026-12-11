import { FUNCTION_ROLES, type FunctionRole } from '#/parser/types';

export type View = 'combined' | 'clauses' | 'phrases' | 'pos';
export type Redaction = 'words' | 'phrases';
export type FontChoice = 'serif' | 'sans' | 'mono';
export const FONT_SIZES = [
  8, 9, 10, 11, 12, 14, 16, 18, 20, 22, 24, 26, 28,
] as const;
export type FontSize = (typeof FONT_SIZES)[number];
export type Measure = 'fill' | 80 | 70 | 60;
export type DistributionValue = 'count' | 'percentage';
export const MIN_MONOTONY_SPREAD = 1;
export const MAX_MONOTONY_SPREAD = 12;

export interface ViewSettings {
  view: View;
  redaction: Redaction;
  visibleRoles: readonly FunctionRole[];
  font: FontChoice;
  fontSize: FontSize;
  measure: Measure;
  /** Largest difference in words between sentences that still counts as a monotonous run. */
  monotonySpread: number;
  /** How each item of a distribution of mutually exclusive categories is quantified. */
  distributionValue: DistributionValue;
}

export const DEFAULT_SETTINGS: ViewSettings = {
  view: 'combined',
  redaction: 'words',
  visibleRoles: FUNCTION_ROLES,
  font: 'serif',
  fontSize: 12,
  measure: 'fill',
  monotonySpread: 3,
  distributionValue: 'count',
};

export const FONT_STACKS: Record<FontChoice, string> = {
  serif: '"Source Serif 4 Variable", Georgia, serif',
  sans: '"Source Sans 3 Variable", system-ui, sans-serif',
  mono: '"Source Code Pro Variable", ui-monospace, monospace',
};

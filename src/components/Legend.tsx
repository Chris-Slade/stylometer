import { Box, Tooltip, Typography } from '@mui/material';
import type { Theme } from '@mui/material/styles';

import {
  CLAUSE_DESCRIPTIONS,
  CLAUSE_LABELS,
  PHRASE_LABELS,
  POS_LABELS,
} from '#/content/labels';
import { CLAUSE_TYPES, PHRASE_TYPES } from '#/parser/types';
import { POS_CLASSES } from '#/render/nodes';
import { useAppStore } from '#/state/appStore';
import type { View } from '#/state/settings';

type Swatch = 'fill' | 'band';

interface Entry {
  key: string;
  label: string;
  description?: string;
  color: (theme: Theme) => string;
  swatch: Swatch;
}

function LegendItem({ entry }: { entry: Entry }) {
  const item = (
    <Box
      sx={{ display: 'flex', alignItems: 'center', gap: 0.75, flexShrink: 0 }}
    >
      <Box
        sx={(theme) => ({
          width: entry.swatch === 'fill' ? 12 : 14,
          height: entry.swatch === 'fill' ? 10 : 3,
          bgcolor: entry.color(theme),
        })}
      />
      <Typography
        variant="caption"
        sx={{ color: 'text.secondary', whiteSpace: 'nowrap' }}
      >
        {entry.label}
      </Typography>
    </Box>
  );
  return entry.description ? (
    <Tooltip title={entry.description}>{item}</Tooltip>
  ) : (
    item
  );
}

function entriesFor(view: View): Entry[] {
  const phrases: Entry[] = PHRASE_TYPES.map((type) => ({
    key: `ph-${type}`,
    label: type,
    description: PHRASE_LABELS[type],
    color: (theme) => theme.vars!.palette.structure.phrase[type],
    swatch: 'fill',
  }));
  const clauses = (swatch: Swatch): Entry[] =>
    CLAUSE_TYPES.map((type) => ({
      key: `cl-${type}`,
      label: CLAUSE_LABELS[type],
      description: CLAUSE_DESCRIPTIONS[type],
      color: (theme) =>
        swatch === 'band'
          ? theme.vars!.palette.structure.clauseBand[type]
          : theme.vars!.palette.structure.clauseFill[type],
      swatch,
    }));

  switch (view) {
    case 'phrases':
      return phrases;
    case 'clauses':
      return clauses('fill');
    case 'pos':
      return POS_CLASSES.filter((type) => type !== 'other').map((type) => ({
        key: `pos-${type}`,
        label: POS_LABELS[type],
        color: (theme) => theme.vars!.palette.structure.pos[type],
        swatch: 'fill',
      }));
    default:
      return [...phrases, ...clauses('band')];
  }
}

export function Legend() {
  const settings = useAppStore((state) => state.settings);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
      {entriesFor(settings.view).map((entry) => (
        <LegendItem key={entry.key} entry={entry} />
      ))}
    </Box>
  );
}

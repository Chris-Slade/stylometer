import { Box, Paper, Popper, Typography } from '@mui/material';

import {
  CLAUSE_LABELS,
  PHRASE_LABELS,
  POS_LABELS,
  POSITION_LABELS,
  ROLE_NAMES,
  SENTENCE_TYPE_LABELS,
} from '#/content/labels';
import { tokenAt } from '#/document/model';
import { posClassOf } from '#/render/nodes';
import { useAppStore } from '#/state/appStore';

function Line({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5, justifyContent: 'space-between' }}>
      <Typography variant="caption" sx={{ color: 'text.secondary' }}>
        {label}
      </Typography>
      <Typography variant="caption">{value}</Typography>
    </Box>
  );
}

export function HoverCard({ anchor }: { anchor: HTMLElement | null }) {
  const hover = useAppStore((state) => state.hover);
  const settled = useAppStore((state) => state.settled);
  const located = hover ? tokenAt(settled, hover.tokenKey) : null;
  if (!anchor || !located) return null;

  const { sentence, token } = located;
  const phrase =
    token.phrase === undefined ? undefined : sentence.phrases[token.phrase];
  const clause =
    token.clause === undefined ? undefined : sentence.clauses[token.clause];
  const word = token.role
    ? ROLE_NAMES[token.role]
    : POS_LABELS[posClassOf(token.pos)];
  const clauseLabel = clause
    ? [
        CLAUSE_LABELS[clause.type],
        clause.position && POSITION_LABELS[clause.position].toLowerCase(),
      ]
        .filter(Boolean)
        .join(', ')
    : undefined;

  return (
    <Popper
      open
      anchorEl={anchor}
      placement="top"
      sx={{ zIndex: 'tooltip', pointerEvents: 'none' }}
    >
      <Paper
        variant="outlined"
        sx={{
          mb: 0.75,
          px: 1.25,
          py: 0.75,
          minWidth: 220,
          display: 'flex',
          flexDirection: 'column',
          gap: 0.25,
        }}
      >
        {phrase && <Line label="Phrase" value={PHRASE_LABELS[phrase.type]} />}
        <Line label="Word" value={word} />
        {clauseLabel && <Line label="Clause" value={clauseLabel} />}
        {phrase?.passive && <Line label="Voice" value="Passive" />}
        <Line label="Sentence" value={SENTENCE_TYPE_LABELS[sentence.type]} />
      </Paper>
    </Popper>
  );
}

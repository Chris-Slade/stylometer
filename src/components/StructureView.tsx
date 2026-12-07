import { Box, Button, Typography } from '@mui/material';
import { useState, type MouseEvent } from 'react';

import { SAMPLE_TEXT } from '#/content/sample';
import { StructuredText } from '#/render/StructuredText';
import { proseColumn, proseTypography, structureStyles } from '#/render/styles';
import { useHighlightStyles } from '#/render/useHighlightStyles';
import { useLinkStyles } from '#/render/useLinkStyles';
import { useAppState, type HoverTarget } from '#/state/AppState';

import { HoverCard } from './HoverCard';

function hoverTargetOf(element: HTMLElement): HoverTarget | null {
  const tokenKey = element.dataset.t ?? element.dataset.gt;
  if (!tokenKey) return null;
  if (element.dataset.g !== undefined && !element.dataset.phid) return null;
  return { tokenKey, phraseId: element.dataset.phid };
}

export function StructureView() {
  const { text, setText, settled, settings, hover, setHover } = useAppState();
  const highlightSx = useHighlightStyles(settled);
  const linkSx = useLinkStyles(settled, true);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);

  const onMouseOver = (event: MouseEvent<HTMLElement>) => {
    const element = (event.target as HTMLElement).closest<HTMLElement>(
      '[data-t], [data-g]',
    );
    const target = element ? hoverTargetOf(element) : null;
    if (
      target?.tokenKey === hover?.tokenKey &&
      target?.phraseId === hover?.phraseId
    )
      return;
    setHover(target);
    setAnchor(target ? element : null);
  };

  const onMouseLeave = () => {
    setHover(null);
    setAnchor(null);
  };

  return (
    <Box
      data-structure
      onMouseOver={onMouseOver}
      onMouseLeave={onMouseLeave}
      sx={[
        proseTypography(settings),
        proseColumn(settings),
        (theme) => structureStyles(theme, settings),
        highlightSx,
        linkSx,
      ]}
    >
      <StructuredText doc={settled} />
      <HoverCard anchor={anchor} />
      {text.trim() === '' && (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1.5,
            fontFamily: 'inherit',
            whiteSpace: 'normal',
          }}
        >
          <Typography sx={{ color: 'text.secondary' }}>
            The structure of your prose appears here.
          </Typography>
          <Button
            variant="outlined"
            size="small"
            onClick={() => setText(SAMPLE_TEXT)}
          >
            Load sample text
          </Button>
        </Box>
      )}
    </Box>
  );
}

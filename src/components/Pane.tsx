import { Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';

export const PANE_HEADER_HEIGHT = 36;

interface PaneProps {
  title: string;
  headerContent?: ReactNode;
  divided?: boolean;
  children: ReactNode;
}

/** Renders a header cell and a body cell into the shared scrolling grid of the workspace. */
export function Pane({ title, headerContent, divided, children }: PaneProps) {
  const divider = { borderLeft: divided ? 1 : 0, borderColor: 'divider' };

  return (
    <>
      <Box
        sx={{
          ...divider,
          position: 'sticky',
          top: 0,
          zIndex: 1,
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          height: PANE_HEADER_HEIGHT,
          px: 2,
          borderBottom: 1,
          borderBottomColor: 'divider',
          bgcolor: 'background.default',
          overflowX: 'auto',
          scrollbarWidth: 'none',
        }}
      >
        <Typography
          variant="overline"
          sx={{ color: 'text.secondary', lineHeight: 1, flexShrink: 0 }}
        >
          {title}
        </Typography>
        {headerContent}
      </Box>
      <Box sx={{ ...divider, minWidth: 0 }}>{children}</Box>
    </>
  );
}

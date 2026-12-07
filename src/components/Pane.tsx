import { Box, Typography } from '@mui/material';
import type { ReactNode, Ref, UIEventHandler } from 'react';

interface PaneProps {
  title: string;
  headerContent?: ReactNode;
  scrollRef: Ref<HTMLDivElement>;
  onScroll: UIEventHandler<HTMLDivElement>;
  divided?: boolean;
  children: ReactNode;
}

export function Pane({
  title,
  headerContent,
  scrollRef,
  onScroll,
  divided,
  children,
}: PaneProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        minHeight: 0,
        borderLeft: divided ? 1 : 0,
        borderColor: 'divider',
      }}
    >
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          height: 36,
          flexShrink: 0,
          px: 2,
          borderBottom: 1,
          borderColor: 'divider',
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
      <Box
        ref={scrollRef}
        onScroll={onScroll}
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          scrollbarGutter: 'stable',
        }}
      >
        {children}
      </Box>
    </Box>
  );
}

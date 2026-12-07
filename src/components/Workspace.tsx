import { Box, Typography } from '@mui/material';

import { Editor } from './Editor';
import { Pane } from './Pane';
import { StructureView } from './StructureView';
import { useScrollSync } from './useScrollSync';

export function Workspace() {
  const { left, right, onLeftScroll, onRightScroll } = useScrollSync();

  return (
    <Box
      sx={{
        height: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.default',
        color: 'text.primary',
      }}
    >
      <Box
        component="header"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 2,
          height: 48,
          flexShrink: 0,
          px: 2,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Typography component="h1" sx={{ fontWeight: 600, fontSize: '1rem' }}>
          Stylometer
        </Typography>
      </Box>
      <Box
        component="main"
        sx={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)',
        }}
      >
        <Pane title="Text" scrollRef={left} onScroll={onLeftScroll}>
          <Editor />
        </Pane>
        <Pane
          title="Structure"
          scrollRef={right}
          onScroll={onRightScroll}
          divided
        >
          <StructureView />
        </Pane>
      </Box>
    </Box>
  );
}

import { Box } from '@mui/material';

import { Editor } from './Editor';
import { Legend } from './Legend';
import { MetricsPanel } from './MetricsPanel';
import { Pane } from './Pane';
import { StructureView } from './StructureView';
import { Toolbar } from './Toolbar';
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
      <Toolbar />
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
          headerContent={<Legend />}
          scrollRef={right}
          onScroll={onRightScroll}
          divided
        >
          <StructureView />
        </Pane>
      </Box>
      <MetricsPanel />
    </Box>
  );
}

import { Box } from '@mui/material';

import { Editor } from './Editor';
import { Legend } from './Legend';
import { MetricsPanel } from './MetricsPanel';
import { PANE_HEADER_HEIGHT, Pane } from './Pane';
import { StructureView } from './StructureView';
import { Toolbar } from './Toolbar';

export function Workspace() {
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
          gridTemplateRows: 'auto 1fr',
          gridAutoFlow: 'column',
          overflowY: 'auto',
          overflowX: 'hidden',
          scrollbarGutter: 'stable',
          scrollPaddingTop: PANE_HEADER_HEIGHT,
        }}
      >
        <Pane title="Text">
          <Editor />
        </Pane>
        <Pane title="Structure" headerContent={<Legend />} divided>
          <StructureView />
        </Pane>
      </Box>
      <MetricsPanel />
    </Box>
  );
}

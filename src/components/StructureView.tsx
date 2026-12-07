import { Box, Button, Typography } from '@mui/material';

import { SAMPLE_TEXT } from '#/content/sample';
import { StructuredText } from '#/render/StructuredText';
import { proseColumn, proseTypography, structureStyles } from '#/render/styles';
import { useHighlightStyles } from '#/render/useHighlightStyles';
import { useAppState } from '#/state/AppState';

export function StructureView() {
  const { text, setText, settled, settings } = useAppState();
  const highlightSx = useHighlightStyles(settled);

  return (
    <Box
      data-structure
      sx={[
        proseTypography(settings),
        proseColumn(settings),
        (theme) => structureStyles(theme, settings),
        highlightSx,
      ]}
    >
      <StructuredText doc={settled} />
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

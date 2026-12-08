import { Box } from '@mui/material';
import type { ChangeEvent, SyntheticEvent, UIEvent } from 'react';

import { StructuredText } from '#/render/StructuredText';
import {
  PROSE_PADDING_X,
  PROSE_PADDING_Y,
  proseColumn,
  proseTypography,
} from '#/render/styles';
import { useHighlightStyles } from '#/render/useHighlightStyles';
import { useLinkStyles } from '#/render/useLinkStyles';
import { useAppStore } from '#/state/appStore';

export function Editor() {
  const text = useAppStore((state) => state.text);
  const setText = useAppStore((state) => state.setText);
  const live = useAppStore((state) => state.live);
  const settings = useAppStore((state) => state.settings);
  const setSelection = useAppStore((state) => state.setSelection);
  const highlightSx = useHighlightStyles(live);
  const linkSx = useLinkStyles(live, false);

  const onChange = (event: ChangeEvent<HTMLTextAreaElement>) =>
    setText(event.target.value);
  const onSelect = (event: SyntheticEvent<HTMLTextAreaElement>) => {
    const { selectionStart, selectionEnd } = event.currentTarget;
    setSelection({ start: selectionStart, end: selectionEnd });
  };
  const pinToTop = (event: UIEvent<HTMLTextAreaElement>) => {
    event.currentTarget.scrollTop = 0;
  };

  return (
    <Box sx={[proseTypography(settings), proseColumn(settings)]}>
      <Box
        aria-hidden
        sx={[{ color: 'transparent', userSelect: 'none' }, highlightSx, linkSx]}
      >
        <StructuredText doc={live} />
      </Box>
      <Box
        component="textarea"
        value={text}
        onChange={onChange}
        onSelect={onSelect}
        onScroll={pinToTop}
        placeholder="Paste or type prose…"
        aria-label="Prose"
        spellCheck
        sx={{
          position: 'absolute',
          inset: 0,
          boxSizing: 'border-box',
          width: '100%',
          height: '100%',
          margin: 0,
          padding: `${PROSE_PADDING_Y}px ${PROSE_PADDING_X}px`,
          border: 0,
          outline: 0,
          resize: 'none',
          overflow: 'hidden',
          background: 'transparent',
          color: 'text.primary',
          font: 'inherit',
          lineHeight: 'inherit',
          letterSpacing: 'inherit',
          wordSpacing: 'inherit',
          whiteSpace: 'inherit',
          overflowWrap: 'inherit',
          wordBreak: 'inherit',
          tabSize: 'inherit',
          '&::placeholder': { color: 'text.secondary', opacity: 1 },
        }}
      />
    </Box>
  );
}

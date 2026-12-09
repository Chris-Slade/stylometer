import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import SettingsBrightnessOutlined from '@mui/icons-material/SettingsBrightnessOutlined';
import {
  Box,
  Button,
  Checkbox,
  FormControl,
  InputLabel,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Select,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import { useColorScheme } from '@mui/material/styles';
import { useId, useState, type ReactNode } from 'react';

import {
  FONT_LABELS,
  fontSizeLabel,
  VIEW_LABELS,
  REDACTION_LABELS,
  ROLE_LABELS,
  measureLabel,
} from '#/content/labels';
import { FUNCTION_ROLES } from '#/parser/types';
import { useAppStore } from '#/state/appStore';
import { FONT_SIZES } from '#/state/settings';
import type {
  FontChoice,
  FontSize,
  View,
  Measure,
  Redaction,
} from '#/state/settings';

import { Logo } from './Logo';

function keysOf<T extends string>(record: Record<T, unknown>): T[] {
  return Object.keys(record) as T[];
}

const MEASURES: Measure[] = ['fill', 80, 70, 60];

function OptionSelect<T extends string | number>({
  label,
  value,
  options,
  getLabel,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  getLabel: (value: T) => ReactNode;
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <FormControl size="small" sx={{ minWidth: 120, flexShrink: 0 }}>
      <InputLabel id={id} sx={{ bgcolor: 'background.default' }}>
        {label}
      </InputLabel>
      <Select<T>
        labelId={id}
        label={label}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        MenuProps={{ transitionDuration: 0 }}
        sx={{ fontSize: '0.8125rem', '& .MuiSelect-select': { py: 0.5 } }}
      >
        {options.map((option) => (
          <MenuItem key={option} value={option} dense>
            {getLabel(option)}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}

function MenuButton({
  label,
  children,
}: {
  label: string;
  children: (close: () => void) => ReactNode;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <Button
        size="small"
        variant="outlined"
        color="inherit"
        onClick={(event) => setAnchor(event.currentTarget)}
        sx={{
          borderColor: 'divider',
          fontSize: '0.8125rem',
          py: 0.25,
          whiteSpace: 'nowrap',
        }}
      >
        {label}
      </Button>
      <Menu
        anchorEl={anchor}
        open={!!anchor}
        onClose={() => setAnchor(null)}
        transitionDuration={0}
      >
        {children(() => setAnchor(null))}
      </Menu>
    </>
  );
}

function ColorSchemeToggle() {
  const { mode, setMode } = useColorScheme();
  return (
    <ToggleButtonGroup
      size="small"
      exclusive
      value={mode ?? 'system'}
      aria-label="Color scheme"
      onChange={(_, next: 'light' | 'dark' | 'system' | null) =>
        next && setMode(next)
      }
      sx={{ '& .MuiToggleButton-root': { py: 0.25, px: 0.75 } }}
    >
      <Tooltip title="Match system">
        <ToggleButton value="system" aria-label="Match system">
          <SettingsBrightnessOutlined fontSize="small" />
        </ToggleButton>
      </Tooltip>
      <Tooltip title="Light">
        <ToggleButton value="light" aria-label="Light">
          <LightModeOutlined fontSize="small" />
        </ToggleButton>
      </Tooltip>
      <Tooltip title="Dark">
        <ToggleButton value="dark" aria-label="Dark">
          <DarkModeOutlined fontSize="small" />
        </ToggleButton>
      </Tooltip>
    </ToggleButtonGroup>
  );
}

export function Toolbar() {
  const settings = useAppStore((state) => state.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const hiddenCount = FUNCTION_ROLES.length - settings.visibleRoles.length;

  return (
    <Box
      component="header"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 1.5,
        height: 48,
        flexShrink: 0,
        px: 2,
        borderBottom: 1,
        borderColor: 'divider',
        overflowX: 'auto',
      }}
    >
      <Typography
        component="h1"
        sx={{
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          fontWeight: 600,
          fontSize: '1rem',
          mr: 1,
        }}
      >
        <Logo
          aria-hidden
          sx={{ color: (theme) => theme.vars!.palette.logo, fontSize: 28 }}
        />
        Stylometer
      </Typography>
      <OptionSelect<View>
        label="View"
        value={settings.view}
        options={keysOf(VIEW_LABELS)}
        getLabel={(view) => VIEW_LABELS[view]}
        onChange={(view) => updateSettings({ view })}
      />
      <OptionSelect<Redaction>
        label="Redaction"
        value={settings.redaction}
        options={keysOf(REDACTION_LABELS)}
        getLabel={(redaction) => REDACTION_LABELS[redaction]}
        onChange={(redaction) => updateSettings({ redaction })}
      />
      <MenuButton
        label={
          hiddenCount === 0
            ? 'Visible words'
            : `Visible words (${FUNCTION_ROLES.length - hiddenCount})`
        }
      >
        {() =>
          FUNCTION_ROLES.map((role) => {
            const checked = settings.visibleRoles.includes(role);
            return (
              <MenuItem
                key={role}
                dense
                onClick={() =>
                  updateSettings({
                    visibleRoles: checked
                      ? settings.visibleRoles.filter((r) => r !== role)
                      : FUNCTION_ROLES.filter(
                          (r) =>
                            r === role || settings.visibleRoles.includes(r),
                        ),
                  })
                }
              >
                <ListItemIcon>
                  <Checkbox
                    edge="start"
                    size="small"
                    checked={checked}
                    tabIndex={-1}
                    disableRipple
                  />
                </ListItemIcon>
                <ListItemText>{ROLE_LABELS[role]}</ListItemText>
              </MenuItem>
            );
          })
        }
      </MenuButton>
      <MenuButton label={measureLabel(settings.measure)}>
        {(close) =>
          MEASURES.map((measure) => (
            <MenuItem
              key={measure}
              dense
              selected={settings.measure === measure}
              onClick={() => {
                updateSettings({ measure });
                close();
              }}
            >
              {measureLabel(measure)}
            </MenuItem>
          ))
        }
      </MenuButton>
      <OptionSelect<FontChoice>
        label="Typeface"
        value={settings.font}
        options={keysOf(FONT_LABELS)}
        getLabel={(font) => FONT_LABELS[font]}
        onChange={(font) => updateSettings({ font })}
      />
      <OptionSelect<FontSize>
        label="Size"
        value={settings.fontSize}
        options={FONT_SIZES}
        getLabel={fontSizeLabel}
        onChange={(fontSize) => updateSettings({ fontSize })}
      />
      <Box sx={{ flex: 1 }} />
      <ColorSchemeToggle />
    </Box>
  );
}

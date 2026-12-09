import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import SettingsBrightnessOutlined from '@mui/icons-material/SettingsBrightnessOutlined';
import {
  Box,
  Checkbox,
  FormControl,
  InputLabel,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Select,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import { useColorScheme } from '@mui/material/styles';
import { useId, type ReactNode } from 'react';

import {
  FONT_LABELS,
  fontSizeLabel,
  VIEW_LABELS,
  REDACTION_LABELS,
  ROLE_LABELS,
  measureLabel,
} from '#/content/labels';
import { FUNCTION_ROLES, type FunctionRole } from '#/parser/types';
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

function VisibleRolesSelect() {
  const visibleRoles = useAppStore((state) => state.settings.visibleRoles);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const id = useId();
  return (
    <FormControl size="small" sx={{ minWidth: 120, flexShrink: 0 }}>
      <InputLabel id={id} shrink sx={{ bgcolor: 'background.default' }}>
        Visible words
      </InputLabel>
      <Select<FunctionRole[]>
        multiple
        notched
        labelId={id}
        label="Visible words"
        value={[...visibleRoles]}
        onChange={(event) => {
          const selected = event.target.value as FunctionRole[];
          updateSettings({
            visibleRoles: FUNCTION_ROLES.filter((role) =>
              selected.includes(role),
            ),
          });
        }}
        renderValue={(selected) =>
          selected.length === FUNCTION_ROLES.length
            ? 'All'
            : `${selected.length} of ${FUNCTION_ROLES.length}`
        }
        displayEmpty
        MenuProps={{ transitionDuration: 0 }}
        sx={{ fontSize: '0.8125rem', '& .MuiSelect-select': { py: 0.5 } }}
      >
        {FUNCTION_ROLES.map((role) => (
          <MenuItem key={role} value={role} dense>
            <ListItemIcon>
              <Checkbox
                edge="start"
                size="small"
                checked={visibleRoles.includes(role)}
                tabIndex={-1}
              />
            </ListItemIcon>
            <ListItemText>{ROLE_LABELS[role]}</ListItemText>
          </MenuItem>
        ))}
      </Select>
    </FormControl>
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
      <VisibleRolesSelect />
      <OptionSelect<Measure>
        label="Text width"
        value={settings.measure}
        options={MEASURES}
        getLabel={measureLabel}
        onChange={(measure) => updateSettings({ measure })}
      />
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

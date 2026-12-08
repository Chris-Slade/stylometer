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
  VIEW_LABELS,
  REDACTION_LABELS,
  ROLE_LABELS,
  measureLabel,
} from '#/content/labels';
import { FUNCTION_ROLES } from '#/parser/types';
import { useAppState } from '#/state/AppState';
import type { FontChoice, View, Measure, Redaction } from '#/state/settings';

const MEASURES: Measure[] = ['fill', 80, 70, 60];

function OptionSelect<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Record<T, ReactNode>;
  onChange: (value: T) => void;
}) {
  const id = useId();
  return (
    <FormControl size="small" sx={{ minWidth: 120, flexShrink: 0 }}>
      <InputLabel id={id}>{label}</InputLabel>
      <Select<T>
        labelId={id}
        label={label}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        MenuProps={{ transitionDuration: 0 }}
        sx={{ fontSize: '0.8125rem', '& .MuiSelect-select': { py: 0.5 } }}
      >
        {(Object.keys(options) as T[]).map((key) => (
          <MenuItem key={key} value={key} dense>
            {options[key]}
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
  const { settings, updateSettings } = useAppState();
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
        sx={{ fontWeight: 600, fontSize: '1rem', mr: 1 }}
      >
        Stylometer
      </Typography>
      <OptionSelect<View>
        label="View"
        value={settings.view}
        options={VIEW_LABELS}
        onChange={(view) => updateSettings({ view })}
      />
      <OptionSelect<Redaction>
        label="Redaction"
        value={settings.redaction}
        options={REDACTION_LABELS}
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
        options={FONT_LABELS}
        onChange={(font) => updateSettings({ font })}
      />
      <Box sx={{ flex: 1 }} />
      <ColorSchemeToggle />
    </Box>
  );
}

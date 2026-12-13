import React from 'react';
import {
  Box, Chip, InputAdornment, Paper, Stack, TextField, Typography, createTheme,
} from '@mui/material';
import Search from '@mui/icons-material/Search';

export function createWorkspaceTheme(mode, role) {
  const dark = mode === 'dark';
  const colors = {
    Executive: { dark: '#E8C77E', light: '#785611', contrast: '#271C06' },
    Admin: { dark: '#E8C77E', light: '#785611', contrast: '#271C06' },
    Manager: { dark: '#C4D0DD', light: '#465C70', contrast: '#17212A' },
    'Team Lead': { dark: '#C4D0DD', light: '#465C70', contrast: '#17212A' },
    Employee: { dark: '#E0AC86', light: '#8A492C', contrast: '#29160E' },
  };
  const accent = colors[role];
  return createTheme({
    palette: {
      mode,
      background: { default: dark ? '#0B1218' : '#F4F7F9', paper: dark ? '#121D26' : '#FFFFFF' },
      primary: {
        main: accent ? (dark ? accent.dark : accent.light) : (dark ? '#72E4B5' : '#17664D'),
        contrastText: dark ? (accent?.contrast ?? '#09231A') : '#FFFFFF',
      },
      secondary: { main: dark ? '#A9A4FC' : '#6256B6' },
      divider: dark ? '#283943' : '#D8E2E8',
      text: { primary: dark ? '#EEF5F6' : '#18272F', secondary: dark ? '#A9BBC6' : '#526975' },
      success: { main: dark ? '#72E4B5' : '#17664D' },
      warning: { main: dark ? '#F2C477' : '#8D5515' },
      error: { main: dark ? '#FDA4A3' : '#B32F39' },
      info: { main: dark ? '#9CCEFF' : '#235E9B' },
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: '"Segoe UI Variable Text", "Inter", "Segoe UI", sans-serif',
      button: { textTransform: 'none', fontWeight: 650 },
    },
    components: {
      MuiButton: { defaultProps: { disableElevation: true } },
      MuiTab: { styleOverrides: { root: { textTransform: 'none', minHeight: 44 } } },
      MuiToggleButton: { styleOverrides: { root: { textTransform: 'none', gap: 6 } } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
      MuiDialogTitle: { styleOverrides: { root: { fontWeight: 700 } } },
      MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    },
  });
}

export const STATUS_COLORS = {
  'On Track': 'success',
  'At Risk': 'warning',
  'Off Track': 'error',
  Completed: 'info',
};

export function Page({ children, ...props }) {
  return (
    <Box {...props} sx={{ width: '100%', maxWidth: 1420, mx: 'auto', px: { xs: 1.75, sm: 3, lg: 4 }, py: { xs: 2.5, lg: 3.5 }, ...props.sx }}>
      {children}
    </Box>
  );
}

export function PageHeader({ eyebrow, title, description, actions, compact = false }) {
  return (
    <Stack direction={{ xs: 'column', md: 'row' }} sx={{ alignItems: { md: 'flex-end' }, justifyContent: 'space-between', gap: 2, mb: 2.75 }}>
      <Box>
        {!compact && eyebrow && <Typography variant="overline" sx={{ color: 'primary.main', fontSize: 11, fontWeight: 750, letterSpacing: '0.12em' }}>{eyebrow}</Typography>}
        <Typography component={compact ? 'h2' : 'h1'} sx={{ fontSize: compact ? 21 : { xs: 26, sm: 34 },
          fontWeight: 750, letterSpacing: '-0.045em', lineHeight: 1.12 }}>{title}</Typography>
        {description && <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>{description}</Typography>}
      </Box>
      {actions && <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>{actions}</Stack>}
    </Stack>
  );
}

export function MetricStrip({ items }) {
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' }, gap: { xs: 1, sm: 1.5 }, mb: 2.5 }}>
      {items.map(({ label, value, color, caption, Icon, onClick }) => (
        <Paper variant="outlined" key={label} component={onClick ? 'button' : 'div'} type={onClick ? 'button' : undefined}
          onClick={onClick} sx={{ px: { xs: 1.25, sm: 2 }, py: 1.5, minWidth: 0, textAlign: 'left',
            ...(onClick && { cursor: 'pointer', width: '100%', color: 'inherit', '&:hover': { borderColor: 'primary.main' }, '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' } }) }}>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 0.75 }}>
            {Icon && <Icon sx={{ color: color || 'primary.main', fontSize: 16 }} />}
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 650 }}>{label}</Typography>
          </Stack>
          <Typography sx={{ color: color || 'text.primary', fontSize: 26, fontWeight: 750, letterSpacing: '-0.04em' }}>{value}</Typography>
          {caption && <Typography variant="caption" color="text.secondary">{caption}</Typography>}
        </Paper>
      ))}
    </Box>
  );
}

export function SearchField({ label, value, onChange }) {
  return (
    <TextField size="small" label={label} value={value} onChange={event => onChange(event.target.value)}
      sx={{ minWidth: 0, flex: 1 }}
      slotProps={{ input: { startAdornment: <InputAdornment position="start"><Search fontSize="small" /></InputAdornment> } }} />
  );
}

export function StatusBadge({ status }) {
  return <Chip size="small" variant="outlined" label={status || 'On Track'} color={STATUS_COLORS[status] || 'default'} />;
}

export function PanelHeading({ title, description, action }) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, p: 2, borderBottom: 1, borderColor: 'divider' }}>
      <Box>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 700 }}>{title}</Typography>
        {description && <Typography variant="caption" color="text.secondary">{description}</Typography>}
      </Box>
      {action}
    </Stack>
  );
}

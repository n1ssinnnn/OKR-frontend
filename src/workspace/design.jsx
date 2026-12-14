import React from 'react';
import {
  Box, Chip, InputAdornment, Paper, Stack, TextField, Typography, createTheme,
} from '@mui/material';
import Search from '@mui/icons-material/Search';
import { alpha } from '@mui/material/styles';

export function createWorkspaceTheme(mode, role) {
  const dark = mode === 'dark';
  const colors = {
    Executive: { dark: '#D7AF5A', light: '#785611', contrast: '#211800' },
    Admin: { dark: '#D7AF5A', light: '#785611', contrast: '#211800' },
    Manager: { dark: '#B3BDC8', light: '#465C70', contrast: '#141C22' },
    'Team Lead': { dark: '#B3BDC8', light: '#465C70', contrast: '#141C22' },
    Employee: { dark: '#BC805B', light: '#8A492C', contrast: '#25140A' },
  };
  const accent = colors[role];
  const metal = accent?.dark || '#F28D90';
  const sheen = role === 'Executive' || role === 'Admin' ? '#F8E5AE'
    : role === 'Manager' || role === 'Team Lead' ? '#F0F4F7' : '#F5D0B0';
  return createTheme({
    palette: {
      mode,
      background: { default: dark ? '#101011' : '#F4F4F3', paper: dark ? '#19191B' : '#FFFFFF' },
      primary: {
        main: accent ? (dark ? accent.dark : accent.light) : (dark ? '#F28D90' : '#A92029'),
        contrastText: dark ? (accent?.contrast ?? '#2B090C') : '#FFFFFF',
      },
      secondary: { main: dark ? '#A9A4FC' : '#6256B6' },
      divider: dark ? '#393735' : '#D8D8D5',
      text: { primary: dark ? '#F2F0EC' : '#1E2123', secondary: dark ? '#BDB8AF' : '#596268' },
      success: { main: dark ? '#72E4B5' : '#17664D' },
      warning: { main: dark ? '#F2C477' : '#8D5515' },
      error: { main: dark ? '#FDA4A3' : '#B32F39' },
      info: { main: dark ? '#9CCEFF' : '#235E9B' },
    },
    shape: { borderRadius: 10 },
    typography: {
      fontFamily: '"DM Sans", "Segoe UI", Arial, sans-serif',
      h1: { letterSpacing: '-0.035em' },
      body1: { fontWeight: 400, lineHeight: 1.6 },
      body2: { fontWeight: 400, lineHeight: 1.6 },
      subtitle1: { fontWeight: 700, lineHeight: 1.4 },
      subtitle2: { fontWeight: 700, lineHeight: 1.4 },
      caption: { lineHeight: 1.5 },
      button: { textTransform: 'none', fontWeight: 500, letterSpacing: '0.01em' },
    },
    components: {
      MuiCssBaseline: { styleOverrides: {
        'input[type="date"]::-webkit-calendar-picker-indicator': {
          filter: dark ? 'invert(1) brightness(1.35)' : 'none',
          opacity: dark ? 0.95 : 0.7,
          cursor: 'pointer',
        },
        'input[type="date"]': { colorScheme: dark ? 'dark' : 'light' },
      } },
      MuiInputBase: { styleOverrides: {
        input: {
          '&[type="date"]': { colorScheme: dark ? 'dark' : 'light' },
          '&[type="date"]::-webkit-calendar-picker-indicator': {
            filter: dark ? 'invert(1) brightness(1.5)' : 'none',
            opacity: dark ? 1 : 0.7,
          },
        },
      } },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: {
          borderRadius: 8,
          transition: 'transform 180ms ease, box-shadow 180ms ease, background-color 180ms ease, border-color 180ms ease',
          '@media (hover: hover)': {
            '&:hover': { transform: 'translateY(-2px)' },
          },
          '&:active': { transform: 'translateY(0)' },
          '@media (prefers-reduced-motion: reduce)': { transition: 'none', '&:hover': { transform: 'none' } },
        }, contained: {
          fontFamily: '"DM Sans", "Segoe UI", sans-serif', fontWeight: 600, letterSpacing: '.01em',
        }, outlined: { fontFamily: '"DM Sans", "Segoe UI", sans-serif', fontWeight: 500 },
        text: { fontFamily: '"DM Sans", "Segoe UI", sans-serif', fontWeight: 500 },
        containedPrimary: dark && accent ? {
          backgroundImage: `linear-gradient(120deg, ${metal} 0%, ${sheen} 46%, ${metal} 100%)`,
          boxShadow: `inset 0 1px 0 ${alpha('#fff', .25)}`,
          '&:hover': { backgroundImage: `linear-gradient(120deg, ${sheen}, ${metal})` },
        } : {} },
      },
      MuiTab: { styleOverrides: { root: { textTransform: 'none', minHeight: 44, fontWeight: 500, letterSpacing: '.01em',
        transition: 'color 180ms ease, background-color 180ms ease',
        '@media (hover: hover)': { '&:hover': { color: dark ? sheen : metal, backgroundColor: alpha(metal, .06) } },
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      } } },
      MuiTypography: { styleOverrides: { h1: { fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400 }, h2: { fontFamily: '"DM Serif Text", Georgia, serif', fontWeight: 400 } } },
      MuiToggleButton: { styleOverrides: { root: { textTransform: 'none', gap: 6 } } },
      MuiPaper: { styleOverrides: { root: { backgroundImage: dark && accent
        ? `linear-gradient(120deg, ${alpha(metal, .12)} 0%, ${alpha(metal, .02)} 38%, transparent 75%)` : 'none' } } },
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

export function healthStatus(status, dueDate, progress) {
  if (Number(progress) >= 100 || status === 'Completed') return 'Completed';
  if (status === 'On Track' && dueDate && dueDate < new Date().toISOString().slice(0, 10)) return 'Off Track';
  return status || 'On Track';
}

export function deadlineInfo(dueDate, status, now = new Date()) {
  if (!dueDate || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return { label: 'No due date', color: 'default' };
  const [year, month, day] = dueDate.split('-').map(Number);
  const days = Math.round((Date.UTC(year, month - 1, day) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
  const formatted = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)));
  if (status === 'Completed') return { label: 'Completed · Due ' + formatted, color: 'success' };
  if (days < 0) return { label: `${-days} ${days === -1 ? 'day' : 'days'} overdue · Due ${formatted}`, color: 'error' };
  if (days === 0) return { label: 'Due today · ' + formatted, color: 'warning' };
  return { label: `${days} ${days === 1 ? 'day' : 'days'} left · Due ${formatted}`, color: days <= 7 ? 'warning' : 'default' };
}

export function DeadlineBadge({ dueDate, status }) {
  const info = deadlineInfo(dueDate, status);
  return <Chip size="small" variant="outlined" color={info.color} label={info.label} />;
}

export function statusSurface(theme, status) {
  const colorName = STATUS_COLORS[status];
  if (!colorName) return {};
  const color = theme.palette[colorName].main;
  const dark = theme.palette.mode === 'dark';
  return {
    backgroundImage: `linear-gradient(100deg, ${alpha(color, dark ? 0.18 : 0.11)} 0%, ${alpha(color, dark ? 0.06 : 0.025)} 55%, transparent 100%)`,
    borderLeft: `3px solid ${alpha(color, dark ? 0.8 : 0.65)}`,
  };
}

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
        <Typography component={compact ? 'h2' : 'h1'} sx={{ fontFamily: '"DM Serif Text", Georgia, serif', fontSize: compact ? 22 : { xs: 28, sm: 36 },
          fontWeight: 400, letterSpacing: '-0.025em', lineHeight: 1.15 }}>{title}</Typography>
        {description && <Typography variant="body2" color="text.secondary" sx={{ mt: 1.15, maxWidth: 620, lineHeight: 1.6 }}>{description}</Typography>}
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
            ...(onClick && { cursor: 'pointer', width: '100%', color: 'inherit',
              transition: 'transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease',
              '@media (hover: hover)': { '&:hover': { borderColor: 'primary.main', transform: 'translateY(-3px)', boxShadow: '0 9px 24px rgba(0,0,0,.18)' } },
              '@media (prefers-reduced-motion: reduce)': { transition: 'none', '&:hover': { transform: 'none' } },
              '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' } }) }}>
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

export function StatusBadge({ status, dueDate, progress }) {
  const label = healthStatus(status, dueDate, progress);
  return <Chip size="small" label={label} color={STATUS_COLORS[label] || 'default'} sx={{ fontWeight: 700 }} />;
}

export function PanelHeading({ title, description, action }) {
  return (
    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1, p: 2, borderBottom: 1, borderColor: 'divider' }}>
      <Box>
        <Typography component="h2" variant="subtitle1" sx={{ fontWeight: 700 }}>{title}</Typography>
        {description && <Typography component="p" variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{description}</Typography>}
      </Box>
      {action}
    </Stack>
  );
}

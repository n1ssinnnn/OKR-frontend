import React, { useState } from 'react';
import { Alert, Box, Button, Chip, Divider, Paper, Stack, TextField, Typography } from '@mui/material';
import AccountTree from '@mui/icons-material/AccountTree';
import ArrowForward from '@mui/icons-material/ArrowForward';
import EventNote from '@mui/icons-material/EventNote';
import GpsFixed from '@mui/icons-material/GpsFixed';

const demoAccounts = [
  { id: 1, name: 'Dr. Arisara', role: 'Executive', department: 'Policy Strategy', email: 'admin@school.edu' },
  { id: 2, name: 'Lead Engineer Team', role: 'Team Lead', department: 'Engineering Hub', email: 'manager@school.edu' },
  { id: 3, name: 'LMS Developer', role: 'Employee', department: 'Engineering Hub', email: 'employee@school.edu' },
];

const workflow = [
  { Icon: GpsFixed, title: 'Plan outcomes', text: 'Give each objective a clear owner and measurable results.' },
  { Icon: AccountTree, title: 'Align the work', text: 'Connect team priorities to company goals.' },
  { Icon: EventNote, title: 'Review weekly', text: 'Share progress, blockers, and feedback in one place.' },
];

export default function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  function signIn(event) {
    event.preventDefault();
    const account = demoAccounts.find(item => item.email === email.trim().toLowerCase());
    if (!account) setError('Use one of the demo accounts below.');
    else if (onLogin(account) === false) setError('This demo account is no longer in the directory.');
  }

  return (
    <Box sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', p: { xs: 2, sm: 4 }, bgcolor: 'background.default' }}>
      <Paper variant="outlined" sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.05fr 1fr' },
        width: '100%', maxWidth: 980, overflow: 'hidden', borderRadius: 2 }}>
        <Stack spacing={3} sx={{ p: { xs: 3, md: 4.5 }, bgcolor: 'action.selected',
          borderRight: { md: 1 }, borderBottom: { xs: 1, md: 0 }, borderColor: 'divider' }}>
          <Stack direction="row" sx={{ gap: 1.25, alignItems: 'center' }}>
            <Box sx={{ width: 36, height: 36, display: 'grid', placeItems: 'center', borderRadius: 1, bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 800 }}>O</Box>
            <Typography variant="subtitle1" fontWeight={750}>OKR Intelligent</Typography>
          </Stack>
          <Box>
            <Typography component="h1" sx={{ fontSize: { xs: 28, md: 37 }, lineHeight: 1.13, letterSpacing: '-.05em', fontWeight: 750 }}>One workspace for your goals.</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25 }}>Plan what matters and follow through week by week.</Typography>
          </Box>
          <Stack spacing={1.75} sx={{ display: { xs: 'none', md: 'flex' } }}>
            {workflow.map(({ Icon, title, text }) => (
              <Stack key={title} direction="row" sx={{ gap: 1.25, alignItems: 'flex-start' }}>
                <Icon sx={{ color: 'primary.main', mt: 0.25, fontSize: 20 }} />
                <Box>
                  <Typography variant="body2" fontWeight={650}>{title}</Typography>
                  <Typography variant="caption" color="text.secondary">{text}</Typography>
                </Box>
              </Stack>
            ))}
          </Stack>
        </Stack>
        <Stack spacing={2.25} sx={{ p: { xs: 3, md: 4 } }}>
          <Box>
            <Typography component="h2" variant="h5" fontWeight={750}>Open the workspace</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75 }}>Choose a demo account to explore its role and permissions.</Typography>
          </Box>
          {demoAccounts.map(account => (
            <Button key={account.id} variant="outlined" color="inherit" onClick={() => onLogin(account)} endIcon={<ArrowForward fontSize="small" />}
              sx={{ justifyContent: 'space-between', gap: 1, minHeight: 46, borderColor: 'divider' }}>
              <Box component="span" sx={{ flex: 1, textAlign: 'left' }}>{account.name}</Box>
              <Chip component="span" label={account.role} size="small" variant="outlined" color="primary" />
            </Button>
          ))}
          <Divider>Or use a demo email</Divider>
          <Stack component="form" onSubmit={signIn} spacing={1.25}>
            <TextField type="email" required size="small" label="Demo email" value={email}
              onChange={event => { setEmail(event.target.value); setError(''); }} />
            {error && <Alert severity="error">{error}</Alert>}
            <Button type="submit" variant="contained" endIcon={<ArrowForward />}>Continue</Button>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}

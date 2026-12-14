import React, { useState } from 'react';
import { Alert, Box, Button, Chip, Divider, Paper, Stack, TextField, Typography } from '@mui/material';
import ArrowForward from '@mui/icons-material/ArrowForward';
import logo from '../assets/company-logo.png';

const demoAccounts = [
  { id: 1, name: 'Dr. Arisara', role: 'Executive', department: 'Policy Strategy', email: 'admin@school.edu' },
  { id: 2, name: 'Lead Engineer Team', role: 'Team Lead', department: 'Engineering Hub', email: 'manager@school.edu' },
  { id: 3, name: 'LMS Developer', role: 'Employee', department: 'Engineering Hub', email: 'employee@school.edu' },
];

export default function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  function signIn(account) {
    if (!account) setError('Use one of the demo accounts below.');
    else if (onLogin(account) === false) setError('This demo account is no longer in the directory.');
  }

  return (
    <Box sx={{
      minHeight: '100dvh', position: 'relative', overflow: 'hidden',
      display: 'flex', justifyContent: 'center', alignItems: 'center',
      px: 2, py: { xs: 3, sm: 5 }, color: '#F8F5F5',
      background: 'radial-gradient(ellipse at 50% 4%, #6c1017 0%, #2b090c 35%, #100f11 78%)',
      '@keyframes brandEntrance': {
        '0%': { opacity: 0, transform: 'translateY(min(29vh, 200px)) scale(1.16)' },
        '35%': { opacity: 1, transform: 'translateY(min(29vh, 200px)) scale(1.16)' },
        '100%': { opacity: 1, transform: 'translateY(0) scale(1)' },
      },
      '@keyframes panelEntrance': {
        '0%': { opacity: 0, transform: 'translateY(48px)' },
        '100%': { opacity: 1, transform: 'translateY(0)' },
      },
      '@media (prefers-reduced-motion: reduce)': {
        '& .brand-intro, & .login-intro': { animation: 'none', opacity: 1, transform: 'none' },
      },
    }}>
      <Stack sx={{ width: '100%', maxWidth: 450, alignItems: 'center', gap: { xs: 1, sm: 1.5 } }}>
        <Box className="brand-intro" sx={{ animation: 'brandEntrance 1.45s cubic-bezier(.22,1,.36,1) both',
          position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center',
          width: { xs: 138, sm: 160 }, height: { xs: 90, sm: 100 }, mixBlendMode: 'screen' }}>
          <Box component="img" src={logo} alt="Company logo" sx={{ width: '100%', height: '100%', objectFit: 'cover',
            objectPosition: 'center', filter: 'contrast(2)' }} />
        </Box>
        <Stack className="login-intro" spacing={2} sx={{ width: '100%', opacity: 0, animation: 'panelEntrance .65s .9s cubic-bezier(.22,1,.36,1) forwards' }}>
          <Box sx={{ textAlign: 'center', mb: 0.5 }}>
            <Typography variant="overline" sx={{ color: '#F28D90', fontWeight: 750, letterSpacing: '.16em', fontSize: 10 }}>OKR INTELLIGENT</Typography>
            <Typography component="h1" sx={{ fontFamily: '"DM Serif Text", Georgia, serif', fontSize: { xs: 28, sm: 34 }, lineHeight: 1.12, fontWeight: 400, letterSpacing: '-.025em', mt: .35 }}>Welcome back</Typography>
            <Typography variant="body2" sx={{ color: '#C4B4B6', mt: .8 }}>Sign in to your performance workspace.</Typography>
          </Box>
          <Paper variant="outlined" sx={{ p: { xs: 2.25, sm: 3 }, bgcolor: 'rgba(20,18,20,.92)', color: '#F8F5F5',
            borderColor: 'rgba(255,255,255,.12)', borderRadius: 2, boxShadow: '0 22px 70px rgba(0,0,0,.32)' }}>
            <Stack spacing={1.4}>
              <Box sx={{ mb: .5 }}>
                <Typography component="h2" variant="subtitle1" fontWeight={700}>Open the workspace</Typography>
                <Typography variant="caption" sx={{ color: '#BAAAAD' }}>Choose a demo account to explore its permissions.</Typography>
              </Box>
              {demoAccounts.map(account => (
                <Button key={account.id} variant="outlined" color="inherit" onClick={() => signIn(account)}
                  endIcon={<ArrowForward fontSize="small" />} sx={{
                    justifyContent: 'space-between', gap: 1, minHeight: 45, borderColor: 'rgba(255,255,255,.15)',
                    '&:hover': { borderColor: '#E2585C', bgcolor: 'rgba(226,40,46,.08)' },
                  }}>
                  <Box component="span" sx={{ flex: 1, textAlign: 'left' }}>{account.name}</Box>
                  <Chip component="span" label={account.role} size="small" variant="outlined" sx={{ color: '#F2C8C9', borderColor: 'rgba(226,88,92,.45)' }} />
                </Button>
              ))}
              <Divider sx={{ color: '#BAAAAD', fontSize: 12, '&::before, &::after': { borderColor: 'rgba(255,255,255,.12)' } }}>Or use a demo email</Divider>
              <Stack component="form" onSubmit={event => { event.preventDefault(); signIn(demoAccounts.find(account => account.email === email.trim().toLowerCase())); }} spacing={1.25}>
                <TextField type="email" required size="small" label="Demo email" value={email}
                  onChange={event => { setEmail(event.target.value); setError(''); }}
                  sx={{ '& .MuiInputBase-root': { color: '#FFF' }, '& .MuiInputLabel-root': { color: '#C4B4B6' },
                    '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,.2)' } }} />
                {error && <Alert severity="error">{error}</Alert>}
                <Button type="submit" variant="contained" endIcon={<ArrowForward />} sx={{ bgcolor: '#D62D34', color: '#fff',
                  '&:hover': { bgcolor: '#B91F26' } }}>Continue</Button>
              </Stack>
            </Stack>
          </Paper>
          <Typography variant="caption" sx={{ textAlign: 'center', color: '#9D8D90' }}>One workspace for meaningful progress.</Typography>
        </Stack>
      </Stack>
    </Box>
  );
}

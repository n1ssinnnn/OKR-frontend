import React, { useState } from 'react';
import {
  Alert, Avatar, Box, Button, FormControlLabel, Paper, Stack, Switch,
  TextField, ToggleButton, ToggleButtonGroup, Typography,
} from '@mui/material';
import DarkMode from '@mui/icons-material/DarkMode';
import LightMode from '@mui/icons-material/LightMode';
import { Page, PageHeader, PanelHeading } from '../workspace/design.jsx';

export default function SettingsPage({ currentUser, mode, onModeChange, weeklyReminder, onReminderChange, onSaveProfile }) {
  const [name, setName] = useState(currentUser?.name ?? '');
  const [saved, setSaved] = useState(false);

  function saveProfile(event) {
    event.preventDefault();
    if (!name.trim()) return;
    onSaveProfile(name.trim());
    setSaved(true);
  }

  return (
    <Page>
      <PageHeader eyebrow="Organization" title="Settings" description="Manage your profile and how this workspace looks." />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
        <Paper variant="outlined">
          <PanelHeading title="Profile" description="Your display name and account details." />
          <Stack component="form" onSubmit={saveProfile} spacing={2} sx={{ p: 2 }}>
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1.25 }}>
              <Avatar sx={{ bgcolor: 'action.selected', color: 'primary.main' }}>{currentUser?.name?.charAt(0) || 'U'}</Avatar>
              <Box>
                <Typography variant="body2" fontWeight={700}>{currentUser?.name}</Typography>
                <Typography variant="caption" color="text.secondary">{currentUser?.role} · {currentUser?.department}</Typography>
              </Box>
            </Stack>
            <TextField size="small" label="Display name" value={name} required onChange={event => { setName(event.target.value); setSaved(false); }} />
            <TextField size="small" label="Email" value={currentUser?.email ?? ''} slotProps={{ input: { readOnly: true } }} />
            <Button type="submit" variant="contained" disabled={!name.trim() || name.trim() === currentUser?.name} sx={{ alignSelf: 'flex-start' }}>Save profile</Button>
            {saved && <Alert severity="success" onClose={() => setSaved(false)}>Profile updated for this session.</Alert>}
          </Stack>
        </Paper>
        <Paper variant="outlined">
          <PanelHeading title="Workspace preferences" description="Changes apply immediately." />
          <Stack spacing={2} sx={{ p: 2 }}>
            <Box>
              <Typography variant="body2" fontWeight={650} sx={{ mb: 1 }}>Appearance</Typography>
              <ToggleButtonGroup size="small" value={mode} exclusive onChange={(_, next) => next && onModeChange(next)} aria-label="Appearance">
                <ToggleButton value="dark"><DarkMode fontSize="small" /> Dark</ToggleButton>
                <ToggleButton value="light"><LightMode fontSize="small" /> Light</ToggleButton>
              </ToggleButtonGroup>
            </Box>
            <FormControlLabel control={<Switch checked={weeklyReminder} onChange={event => onReminderChange(event.target.checked)} />}
              label="Show weekly check-in reminder on Overview" />
          </Stack>
        </Paper>
      </Box>
    </Page>
  );
}

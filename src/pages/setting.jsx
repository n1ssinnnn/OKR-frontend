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
  const [avatarUrl, setAvatarUrl] = useState(currentUser?.avatarUrl ?? '');
  const [error, setError] = useState('');
  const [reading, setReading] = useState(false);
  const [saved, setSaved] = useState(false);

  async function selectPicture(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError('Choose a JPG, PNG, or WebP image smaller than 2 MB.');
      return;
    }
    setReading(true);
    try {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Could not read this image.'));
        reader.readAsDataURL(file);
      });
      const image = new Image();
      await new Promise((resolve, reject) => {
        image.onload = resolve;
        image.onerror = () => reject(new Error('Choose a valid image file.'));
        image.src = data;
      });
      setAvatarUrl(data);
      setSaved(false);
    } catch (problem) {
      setError(problem.message || 'Could not read this image.');
    } finally {
      setReading(false);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (!name.trim() || reading) return;
    setError('');
    try {
      await onSaveProfile({ name: name.trim(), avatarUrl });
      setSaved(true);
    } catch {
      setError('Could not save your profile. Please try again.');
    }
  }

  return (
    <Page>
      <PageHeader eyebrow="Organization" title="Settings" description="Manage your profile and how this workspace looks." />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
        <Paper variant="outlined">
          <PanelHeading title="Profile" description="Your display name and account details." />
          <Stack component="form" onSubmit={saveProfile} spacing={2} sx={{ p: 2 }}>
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1.25 }}>
              <Avatar src={avatarUrl || undefined} sx={{ width: 56, height: 56, bgcolor: 'action.selected', color: 'primary.main' }}>{name?.charAt(0) || 'U'}</Avatar>
              <Box>
                <Typography variant="body2" fontWeight={700}>{currentUser?.name}</Typography>
                <Typography variant="caption" color="text.secondary">{currentUser?.role} · {currentUser?.department}</Typography>
              </Box>
            </Stack>
            <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
              <Button component="label" variant="outlined" size="small" disabled={reading}>
                {reading ? 'Reading image…' : 'Change picture'}
                <input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={selectPicture} />
              </Button>
              {avatarUrl && <Button size="small" disabled={reading} onClick={() => { setAvatarUrl(''); setSaved(false); setError(''); }}>Remove picture</Button>}
            </Stack>
            <Typography variant="caption" color="text.secondary">JPG, PNG or WebP · up to 2 MB</Typography>
            <TextField size="small" label="Display name" value={name} required onChange={event => { setName(event.target.value); setSaved(false); }} />
            <TextField size="small" label="Email" value={currentUser?.email ?? ''} slotProps={{ input: { readOnly: true } }} />
            <Button type="submit" variant="contained" disabled={reading || !name.trim() || (name.trim() === currentUser?.name && avatarUrl === (currentUser?.avatarUrl ?? ''))} sx={{ alignSelf: 'flex-start' }}>Save profile</Button>
            {error && <Alert severity="error">{error}</Alert>}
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

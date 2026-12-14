import React, { useState } from 'react';
import { Alert, Avatar, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, LinearProgress, Paper, Stack, TextField, Typography } from '@mui/material';
import EventNote from '@mui/icons-material/EventNote';
import { isOwner, krProgress, krSummary } from '../pages/module3.jsx';
import { getWeek } from '../pages/module5.jsx';
import { DeadlineBadge, Page, PageHeader, PanelHeading, StatusBadge, healthStatus, statusSurface } from './design.jsx';

function KeyResult({ result }) {
  const progress = krProgress(result);
  return (
    <Box sx={{ minWidth: 0 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline', gap: 1 }}>
        <Typography variant="body2" fontWeight={650} sx={{ overflowWrap: 'anywhere' }}>{result.title}</Typography>
        <Typography variant="body2" color="primary.main" fontWeight={750}>{Math.round(progress)}%</Typography>
      </Stack>
      <Typography component="div" variant="caption" color="text.secondary" sx={{ mb: 0.75 }}>{krSummary(result)}</Typography>
      <LinearProgress variant="determinate" value={progress} aria-label={result.title + ' progress'} sx={{ height: 5, borderRadius: 2 }} />
    </Box>
  );
}

function GoalCard({ item, openCheckIn, openDetails, addResult }) {
  const { objective, results, ownsObjective, checkedIn } = item;
  const needsCheckIn = openCheckIn && !checkedIn && objective.status !== 'Completed';
  return (
    <Paper component="article" variant="outlined" sx={theme => ({ p: { xs: 1.75, sm: 2.25 }, ...statusSurface(theme, healthStatus(objective.status, objective.dueDate, objective.progress)) })}>
      <Stack spacing={1.75}>
        <Box>
          <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.75, mb: 0.75 }}>
            <StatusBadge status={objective.status} dueDate={objective.dueDate} progress={objective.progress} />
            <DeadlineBadge dueDate={objective.dueDate} status={objective.status} />
            {ownsObjective && <Typography variant="caption" color="text.secondary">Objective owner</Typography>}
            {checkedIn && <Typography variant="caption" color="success.main">Checked in this week</Typography>}
          </Stack>
          <Typography component="h3" variant="subtitle1" fontWeight={750} sx={{ overflowWrap: 'anywhere' }}>{objective.title}</Typography>
        </Box>
        {results.length > 0 && (
          <Stack spacing={1.5} sx={{ borderTop: 1, borderColor: 'divider', pt: 1.5 }}>
            {results.map(result => <KeyResult key={result.id} result={result} />)}
          </Stack>
        )}
        <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
          {openCheckIn && <Button size="small" startIcon={<EventNote />} variant={needsCheckIn ? 'contained' : 'outlined'}
            aria-label={`${checkedIn ? 'Add another check-in' : 'Check in'} for ${objective.title}`}
            onClick={() => openCheckIn(objective)}>{checkedIn ? 'Add another check-in' : 'Check in'}</Button>}
          <Button size="small" aria-label={`View details for ${objective.title}`} onClick={() => openDetails(objective)}>View details</Button>
          {addResult && <Button size="small" onClick={() => addResult(objective)}>Add key result</Button>}
        </Stack>
      </Stack>
    </Paper>
  );
}

export default function MyPerformance({ user, objectives, checkIns, cycleName, navigate, onOpenCheckIn, onAddKeyResult }) {
  const [adding, setAdding] = useState(null);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('');
  const [error, setError] = useState('');
  const week = getWeek();
  const submitted = checkIns.filter(entry => isOwner(entry.submittedBy.id, user));
  const checkedInIds = new Set(submitted.filter(entry => entry.weekStart === week.date).map(entry => entry.objectiveId));
  const work = objectives.map(objective => ({
    objective,
    ownsObjective: isOwner(objective.ownerId, user),
    results: (objective.keyResults ?? []).filter(result => isOwner(result.ownerId ?? objective.ownerId, user)),
    checkedIn: checkedInIds.has(objective.id),
  })).filter(item => item.ownsObjective || item.results.length > 0);
  const workIds = new Set(work.map(item => item.objective.id));
  const history = submitted.filter(entry => workIds.has(entry.objectiveId))
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const results = work.flatMap(item => item.results);
  const average = results.length ? Math.round(results.reduce((sum, result) => sum + krProgress(result), 0) / results.length) : null;
  const due = work.filter(item => !item.checkedIn && item.objective.status !== 'Completed').length;
  const latestFeedback = history.flatMap(entry => (entry.feedback ?? []).map(feedback => ({ ...feedback, entry })))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  return (
    <Page sx={{ maxWidth: 960 }}>
      <PageHeader eyebrow={cycleName || 'Personal workspace'} title="My performance"
        actions={<Button size="small" variant="outlined" onClick={() => navigate('settings')}>Edit profile</Button>} />
      <Stack spacing={3}>
        <Paper variant="outlined" sx={{ p: { xs: 1.75, sm: 2.25 } }}>
          <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5 }}>
            <Avatar src={user.avatarUrl || undefined} sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 750 }}>{user.name?.charAt(0) || 'U'}</Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" fontWeight={750} sx={{ overflowWrap: 'anywhere' }}>{user.name}</Typography>
              <Typography variant="body2" color="text.secondary">{user.role} · {user.department}</Typography>
            </Box>
          </Stack>
        </Paper>

        <Stack component="section" spacing={1.25} aria-labelledby="my-work-heading">
          <Box>
            <Typography id="my-work-heading" component="h2" variant="h6" fontWeight={750}>My work</Typography>
            <Typography variant="body2" color="text.secondary">
              {results.length} key {results.length === 1 ? 'result' : 'results'}
              {average !== null && ` · ${average}% average progress`}
              {onOpenCheckIn && work.length > 0 && (due ? ` · ${due} check-in${due === 1 ? '' : 's'} due this week` : ' · Caught up this week')}
            </Typography>
          </Box>
          {work.map(item => <GoalCard key={item.objective.id} item={item} openCheckIn={onOpenCheckIn}
            openDetails={objective => navigate('objectives', objective)} addResult={onAddKeyResult ? objective => { setTitle(''); setTarget(''); setError(''); setAdding(objective); } : undefined} />)}
          {!work.length && <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">You have no assigned objectives or key results in this cycle.</Typography>
          </Paper>}
        </Stack>

        {latestFeedback && <Paper variant="outlined">
          <PanelHeading title="Latest feedback" description={latestFeedback.entry.objectiveTitle} />
          <Box sx={{ p: 2 }}>
            <Typography variant="body2" fontWeight={700}>{latestFeedback.author.name} · {new Date(latestFeedback.createdAt).toLocaleDateString()}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{latestFeedback.message}</Typography>
          </Box>
        </Paper>}

        <Paper variant="outlined">
          <PanelHeading title="My recent check-ins" />
          <Stack divider={<Divider />}>
            {history.slice(0, 5).map(entry => (
              <Stack key={entry.id} direction={{ xs: 'column', sm: 'row' }} sx={{ px: 2, py: 1.5, gap: 1, justifyContent: 'space-between' }}>
                <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                  <Typography variant="body2" fontWeight={650}>{entry.objectiveTitle}</Typography>
                  <Typography variant="caption" color="text.secondary">{new Date(entry.submittedAt).toLocaleDateString()}</Typography>
                  {entry.summary && <Typography variant="body2" sx={{ mt: 0.75 }}>{entry.summary}</Typography>}
                  {entry.blockers && <Typography variant="caption" component="div" color="warning.main" sx={{ mt: 0.5 }}>Blocker · {entry.blockers}</Typography>}
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ flexShrink: 0 }}>{entry.previousProgress}% → {entry.progress}%</Typography>
              </Stack>
            ))}
            {!history.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>Your check-ins will appear here after you submit an update.</Typography>}
          </Stack>
        </Paper>
      </Stack>
      {adding && <Dialog open fullWidth maxWidth="sm" onClose={() => setAdding(null)}>
        <Box component="form" onSubmit={event => {
          event.preventDefault();
          if (!title.trim() || target === '' || !Number.isFinite(Number(target)) || Number(target) <= 0) { setError('Enter a title and a target greater than zero.'); return; }
          try {
            onAddKeyResult(adding, { id: crypto.randomUUID(), title: title.trim(), ownerId: user.id, metricType: 'NUMERIC',
              startValue: 0, currentValue: 0, targetValue: Number(target), weight: 0, milestones: [] });
            setAdding(null);
          } catch (problem) { setError(problem.message); }
        }}>
          <DialogTitle>Add key result</DialogTitle>
          <DialogContent dividers><Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">{adding.title}</Typography>
            <TextField required label="Key result title" value={title} onChange={event => setTitle(event.target.value)} />
            <TextField required type="number" label="Target" value={target} onChange={event => setTarget(event.target.value)} slotProps={{ htmlInput: { min: 0.01, step: 'any' } }} />
            <Alert severity="info">New results start at 0% weight. A manager can adjust weights in the objective.</Alert>
            {error && <Alert severity="error">{error}</Alert>}
          </Stack></DialogContent>
          <DialogActions><Button onClick={() => setAdding(null)}>Cancel</Button><Button type="submit" variant="contained">Submit key result</Button></DialogActions>
        </Box>
      </Dialog>}
    </Page>
  );
}

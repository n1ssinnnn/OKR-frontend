import React from 'react';
import { Avatar, Box, Button, Chip, Divider, LinearProgress, Paper, Stack, Typography } from '@mui/material';
import ArrowForward from '@mui/icons-material/ArrowForward';
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined';
import EventNote from '@mui/icons-material/EventNote';
import FlagOutlined from '@mui/icons-material/FlagOutlined';
import ShowChart from '@mui/icons-material/ShowChart';
import { isOwner, krProgress, krSummary } from '../pages/module3.jsx';
import { getWeek } from '../pages/module5.jsx';
import { MetricStrip, Page, PageHeader, PanelHeading, StatusBadge } from './design.jsx';

export default function MyPerformance({ user, objectives, checkIns, cycleName, navigate, checkInsEnabled = true }) {
  const ownedObjectives = objectives.filter(objective => isOwner(objective.ownerId, user));
  const myResults = objectives.flatMap(objective => (objective.keyResults ?? [])
    .filter(result => isOwner(result.ownerId ?? objective.ownerId, user))
    .map(result => ({ objective, result, progress: krProgress(result) })));
  const workIds = new Set([...ownedObjectives.map(item => item.id), ...myResults.map(item => item.objective.id)]);
  const work = objectives.filter(objective => workIds.has(objective.id));
  const personalHistory = checkIns
    .filter(entry => workIds.has(entry.objectiveId) && isOwner(entry.submittedBy.id, user))
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const week = getWeek();
  const checkedIn = new Set(checkIns.filter(entry => entry.weekStart === week.date && workIds.has(entry.objectiveId)).map(entry => entry.objectiveId));
  const due = checkInsEnabled && work.find(objective => !checkedIn.has(objective.id) && objective.status !== 'Completed');
  const complete = myResults.filter(item => item.progress === 100).length;
  const average = myResults.length ? Math.round(myResults.reduce((total, item) => total + item.progress, 0) / myResults.length) : null;
  const latestFeedback = personalHistory.flatMap(entry => (entry.feedback ?? []).map(feedback => ({ ...feedback, entry })))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

  return (
    <Page>
      <PageHeader eyebrow={cycleName || 'Personal workspace'} title="My performance"
        description="Review your goals, key results, and recent progress in this cycle."
        actions={<Button variant="outlined" onClick={() => navigate('settings')}>Edit profile</Button>} />
      <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, mb: 2.5, bgcolor: 'background.paper' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ gap: 2, alignItems: { sm: 'center' }, justifyContent: 'space-between' }}>
          <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center', minWidth: 0 }}>
            <Avatar sx={{ width: 56, height: 56, flexShrink: 0, bgcolor: 'primary.main', color: 'primary.contrastText', fontWeight: 750 }}>
              {user.name?.charAt(0) || 'U'}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Typography component="h2" variant="h6" sx={{ fontWeight: 750, overflowWrap: 'anywhere' }}>{user.name}</Typography>
              <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75, alignItems: 'center', mt: 0.5 }}>
                <Chip size="small" variant="outlined" color="primary" label={user.role} />
                <Typography variant="body2" color="text.secondary">{user.department}</Typography>
              </Stack>
            </Box>
          </Stack>
          {due && <Button variant="contained" startIcon={<EventNote />} sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}
            onClick={() => navigate('check-ins', due)}>Start my check-in</Button>}
        </Stack>
      </Paper>
      <MetricStrip items={[
        { label: 'Objectives I own', value: ownedObjectives.length, Icon: FlagOutlined },
        { label: 'My key results', value: myResults.length, Icon: ShowChart },
        { label: 'Key results completed', value: complete, Icon: CheckCircleOutlined },
        { label: 'Average KR progress', value: average === null ? '—' : average + '%', Icon: ShowChart },
      ]} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.45fr) minmax(0, 1fr)' },
        gap: 2, alignItems: 'start' }}>
        <Paper variant="outlined">
          <PanelHeading title="My key results" description="Your current values, targets, and progress." />
          <Stack divider={<Divider />}>
            {myResults.map(({ objective, result, progress }) => (
              <Box key={objective.id + ':' + result.id} sx={{ px: 2, py: 1.75 }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1, mb: 0.75 }}>
                  <Box sx={{ minWidth: 0 }}>
              <Typography variant="body2" fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>{result.title}</Typography>
                    <Button size="small" onClick={() => navigate('objectives', objective)}
                      sx={{ p: 0, textAlign: 'left', justifyContent: 'flex-start', lineHeight: 1.35 }}>{objective.title}</Button>
                  </Box>
                  <Typography variant="body2" color="primary.main" fontWeight={750}>{Math.round(progress)}%</Typography>
                </Stack>
                <LinearProgress variant="determinate" value={progress} aria-label={result.title + ' progress'} sx={{ height: 5, borderRadius: 2 }} />
                <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.75 }}>{krSummary(result)}</Typography>
              </Box>
            ))}
            {!myResults.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>You have no assigned key results in this cycle.</Typography>}
          </Stack>
        </Paper>
        <Paper variant="outlined">
          <PanelHeading title="My objectives" description="Goals you own in this cycle." />
          <Stack divider={<Divider />}>
            {ownedObjectives.map(objective => (
              <Stack key={objective.id} sx={{ px: 2, py: 1.5, gap: 1 }}>
                <Button size="small" endIcon={<ArrowForward fontSize="small" />} onClick={() => navigate('objectives', objective)}
                  sx={{ p: 0, alignSelf: 'flex-start', textAlign: 'left', justifyContent: 'flex-start' }}>{objective.title}</Button>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                  <StatusBadge status={objective.status} />
                  <Typography variant="caption" color="text.secondary">{objective.progress}% complete</Typography>
                </Stack>
              </Stack>
            ))}
            {!ownedObjectives.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>You do not own an objective in this cycle.</Typography>}
          </Stack>
        </Paper>
        {latestFeedback && <Paper variant="outlined" sx={{ gridColumn: '1 / -1' }}>
          <PanelHeading title="Latest feedback" description={latestFeedback.entry.objectiveTitle} />
          <Box sx={{ p: 2 }}>
            <Typography variant="body2" fontWeight={700}>{latestFeedback.author.name} · {new Date(latestFeedback.createdAt).toLocaleDateString()}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{latestFeedback.message}</Typography>
          </Box>
        </Paper>}
        <Paper variant="outlined" sx={{ gridColumn: '1 / -1' }}>
          <PanelHeading title="My recent check-ins" description="Progress and blockers from updates you submitted." />
          <Stack divider={<Divider />}>
            {personalHistory.slice(0, 5).map(entry => (
              <Stack key={entry.id} direction={{ xs: 'column', sm: 'row' }} sx={{ px: 2, py: 1.5, gap: 1, justifyContent: 'space-between' }}>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={650}>{entry.objectiveTitle}</Typography>
                  <Typography variant="caption" color="text.secondary">{new Date(entry.submittedAt).toLocaleDateString()}</Typography>
                  {entry.summary && <Typography variant="body2" sx={{ mt: 0.75, overflowWrap: 'anywhere' }}>{entry.summary}</Typography>}
                  {entry.blockers && <Typography variant="caption" component="div" color="warning.main" sx={{ mt: 0.5 }}>Blocker · {entry.blockers}</Typography>}
                </Box>
                <Typography variant="body2" color="text.secondary">{entry.previousProgress}% → {entry.progress}%</Typography>
              </Stack>
            ))}
            {!personalHistory.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>Your check-ins will appear here after you submit an update.</Typography>}
          </Stack>
        </Paper>
      </Box>
    </Page>
  );
}

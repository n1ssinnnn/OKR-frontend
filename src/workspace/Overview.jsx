import React, { useState } from 'react';
import { Box, Button, Divider, LinearProgress, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import ArrowForward from '@mui/icons-material/ArrowForward';
import EventNote from '@mui/icons-material/EventNote';
import FlagOutlined from '@mui/icons-material/FlagOutlined';
import ShowChart from '@mui/icons-material/ShowChart';
import WarningAmber from '@mui/icons-material/WarningAmber';
import { canCheckIn, canViewCheckIn, getWeek } from '../pages/module5.jsx';
import { healthStatus, MetricStrip, Page, PageHeader, PanelHeading, StatusBadge, STATUS_COLORS } from './design.jsx';
import CycleInsights from './CycleInsights.jsx';
import { alpha } from '@mui/material/styles';

export default function Overview({ objectives, checkIns, user, cycleName, navigate, weeklyReminder, onOpenCheckIn }) {
  const [view, setView] = useState('weekly');
  const week = getWeek();
  const eligible = objectives.filter(item => canCheckIn(item, user));
  const objectiveMap = new Map(objectives.map(item => [item.id, item]));
  const visibleCheckIns = checkIns
    .filter(entry => objectiveMap.has(entry.objectiveId) && canViewCheckIn(entry, objectiveMap.get(entry.objectiveId), user))
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const checkedIn = new Set(visibleCheckIns.filter(entry => entry.weekStart === week.date &&
    (user.role !== 'Employee' || String(entry.submittedBy.id) === String(user.id))).map(entry => entry.objectiveId));
  const due = eligible.filter(item => !checkedIn.has(item.id) && item.status !== 'Completed');
  const needsAttention = eligible.filter(item => ['At Risk', 'Off Track'].includes(healthStatus(item.status, item.dueDate, item.progress)));
  const progress = objectives.length
    ? Math.round(objectives.reduce((total, item) => total + (Number(item.progress) || 0), 0) / objectives.length)
    : 0;
  const next = due[0];

  return (
    <Page className={view === 'insights' ? 'okr-report-page' : undefined}>
      <Box className="okr-print-hide">
      <PageHeader eyebrow={cycleName || 'Workspace'} title="Overview"
        description="See what’s moving, what needs attention, and what to review this week."
        actions={<Button variant="outlined" endIcon={<ArrowForward />} onClick={() => navigate('objectives')}>Browse objectives</Button>} />
      <Tabs aria-label="Overview views" value={view} onChange={(_, next) => setView(next)}
        sx={{ mb: 2.5, borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Weekly review" value="weekly" id="weekly-review-tab" aria-controls="overview-panel" />
        <Tab label="Insights & reports" value="insights" id="insights-tab" aria-controls="overview-panel" />
      </Tabs>
      </Box>
      <Box id="overview-panel" role="tabpanel" aria-labelledby={view === 'weekly' ? 'weekly-review-tab' : 'insights-tab'}>
      {view === 'insights' ? <CycleInsights objectives={objectives} cycleName={cycleName} navigate={navigate} /> : <>
      {weeklyReminder && <Paper variant="outlined" sx={theme => ({
        mb: 2.5, px: { xs: 2, sm: 3 }, py: 2.5,
        background: theme.palette.mode === 'dark'
          ? `linear-gradient(110deg, ${alpha(theme.palette.primary.main, .38)} 0%, ${alpha(theme.palette.primary.main, .13)} 38%, #19191B 78%)`
          : `linear-gradient(110deg, ${alpha(theme.palette.primary.main, .10)} 0%, #FFFFFF 100%)`,
      })}>
        <Stack direction={{ xs: 'column', md: 'row' }} sx={{ justifyContent: 'space-between', alignItems: { md: 'center' }, gap: 2 }}>
          <Stack direction="row" sx={{ gap: 1.75, alignItems: 'flex-start' }}>
            <Box sx={{ display: { xs: 'none', sm: 'grid' }, width: 44, height: 44, placeItems: 'center', bgcolor: 'action.selected', borderRadius: 1.5, color: 'primary.main', flexShrink: 0 }}>
              <EventNote />
            </Box>
            <Box>
              <Typography variant="overline" sx={{ color: 'primary.main', fontWeight: 600, letterSpacing: '.12em', fontSize: 10 }}>Weekly review · {week.label}</Typography>
              <Typography component="h2" sx={{ fontFamily: '"DM Serif Text", Georgia, serif', fontSize: 24, fontWeight: 400, letterSpacing: '-.015em', lineHeight: 1.3 }}>
                {due.length ? `${due.length} check-in${due.length === 1 ? '' : 's'} to complete` : 'You’re caught up for this week'}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.75, lineHeight: 1.6 }}>
                {next ? `Next up: ${next.title}` : 'Review your latest updates in the check-in history.'}
              </Typography>
            </Box>
          </Stack>
          <Button variant="contained" sx={{ alignSelf: { xs: 'flex-start', md: 'center' }, flexShrink: 0 }}
            endIcon={<ArrowForward />} onClick={() => next && onOpenCheckIn ? onOpenCheckIn(next) : navigate('check-ins', next)}>
            {next ? 'Start check-in' : 'Open check-ins'}
          </Button>
        </Stack>
      </Paper>}

      <MetricStrip items={[
        { label: 'Objectives', value: objectives.length, Icon: FlagOutlined, caption: 'View objectives →', onClick: () => navigate('objectives') },
        { label: 'Average progress', value: `${progress}%`, Icon: ShowChart, caption: 'View insights →', onClick: () => setView('insights') },
        { label: 'Needs attention', value: needsAttention.length, Icon: WarningAmber, color: 'warning.main', caption: 'View goals →', onClick: () => navigate('objectives', null, 'attention') },
        { label: 'Reviewed this week', value: eligible.filter(item => checkedIn.has(item.id)).length, Icon: EventNote, caption: 'View history →', onClick: () => navigate('check-ins', null, 'history') },
      ]} />

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.45fr) minmax(0, 1fr)' }, gap: 2 }}>
        <Paper variant="outlined">
          <PanelHeading title="Needs attention" description="Goals you can update that are at risk or off track."
            action={<Button size="small" endIcon={<ArrowForward />} onClick={() => navigate('objectives', null, 'attention')}>View all</Button>} />
          <Stack divider={<Divider />}>
            {needsAttention.slice(0, 5).map(item => (
              <Stack key={item.id} direction="row" sx={{ px: 2, py: 1.5, alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Box sx={{ flex: '1 1 180px', minWidth: 0 }}>
                  <Button endIcon={<ArrowForward fontSize="small" />} onClick={() => navigate('objectives', item)} sx={{ p: 0, textAlign: 'left', justifyContent: 'flex-start' }}>{item.title}</Button>
                  <Typography component="div" variant="caption" color="text.secondary">Owner: {item.ownerName} · Progress: {item.progress}%</Typography>
                </Box>
                <StatusBadge status={item.status} dueDate={item.dueDate} progress={item.progress} />
              </Stack>
            ))}
            {!needsAttention.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>No goals in your scope need attention this cycle.</Typography>}
          </Stack>
        </Paper>
        <Paper variant="outlined">
          <PanelHeading title="Cycle health" description="How objectives are distributed by status." />
          <Stack sx={{ p: 2, gap: 1.5 }}>
            {Object.entries(STATUS_COLORS).map(([status, color]) => {
              const count = objectives.filter(item => item.status === status).length;
              return (
                <Box key={status} component="button" type="button" onClick={() => navigate('objectives', null, status)}
                  aria-label={`View ${status} objectives, ${count}`}
                  sx={{ p: 0, border: 0, bgcolor: 'transparent', color: 'inherit', textAlign: 'left', width: '100%', cursor: 'pointer',
                    '&:hover': { opacity: 0.8 }, '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
                  <Stack direction="row" sx={{ justifyContent: 'space-between', mb: 0.5 }}>
                    <Typography variant="caption" color="text.secondary">{status}</Typography>
                    <Typography variant="caption" fontWeight={700}>{count}</Typography>
                  </Stack>
                  <LinearProgress aria-label={status + ' share of objectives'} variant="determinate" color={color}
                    value={objectives.length ? 100 * count / objectives.length : 0} sx={{ height: 5, borderRadius: 2 }} />
                </Box>
              );
            })}
          </Stack>
        </Paper>
        <Paper variant="outlined" sx={{ gridColumn: '1 / -1' }}>
          <PanelHeading title="Recent check-ins" description="Updates and blockers from this cycle."
            action={<Button size="small" endIcon={<ArrowForward />} onClick={() => navigate('check-ins', null, 'history')}>View history</Button>} />
          <Stack divider={<Divider />}>
            {visibleCheckIns.slice(0, 4).map(entry => (
              <Stack key={entry.id} direction={{ xs: 'column', sm: 'row' }} sx={{ px: 2, py: 1.5, gap: 1, justifyContent: 'space-between' }}>
                <Box sx={{ minWidth: 0 }}>
                  <Button size="small" endIcon={<ArrowForward fontSize="small" />} sx={{ p: 0, textAlign: 'left' }}
                    onClick={() => navigate('check-ins', objectiveMap.get(entry.objectiveId), 'history')}>{entry.objectiveTitle}</Button>
                  <Typography variant="caption" color="text.secondary">{entry.submittedBy.name} · {new Date(entry.submittedAt).toLocaleDateString()}</Typography>
                </Box>
                <Typography variant="body2" color="text.secondary">{entry.previousProgress}% → {entry.progress}%</Typography>
              </Stack>
            ))}
            {!visibleCheckIns.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>Saved check-ins will appear here.</Typography>}
          </Stack>
        </Paper>
      </Box>
      </>}
      </Box>
    </Page>
  );
}

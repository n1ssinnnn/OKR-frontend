import React, { useState } from 'react';
import { Box, Button, Divider, LinearProgress, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import DownloadOutlined from '@mui/icons-material/DownloadOutlined';
import PrintOutlined from '@mui/icons-material/PrintOutlined';
import { healthStatus, MetricStrip, PanelHeading, StatusBadge, STATUS_COLORS } from './design.jsx';

const average = items => items.length
  ? Math.round(items.reduce((total, item) => total + (Number(item.progress) || 0), 0) / items.length) : null;
const percent = value => value == null ? '—' : value + '%';
const dateLabel = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
const dateValue = input => new Date(input + 'T00:00:00Z');

function csvCell(value) {
  const raw = String(value ?? '');
  const safe = typeof value !== 'number' && /^[\s\u0000-\u001f]*[=+@-]/.test(raw) ? "'" + raw : raw;
  return '"' + safe.replace(/"/g, '""') + '"';
}

function downloadReport(objectives, cycleName) {
  const rows = [
    ['Cycle', 'Objective', 'Team', 'Owner', 'Status', 'Progress (%)', 'Key results', 'Due date'],
    ...objectives.map(goal => [cycleName, goal.title, goal.department, goal.ownerName, goal.status, goal.progress, goal.keyResults.length, goal.dueDate]),
  ];
  const blob = new Blob(['\uFEFF', rows.map(row => row.map(csvCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'okr-summary-' + (cycleName || 'cycle').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function CycleInsights({ objectives, cycleName, navigate }) {
  const [department, setDepartment] = useState('');
  const [owner, setOwner] = useState('');
  const [status, setStatus] = useState('');
  const departments = [...new Set(objectives.map(item => item.department).filter(Boolean))].sort();
  const people = [...new Set(objectives.map(item => item.ownerName).filter(Boolean))].sort();
  const matching = objectives.filter(goal => (!department || goal.department === department) &&
    (!owner || goal.ownerName === owner) && (!status || goal.status === status));
  const teams = departments.filter(name => name !== 'Company').map(name => {
    const goals = matching.filter(goal => goal.department === name);
    return { name, count: goals.length, progress: average(goals) };
  }).filter(team => team.count).sort((a, b) => b.progress - a.progress || a.name.localeCompare(b.name));
  const day = new Date();
  const today = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate());
  const deadlines = matching.filter(goal => goal.dueDate && goal.status !== 'Completed')
    .map(goal => ({ goal, days: Math.round((dateValue(goal.dueDate).valueOf() - today) / 86400000) }))
    .filter(({ days }) => days <= 14)
    .sort((a, b) => a.days - b.days);
  const filters = [
    ['Team', department, setDepartment, departments],
    ['Owner', owner, setOwner, people],
    ['Status', status, setStatus, Object.keys(STATUS_COLORS)],
  ];

  return (
    <Stack spacing={2} className="okr-report">
      <PanelHeading title={(cycleName || 'Cycle') + ' insights'} description="Filter goals, compare teams, and review deadlines."
        action={<Stack direction="row" className="okr-print-hide" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
          <Button size="small" startIcon={<DownloadOutlined />} disabled={!matching.length}
            onClick={() => downloadReport(matching, cycleName)}>Export CSV</Button>
          <Button size="small" startIcon={<PrintOutlined />} onClick={() => window.print()}>Print / Save PDF</Button>
        </Stack>} />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} className="okr-print-hide">
        {filters.map(([label, value, update, options]) => (
          <TextField key={label} select fullWidth size="small" label={label} value={value} onChange={event => update(event.target.value)}>
            <MenuItem value="">All</MenuItem>
            {options.map(item => <MenuItem value={item} key={item}>{item}</MenuItem>)}
          </TextField>
        ))}
      </Stack>
      {(department || owner || status) && <Typography variant="caption" color="text.secondary">
        Filtered by {[department, owner, status].filter(Boolean).join(' · ')}
      </Typography>}
      <MetricStrip items={[
        { label: 'Objectives', value: matching.length },
        { label: 'Key results', value: matching.reduce((sum, goal) => sum + goal.keyResults.length, 0) },
        { label: 'Average progress', value: percent(average(matching)) },
        { label: 'Completed', value: matching.filter(goal => goal.status === 'Completed').length },
      ]} />
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 2, alignItems: 'start' }}>
        <Paper variant="outlined">
          <PanelHeading title="Team progress" description="Teams ranked by average objective progress." />
          <Stack divider={<Divider />}>
            {teams.map(team => <Box key={team.name} sx={{ p: 1.75 }}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
                <Typography variant="body2" fontWeight={650}>{team.name}</Typography>
                <Typography variant="body2" fontWeight={700}>{percent(team.progress)}</Typography>
              </Stack>
              <LinearProgress aria-label={team.name + ' average objective progress'} variant="determinate" value={team.progress} sx={{ mt: 0.75, height: 4, borderRadius: 2 }} />
              <Typography variant="caption" color="text.secondary">{team.count} {team.count === 1 ? 'objective' : 'objectives'}</Typography>
            </Box>)}
            {!teams.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>No team goals match these filters.</Typography>}
          </Stack>
        </Paper>
        <Paper variant="outlined">
          <PanelHeading title="Deadlines" description="Overdue goals and deadlines within the next 14 days." />
          <Stack divider={<Divider />}>
            {deadlines.map(({ goal, days }) => <Box key={goal.id} sx={{ p: 1.75 }}>
              <Button color="inherit" size="small" onClick={() => navigate('objectives', goal)} sx={{ p: 0, textAlign: 'left' }}>{goal.title}</Button>
              <Typography component="div" variant="caption" color={days < 0 ? 'error.main' : 'text.secondary'}>
                {dateLabel.format(dateValue(goal.dueDate))} · {days < 0 ? Math.abs(days) + ' days overdue' : days === 0 ? 'Due today' : 'Due in ' + days + ' days'}
              </Typography>
            </Box>)}
            {!deadlines.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>No upcoming or overdue deadlines in this view.</Typography>}
          </Stack>
        </Paper>
      </Box>
      <Paper variant="outlined">
        <PanelHeading title="Goal summary" description="The objectives included in this report." />
        <Stack divider={<Divider />}>
          {matching.map(goal => <Stack key={goal.id} direction="row" sx={{ px: 2, py: 1.25, gap: 1, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <Box>
              <Button size="small" color="inherit" sx={{ p: 0, textAlign: 'left' }} onClick={() => navigate('objectives', goal)}>{goal.title}</Button>
              <Typography component="div" variant="caption" color="text.secondary">Owner: {goal.ownerName} · Department: {goal.department}</Typography>
            </Box>
            <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
              <Typography variant="body2" fontWeight={700}>{goal.progress}%</Typography>
              <StatusBadge status={goal.status} dueDate={goal.dueDate} progress={goal.progress} />
            </Stack>
          </Stack>)}
          {!matching.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>No objectives match these filters.</Typography>}
        </Stack>
      </Paper>
    </Stack>
  );
}

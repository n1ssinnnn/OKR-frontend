import React, { useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle,
  MenuItem, Paper, Stack, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, TextField, Typography,
} from '@mui/material';
import Add from '@mui/icons-material/Add';
import ArrowForward from '@mui/icons-material/ArrowForward';
import CalendarMonthOutlined from '@mui/icons-material/CalendarMonthOutlined';
import { PageHeader, PanelHeading } from '../workspace/design.jsx';
import { canManageCycles, cycleIsWritable, NEXT_STATUS } from '../workspace/cycles.js';

const statuses = { Draft: 'default', Active: 'success', Closed: 'info', Archived: 'default' };
const actionLabels = { Active: 'Activate', Closed: 'Close', Archived: 'Archive' };
const stages = Object.keys(statuses);
const periods = [
  ['Q1', 'Quarterly', 1, 3], ['Q2', 'Quarterly', 4, 6], ['Q3', 'Quarterly', 7, 9], ['Q4', 'Quarterly', 10, 12],
];
const formatDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const displayDate = value => formatDate.format(new Date(value + 'T00:00:00Z'));
const pad = number => String(number).padStart(2, '0');

function preset(name, year) {
  const [, type, start, end] = periods.find(period => period[0] === name);
  return {
    type, name: name === 'Year' ? String(year) : name + ' ' + year,
    startDate: year + '-' + pad(start) + '-01',
    endDate: year + '-' + pad(end) + '-' + new Date(Date.UTC(year, end, 0)).getUTCDate(),
  };
}

function Status({ cycle }) {
  return <Chip size="small" variant="outlined" label={cycle.status} color={statuses[cycle.status]} />;
}

function CycleForm({ initial, cycles, onCancel, onSave }) {
  const year = new Date().getFullYear();
  const [form, setForm] = useState(initial ?? { ...preset('Q1', year + 1), status: 'Draft' });
  const [error, setError] = useState('');
  const field = name => ({
    value: form[name], onChange: event => setForm(previous => ({ ...previous, [name]: event.target.value })),
  });

  function submit(event) {
    event.preventDefault();
    const name = form.name.trim();
    if (!name || !form.startDate || !form.endDate || form.startDate > form.endDate) {
      setError('Enter a name and an end date on or after the start date.');
      return;
    }
    const validQuarter = periods.some(([quarter]) => { const expected = preset(quarter, Number(form.startDate.slice(0, 4))); return form.type === 'Quarterly' && form.startDate === expected.startDate && form.endDate === expected.endDate; });
    if (!validQuarter) { setError('Use an exact calendar quarter: Jan–Mar, Apr–Jun, Jul–Sep, or Oct–Dec.'); return; }
    if (cycles.some(item => item.id !== initial?.id && (item.name.toLowerCase() === name.toLowerCase() || (item.startDate === form.startDate && item.endDate === form.endDate)))) {
      setError('A cycle already uses that name.');
      return;
    }
    onSave({ ...form, name, id: initial?.id ?? crypto.randomUUID() });
  }

  return (
    <Dialog open onClose={onCancel} fullWidth maxWidth="xs">
      <Box component="form" onSubmit={submit}>
        <DialogTitle>{initial ? 'Edit cycle' : 'Create a cycle'}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {!initial && <TextField select label="Start from a period" defaultValue="Q1"
              onChange={event => setForm(previous => ({ ...previous, ...preset(event.target.value, Number(previous.startDate.slice(0, 4)) || year + 1) }))}>
              {periods.map(([name, type]) => <MenuItem value={name} key={name}>{name} · {type}</MenuItem>)}
            </TextField>}
            <TextField required label="Cycle name" {...field('name')} />
            <TextField select label="Cycle type" {...field('type')}>
              {['Quarterly'].map(type => <MenuItem key={type} value={type}>{type}</MenuItem>)}
            </TextField>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField required fullWidth type="date" label="Start date" slotProps={{ inputLabel: { shrink: true } }} {...field('startDate')} />
              <TextField required fullWidth type="date" label="End date" slotProps={{ inputLabel: { shrink: true } }} {...field('endDate')} />
            </Stack>
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onCancel}>Cancel</Button>
          <Button type="submit" variant="contained">{initial ? 'Save cycle' : 'Create draft'}</Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

function Compare({ cycles, objectives, cycleId, onOpen }) {
  const [leftId, setLeftId] = useState(cycleId);
  const [rightId, setRightId] = useState(() => cycles.find(item => item.id !== cycleId)?.id ?? '');
  const left = cycles.find(item => item.id === leftId);
  const right = cycles.find(item => item.id === rightId);
  const [a, b] = [left, right].map(cycle => objectives.filter(goal => goal.cycleId === cycle?.id));
  const average = goals => goals.length ? Math.round(goals.reduce((sum, goal) => sum + goal.progress, 0) / goals.length) : null;
  const count = (goals, status) => goals.filter(goal => goal.status === status).length;
  const rows = [
    ['Objectives', a.length, b.length],
    ['Key results', a.reduce((sum, goal) => sum + goal.keyResults.length, 0), b.reduce((sum, goal) => sum + goal.keyResults.length, 0)],
    ['Average progress', average(a), average(b), '%'],
    ...['Completed', 'On Track', 'At Risk', 'Off Track'].map(status => [status, count(a, status), count(b, status)]),
  ];

  return (
    <Paper variant="outlined" sx={{ minWidth: 0 }}>
      <PanelHeading title="Compare cycles" description="Compare progress and status across two periods." />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ p: 2 }}>
        {[['Baseline cycle', leftId, setLeftId, rightId], ['Comparison cycle', rightId, setRightId, leftId]].map(([label, value, update, other]) => (
          <TextField key={label} select fullWidth size="small" label={label} value={value} onChange={event => update(event.target.value)}>
            {cycles.map(cycle => <MenuItem key={cycle.id} value={cycle.id} disabled={cycle.id === other}>{cycle.name}</MenuItem>)}
          </TextField>
        ))}
      </Stack>
      {left && right ? <>
        <TableContainer>
          <Table size="small" aria-label="Cycle comparison">
            <TableHead><TableRow><TableCell>Measure</TableCell><TableCell align="right">{left.name}</TableCell><TableCell align="right">{right.name}</TableCell><TableCell align="right">Change</TableCell></TableRow></TableHead>
            <TableBody>
              {rows.map(([label, first, second, unit = '']) => {
                const delta = first == null || second == null ? null : second - first;
                return <TableRow key={label}>
                  <TableCell component="th" scope="row">{label}</TableCell>
                  <TableCell align="right">{first == null ? '—' : first + unit}</TableCell>
                  <TableCell align="right">{second == null ? '—' : second + unit}</TableCell>
                  <TableCell align="right">{delta == null ? '—' : (delta > 0 ? '+' : '') + delta + (unit ? ' pp' : '')}</TableCell>
                </TableRow>;
              })}
            </TableBody>
          </Table>
        </TableContainer>
        <Typography component="p" variant="caption" color="text.secondary" sx={{ p: 2 }}>
          Change is comparison minus baseline. Progress is the average across objectives; pp means percentage points.
        </Typography>
        <Stack direction="row" sx={{ px: 2, pb: 2, gap: 1, flexWrap: 'wrap' }}>
          <Button size="small" onClick={() => onOpen(left.id)}>View {left.name} goals</Button>
          <Button size="small" onClick={() => onOpen(right.id)}>View {right.name} goals</Button>
        </Stack>
      </> : <Typography variant="body2" color="text.secondary" sx={{ px: 2, pb: 2 }}>Create two cycles to compare them here.</Typography>}
    </Paper>
  );
}

export default function OKRCycles({ currentUser, cycles, objectives, cycleId, onChange, onOpen }) {
  const [form, setForm] = useState(null);
  const [transition, setTransition] = useState(null);
  const [notice, setNotice] = useState('');
  const mayManage = canManageCycles(currentUser) && Boolean(onChange);
  const next = transition && NEXT_STATUS[transition.status];

  function save(cycle) {
    if (!mayManage) return;
    const exists = cycles.some(item => item.id === cycle.id);
    onChange(exists ? cycles.map(item => item.id === cycle.id ? cycle : item) : [...cycles, cycle]);
    setNotice(exists ? cycle.name + ' updated.' : cycle.name + ' created as a draft.');
    setForm(null);
  }

  return (
    <Box sx={{ pt: 2.75 }}>
      <PageHeader compact title="Cycles" description="Set review periods, manage their lifecycle, and compare outcomes."
        actions={mayManage && <Button variant="contained" startIcon={<Add />} onClick={() => setForm({})}>New cycle</Button>} />
      <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap', mb: 2 }}>
        {stages.map((status, index) => <React.Fragment key={status}>
          {index > 0 && <ArrowForward aria-hidden="true" sx={{ fontSize: 14, color: 'text.secondary' }} />}
          <Chip size="small" label={status} variant="outlined" color={statuses[status]} />
        </React.Fragment>)}
      </Stack>
      {notice && <Alert severity="success" sx={{ mb: 2 }} onClose={() => setNotice('')}>{notice}</Alert>}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 2, alignItems: 'start' }}>
        <Paper variant="outlined">
          <PanelHeading title="Review periods" description="Closed and archived goals stay available to review." />
          <Stack divider={<Box sx={{ borderTop: 1, borderColor: 'divider' }} />}>
            {[...cycles].sort((a, b) => b.startDate.localeCompare(a.startDate)).map(cycle => (
              <Stack key={cycle.id} spacing={1} sx={{ p: 2, bgcolor: cycle.id === cycleId ? 'action.hover' : 'transparent' }}>
                <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                  <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}>
                    <CalendarMonthOutlined fontSize="small" color="primary" />
                    <Typography variant="subtitle2" fontWeight={700}>{cycle.name}</Typography>
                  </Stack>
                  <Status cycle={cycle} />
                </Stack>
                <Typography variant="body2" color="text.secondary">{cycle.type} · {displayDate(cycle.startDate)} – {displayDate(cycle.endDate)}</Typography>
                <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap' }}>
                  <Button size="small" endIcon={<ArrowForward />} onClick={() => onOpen(cycle.id)}>View goals</Button>
                  {mayManage && cycleIsWritable(cycle) && <Button size="small" color="inherit" onClick={() => setForm({ cycle })}>Edit dates</Button>}
                  {mayManage && NEXT_STATUS[cycle.status] && <Button size="small" color="inherit" onClick={() => setTransition(cycle)}>{actionLabels[NEXT_STATUS[cycle.status]]} cycle</Button>}
                </Stack>
              </Stack>
            ))}
          </Stack>
        </Paper>
        <Compare cycles={cycles} objectives={objectives} cycleId={cycleId} onOpen={onOpen} />
      </Box>
      {form && <CycleForm initial={form.cycle} cycles={cycles} onCancel={() => setForm(null)} onSave={save} />}
      {transition && next && <Dialog open onClose={() => setTransition(null)} fullWidth maxWidth="xs">
        <DialogTitle>{actionLabels[next]} {transition.name}?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary">
            {next === 'Active' ? 'Employees can begin submitting weekly check-ins.' : next === 'Closed'
              ? 'Objectives and check-in history remain visible. Closing locks new edits and updates.'
              : 'This cycle stays available for historical comparison and remains read-only.'}
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setTransition(null)}>Cancel</Button>
          <Button variant="contained" onClick={() => { save({ ...transition, status: next }); setTransition(null); }}>{actionLabels[next]} cycle</Button>
        </DialogActions>
      </Dialog>}
    </Box>
  );
}

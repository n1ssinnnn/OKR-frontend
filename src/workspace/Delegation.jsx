import React, { useState } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, LinearProgress, MenuItem, Paper, Stack, Tab, Tabs, TextField, Typography,
} from '@mui/material';
import Add from '@mui/icons-material/Add';
import ArrowForward from '@mui/icons-material/ArrowForward';
import { INITIAL_OBJECTIVES, OKR_OWNERS, OKR_CYCLES } from '../pages/module3.jsx';
import { Page, PageHeader, PanelHeading, SearchField, StatusBadge } from './design.jsx';
import { cycleForDueDate, cycleIsWritable } from './cycles.js';

// Demo assignment details are matched to the existing objective IDs.
const assignmentDetails = {
  o1: { assignedBy: 'Dr. Arisara (Advisor)', startDate: '2026-01-01', dueDate: '2026-06-30' },
  o2: { assignedBy: 'Dr. Arisara (Advisor)', startDate: '2026-02-01', dueDate: '2026-09-30', comments: [
    { id: 'delegation-c1', author: 'Dr. Arisara (Advisor)', text: 'Please sync with AI Media Artist to finalize campaign assets.', timestamp: 'Earlier update' },
  ] },
  o3: { assignedBy: 'Dr. Arisara (Advisor)', startDate: '2026-01-15', dueDate: '2026-06-30' },
  o4: { assignedBy: 'Lead Engineer Team', startDate: '2026-03-01', dueDate: '2026-06-30' },
  o5: { assignedBy: 'Campaign Director Team', startDate: '2026-03-15', dueDate: '2026-09-30' },
};

export function withDemoDelegation(objectives) {
  return objectives.map(objective => {
    const details = assignmentDetails[objective.id];
    return details ? { ...details, ...objective, comments: [...(details.comments ?? []), ...(objective.comments ?? [])] } : objective;
  });
}

function localDate(daysFromToday = 0) {
  const now = new Date();
  now.setDate(now.getDate() + daysFromToday);
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(value => String(value).padStart(2, '0')).join('-');
}

function displayDate(value) {
  return new Date(value + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function AssignmentRow({ objective, onOpenObjective }) {
  return (
    <Stack direction={{ xs: 'column', sm: 'row' }} sx={{ px: 2, py: 1.5, gap: 1, alignItems: { sm: 'center' } }}>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" fontWeight={700}>{objective.title}</Typography>
        <Typography variant="caption" color="text.secondary">
          Owner: {objective.ownerName} · Department: {objective.department}
          {objective.dueDate ? ' · Due ' + displayDate(objective.dueDate) : ''}
        </Typography>
      </Box>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="body2" fontWeight={700}>{objective.progress}%</Typography>
        <StatusBadge status={objective.status} dueDate={objective.dueDate} progress={objective.progress} />
        {onOpenObjective && <Button size="small" endIcon={<ArrowForward />} onClick={() => onOpenObjective(objective)}>Open goal</Button>}
      </Stack>
    </Stack>
  );
}

function Timeline({ objectives, onOpenObjective }) {
  const scheduled = objectives.filter(item => item.startDate && item.dueDate);
  if (!scheduled.length) return <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>No scheduled assignments match your filters.</Typography>;
  const date = value => Date.parse(value);
  const start = Math.min(...scheduled.map(item => date(item.startDate)));
  const end = Math.max(...scheduled.map(item => date(item.dueDate)));
  const duration = Math.max(end - start, 86400000);
  return (
    <Paper variant="outlined">
      <PanelHeading title="Assignment timeline" description={displayDate(new Date(start).toISOString().slice(0, 10)) + ' – ' + displayDate(new Date(end).toISOString().slice(0, 10))} />
      <Stack divider={<Divider />}>
        {scheduled.map(item => {
          const left = 100 * (date(item.startDate) - start) / duration;
          const width = 100 * (date(item.dueDate) - date(item.startDate)) / duration;
          return (
            <Stack key={item.id} direction={{ xs: 'column', md: 'row' }} sx={{ gap: 1.5, alignItems: { md: 'center' }, p: 2 }}>
              <Box sx={{ flexBasis: { md: 250 }, minWidth: 0 }}>
                {onOpenObjective
                  ? <Button onClick={() => onOpenObjective(item)} sx={{ p: 0, textAlign: 'left', justifyContent: 'flex-start' }}>{item.title}</Button>
                  : <Typography variant="body2" fontWeight={650}>{item.title}</Typography>}
                <Typography component="div" variant="caption" color="text.secondary">{displayDate(item.startDate)} – {displayDate(item.dueDate)}</Typography>
              </Box>
              <Box sx={{ flex: 1, minHeight: 18, bgcolor: 'action.hover', borderRadius: 1, position: 'relative' }}>
                <LinearProgress aria-label={item.title + ' progress'} variant="determinate" value={item.progress}
                  sx={{ position: 'absolute', top: 4, left: left + '%', width: Math.min(Math.max(width, 1), Math.max(100 - left, 1)) + '%', height: 10, borderRadius: 1 }} />
              </Box>
              <Typography variant="caption" sx={{ minWidth: 30 }}>{item.progress}%</Typography>
            </Stack>
          );
        })}
      </Stack>
    </Paper>
  );
}

function AssignmentDialog({ assignees, currentUser, cycles, onSave, onClose }) {
  const [form, setForm] = useState(() => ({
    title: '', description: '', ownerId: assignees[0]?.id ?? '', startDate: localDate(), dueDate: localDate(7),
  }));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function field(name) {
    return { value: form[name], onChange: event => setForm(previous => ({ ...previous, [name]: event.target.value })) };
  }

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const owner = assignees.find(item => String(item.id) === String(form.ownerId));
    if (!owner || !form.title.trim() || !form.startDate || !form.dueDate || form.dueDate < form.startDate) {
      setError('Enter a title and owner, then choose a due date on or after the start date.');
      return;
    }
    const targetCycle = cycleForDueDate(cycles, form.dueDate);
    if (!cycleIsWritable(targetCycle)) {
      setError('Choose a due date with a matching draft or active quarterly cycle. An executive can create the cycle under Goals → Cycles.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        id: crypto.randomUUID(),
        title: form.title.trim(),
        description: form.description.trim(),
        cycleId: targetCycle.id,
        level: owner.level,
        ownerId: owner.id,
        ownerName: owner.name,
        department: owner.department,
        parentId: null,
        assignedBy: currentUser.name,
        startDate: form.startDate,
        dueDate: form.dueDate,
        progress: 0,
        status: 'On Track',
        keyResults: [],
        comments: [],
        notes: '',
        attachments: [],
        references: [],
      });
      onClose();
    } catch {
      setError('The assignment could not be saved. Your draft is still here.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open fullWidth maxWidth="sm" onClose={saving ? undefined : onClose}>
      <Box component="form" onSubmit={submit}>
        <DialogTitle>Assign objective</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <TextField required label="Objective title" {...field('title')} />
            <TextField label="Description" multiline minRows={2} {...field('description')} />
            <TextField select required label="Owner" {...field('ownerId')}>
              {assignees.map(item => <MenuItem key={item.id} value={item.id}>{item.name} · {item.department}</MenuItem>)}
            </TextField>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField required fullWidth type="date" label="Start date" {...field('startDate')} slotProps={{ inputLabel: { shrink: true } }} />
              <TextField required fullWidth type="date" label="Due date" {...field('dueDate')} slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: form.startDate } }} />
            </Stack>
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={saving}>{saving ? 'Saving…' : 'Assign objective'}</Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

export default function Delegation({ currentUser, objectives, people, cycles = OKR_CYCLES, cycleId = OKR_CYCLES[0]?.id, onObjectivesChange, onOpenObjective, embedded = false }) {
  const [localObjectives, setLocalObjectives] = useState(() => withDemoDelegation(INITIAL_OBJECTIVES));
  const [view, setView] = useState('list');
  const [search, setSearch] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [notice, setNotice] = useState('');
  const all = objectives ?? localObjectives;
  const writable = !objectives || typeof onObjectivesChange === 'function';
  const isExecutive = ['Admin', 'Executive'].includes(currentUser?.role);
  const isLead = ['Manager', 'Team Lead'].includes(currentUser?.role);
  const owners = people?.map(person => ({ ...person, level: ['Executive', 'Admin'].includes(person.role)
    ? 'Company' : ['Manager', 'Team Lead'].includes(person.role) ? 'Team' : 'Individual' })) ?? OKR_OWNERS;
  const assignees = owners.filter(owner => owner.level !== 'Company' && (isExecutive ||
    (isLead && owner.level === 'Individual' && owner.department === currentUser.department)));
  const query = search.trim().toLowerCase();
  const assignments = all.filter(item => item.cycleId === cycleId && item.assignedBy &&
    [item.title, item.ownerName, item.department, item.assignedBy].join(' ').toLowerCase().includes(query));
  const groups = new Map();
  const teams = new Map();
  for (const item of assignments) {
    if (!groups.has(item.assignedBy)) groups.set(item.assignedBy, []);
    groups.get(item.assignedBy).push(item);
    const department = item.department?.trim() || 'Unassigned team';
    if (!teams.has(department)) teams.set(department, []);
    teams.get(department).push(item);
  }

  async function saveAssignment(objective) {
    const next = [objective, ...all];
    if (onObjectivesChange) await onObjectivesChange(next);
    else setLocalObjectives(next);
    setNotice('Objective assigned to its deadline quarter. Select that cycle to see it and add key results.');
    setSearch('');
    setView('list');
  }

  return (
    <Page sx={embedded ? { px: 0, py: 2.5 } : undefined}>
      <PageHeader compact={embedded} eyebrow="Plan" title="Delegation" description="Review owners, deadlines, and assignments for this cycle."
        actions={writable && assignees.length > 0 && <Button variant="contained" startIcon={<Add />} onClick={() => setAssigning(true)}>Assign objective</Button>} />
      {notice && <Alert severity="success" onClose={() => setNotice('')} sx={{ mb: 2 }}>{notice}</Alert>}
      <Stack spacing={1.75}>
        <SearchField label="Search assignments or people" value={search} onChange={setSearch} />
        <Tabs value={view} onChange={(_, next) => setView(next)} aria-label="Assignment views" variant="scrollable" sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tab label="Assignments" value="list" />
          <Tab label="Timeline" value="timeline" />
          <Tab label="By assigner" value="groups" />
        </Tabs>
        {view === 'timeline' ? <Timeline objectives={assignments} onOpenObjective={onOpenObjective} /> :
          view === 'groups' && groups.size ? Array.from(groups, ([assigner, items]) => (
            <Paper variant="outlined" key={assigner}>
              <PanelHeading title={assigner} description={items.length + ' assigned objectives'} />
              <Stack divider={<Divider />}>{items.map(item => <AssignmentRow key={item.id} objective={item} onOpenObjective={onOpenObjective} />)}</Stack>
            </Paper>
          )) : view === 'list' && teams.size ? (
            <>
              <Typography variant="body2" color="text.secondary">
                {assignments.length} {assignments.length === 1 ? 'objective' : 'objectives'} · {teams.size} {teams.size === 1 ? 'team' : 'teams'}
              </Typography>
              {[...teams.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([team, items]) => (
                <Paper variant="outlined" key={team} sx={{ overflow: 'hidden' }}>
                  <PanelHeading title={team} description={items.length + (items.length === 1 ? ' assigned objective' : ' assigned objectives')} />
                  <Stack divider={<Divider />}>
                    {items.map(item => <AssignmentRow key={item.id} objective={item} onOpenObjective={onOpenObjective} />)}
                  </Stack>
                </Paper>
              ))}
            </>
          ) : (
            <Paper variant="outlined">
              <PanelHeading title="Assigned objectives" description={assignments.length + ' matching objectives'} />
              <Stack divider={<Divider />}>
                {assignments.map(item => <AssignmentRow key={item.id} objective={item} onOpenObjective={onOpenObjective} />)}
                {!assignments.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>No assignments match your filters.</Typography>}
              </Stack>
            </Paper>
          )}
      </Stack>
      {assigning && <AssignmentDialog assignees={assignees} currentUser={currentUser} cycles={cycles} onSave={saveAssignment} onClose={() => setAssigning(false)} />}
    </Page>
  );
}


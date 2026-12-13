import React, { useRef, useState } from 'react';
import {
  Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent,
  DialogTitle, Divider, FormControlLabel, LinearProgress,
  MenuItem, Paper, Stack, Tab, Tabs, TextField, Typography,
} from '@mui/material';
import EventNote from '@mui/icons-material/EventNote';
import { DeadlineBadge, MetricStrip, Page, PageHeader, SearchField, StatusBadge, STATUS_COLORS } from '../workspace/design.jsx';
import {
  canEdit, canUpdateKR, isOwner, krProgress, normalizeObjective,
} from './module3.jsx';

const statuses = Object.entries(STATUS_COLORS).map(([label, color]) => ({ label, color }));
const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
const fullDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

export function getWeek() {
  const monday = new Date();
  monday.setHours(12, 0, 0, 0);
  monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  const date = [monday.getFullYear(), monday.getMonth() + 1, monday.getDate()]
    .map(part => String(part).padStart(2, '0'))
    .join('-');
  return { date, label: shortDate.format(monday) + ' – ' + shortDate.format(sunday) };
}

export function canCheckIn(objective, user) {
  return canEdit(objective, user) || isOwner(objective.ownerId, user) ||
    (objective.keyResults ?? []).some(result => isOwner(result.ownerId, user));
}

function canReview(entry, objective, user) {
  return canEdit(objective ?? entry, user);
}

export function canViewCheckIn(entry, objective, user) {
  return canReview(entry, objective, user) || isOwner(entry.submittedBy.id, user) ||
    Boolean(objective && canCheckIn(objective, user));
}

function describeValue(result) {
  if (result.metricType === 'BOOLEAN') {
    return Number(result.currentValue) === 1 ? 'Achieved' : 'Not achieved';
  }
  if (result.metricType === 'MILESTONE') {
    const completed = (result.milestones ?? []).filter(item => item.completed);
    return completed.length ? completed.map(item => item.title).join(', ') : 'No milestones completed';
  }
  return String(result.currentValue ?? '—') + (result.metricType === 'PERCENTAGE' ? '%' : '');
}

function ResultFields({ result, original, disabled, onChange }) {
  if (result.metricType === 'BOOLEAN') {
    return (
      <FormControlLabel
        label="Achieved"
        control={<Checkbox checked={Number(result.currentValue) === 1} disabled={disabled}
          onChange={event => onChange({ currentValue: event.target.checked ? 1 : 0 })} />}
      />
    );
  }

  if (result.metricType === 'MILESTONE') {
    return (result.milestones ?? []).map(milestone => (
      <FormControlLabel
        key={milestone.id}
        label={milestone.title}
        control={<Checkbox checked={Boolean(milestone.completed)} disabled={disabled}
          onChange={event => onChange({
            milestones: result.milestones.map(item => item.id === milestone.id
              ? { ...item, completed: event.target.checked }
              : item),
          })} />}
      />
    ));
  }

  return (
    <TextField
      label="Current value"
      size="small"
      type="number"
      value={result.currentValue ?? ''}
      disabled={disabled}
      onChange={event => onChange({ currentValue: event.target.value })}
      helperText={'Previous ' + describeValue(original) + ' · Target ' + result.targetValue +
        (result.metricType === 'PERCENTAGE' ? '%' : '')}
      slotProps={{ htmlInput: { step: 'any' } }}
    />
  );
}

export function CheckInDialog({ objective, currentUser, week, onSave, onClose, availableObjectives = [], onSelectObjective }) {
  const [original] = useState(objective);
  const [entryId] = useState(() => crypto.randomUUID());
  const [results, setResults] = useState(() => objective.keyResults ?? []);
  const [status, setStatus] = useState(objective.status || 'On Track');
  const [summary, setSummary] = useState('');
  const [blockers, setBlockers] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [switchTo, setSwitchTo] = useState('');
  const pending = useRef(false);
  const maySetStatus = canEdit(objective, currentUser) || isOwner(objective.ownerId, currentUser);
  const previous = normalizeObjective(original);
  const next = normalizeObjective({
    ...objective,
    status: maySetStatus ? status : objective.status,
    keyResults: results,
  });
  const dirty = summary.trim() || blockers.trim() || status !== (original.status || 'On Track') ||
    JSON.stringify(results) !== JSON.stringify(original.keyResults ?? []);

  function chooseObjective(id) {
    if (id === objective.id) return;
    if (dirty) setSwitchTo(id);
    else onSelectObjective(id);
  }

  function updateResult(id, patch) {
    setResults(items => items.map(item => item.id === id ? { ...item, ...patch } : item));
  }

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    if (objective !== original || !canCheckIn(objective, currentUser)) {
      setError('This objective changed. Close the form and open it again to load the latest values.');
      return;
    }
    const keyResults = [];
    const changes = [];
    for (const [index, draft] of results.entries()) {
      const before = original.keyResults[index];
      if (!canUpdateKR(objective, before, currentUser)) {
        keyResults.push(before);
        continue;
      }
      let updated = draft;
      if (draft.metricType !== 'MILESTONE') {
        const value = Number(draft.currentValue);
        if (draft.currentValue == null || String(draft.currentValue).trim() === '' || !Number.isFinite(value)) {
          setError('Enter a valid current value for ' + draft.title + '.');
          return;
        }
        if (draft.metricType === 'PERCENTAGE' && (value < 0 || value > 100)) {
          setError('Enter a value from 0 to 100 for ' + draft.title + '.');
          return;
        }
        updated = { ...draft, currentValue: value };
      }
      keyResults.push(updated);
      const previousValue = describeValue(before);
      const currentValue = describeValue(updated);
      if (previousValue !== currentValue) {
        changes.push({ id: updated.id, title: updated.title, previousValue, currentValue });
      }
    }
    const updated = normalizeObjective({ ...next, keyResults });
    if (!summary.trim() && !blockers.trim() && !changes.length && updated.status === previous.status) {
      setError('Add a note or blocker, or update a result or status before saving.');
      return;
    }

    const now = new Date();
    const entry = {
      id: entryId,
      objectiveId: objective.id,
      objectiveTitle: objective.title,
      department: objective.department,
      level: objective.level,
      cycleId: objective.cycleId,
      weekStart: week.date,
      submittedAt: now.toISOString(),
      submittedBy: { id: currentUser.id, name: currentUser.name || 'OKR contributor' },
      previousProgress: previous.progress,
      previousStatus: previous.status,
      progress: updated.progress,
      status: updated.status,
      summary: summary.trim(),
      blockers: blockers.trim(),
      changes,
      feedback: [],
    };

    pending.current = true;
    setSaving(true);
    setError('');
    try {
      await onSave({ objective: updated, entry });
      onClose();
    } catch (problem) {
      setError(problem.message || 'The check-in could not be saved. Your draft is still here. Try again.');
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <>
    <Dialog open fullWidth maxWidth="sm" onClose={saving ? undefined : onClose}>
      <Box component="form" onSubmit={submit} sx={{ display: 'flex', flexDirection: 'column', minHeight: 0,
        '& .MuiButton-root': { textTransform: 'none' } }}>
        <DialogTitle>Weekly check-in</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Box>
              {onSelectObjective && availableObjectives.length > 1 ? (
                <TextField select fullWidth label="Objective" value={objective.id} disabled={saving}
                  onChange={event => chooseObjective(event.target.value)} sx={{ mb: 1 }}>
                  {availableObjectives.map(item => <MenuItem key={item.id} value={item.id}>{item.title}</MenuItem>)}
                </TextField>
              ) : <Typography fontWeight={700}>{objective.title}</Typography>}
              <Typography variant="body2" color="text.secondary">Week of {week.label}</Typography>
            </Box>
            <Paper variant="outlined" sx={{ p: 1.5 }}>
              <Typography variant="body2" fontWeight={600}>
                Objective progress {previous.progress}% → {next.progress}%
              </Typography>
              <LinearProgress variant="determinate" value={next.progress}
                aria-label="Estimated objective progress" sx={{ mt: 1, borderRadius: 2 }} />
            </Paper>
            {results.map((result, index) => (
              <Stack key={result.id} spacing={1}>
                <Typography variant="body2" fontWeight={600}>{result.title}</Typography>
                <ResultFields result={result} original={original.keyResults[index]}
                  disabled={saving || !canUpdateKR(objective, result, currentUser)}
                  onChange={patch => updateResult(result.id, patch)} />
              </Stack>
            ))}
            <TextField select label="Status" value={next.status}
              disabled={saving || !maySetStatus || next.progress === 100}
              onChange={event => setStatus(event.target.value)}>
              {statuses.map(item => (
                <MenuItem key={item.label} value={item.label} disabled={item.label === 'Completed'}>
                  {item.label}
                </MenuItem>
              ))}
            </TextField>
            <TextField label="Weekly update" multiline minRows={2} value={summary} disabled={saving}
              onChange={event => setSummary(event.target.value)} placeholder="What moved forward this week?" />
            <TextField label="Blockers" multiline minRows={2} value={blockers} disabled={saving}
              onChange={event => setBlockers(event.target.value)} placeholder="What needs attention or support?" />
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={saving}>{saving ? 'Saving…' : 'Save check-in'}</Button>
        </DialogActions>
      </Box>
    </Dialog>
    <Dialog open={Boolean(switchTo)} onClose={() => setSwitchTo('')} aria-labelledby="switch-objective-title">
      <DialogTitle id="switch-objective-title">Discard this draft?</DialogTitle>
      <DialogContent><Typography variant="body2">Switching objectives will discard the changes in this check-in.</Typography></DialogContent>
      <DialogActions>
        <Button onClick={() => setSwitchTo('')}>Keep editing</Button>
        <Button color="error" onClick={() => onSelectObjective(switchTo)}>Discard and switch</Button>
      </DialogActions>
    </Dialog>
    </>
  );
}

function FeedbackDialog({ entry, currentUser, onSave, onClose }) {
  const [commentId] = useState(() => crypto.randomUUID());
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);

  async function submit(event) {
    event.preventDefault();
    if (pending.current || !message.trim()) return;
    pending.current = true;
    setSaving(true);
    setError('');
    try {
      await onSave({
        entryId: entry.id,
        feedback: {
          id: commentId,
          author: { id: currentUser.id, name: currentUser.name || 'Manager' },
          createdAt: new Date().toISOString(),
          message: message.trim(),
        },
      });
      onClose();
    } catch {
      setError('Feedback could not be saved. Try again.');
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return (
    <Dialog open fullWidth maxWidth="sm" onClose={saving ? undefined : onClose}>
      <Box component="form" onSubmit={submit} sx={{ display: 'flex', flexDirection: 'column', minHeight: 0,
        '& .MuiButton-root': { textTransform: 'none' } }}>
        <DialogTitle>Manager feedback</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">{entry.objectiveTitle}</Typography>
            <TextField autoFocus label="Feedback" multiline minRows={3} value={message}
              disabled={saving} onChange={event => setMessage(event.target.value)} />
            {error && <Alert severity="error">{error}</Alert>}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose} disabled={saving}>Cancel</Button>
          <Button variant="contained" type="submit" disabled={saving || !message.trim()}>
            {saving ? 'Saving…' : 'Save feedback'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

function HistoryEntry({ entry, onFeedback }) {
  return (
    <Box component="li" sx={{ position: 'relative', listStyle: 'none', pl: 2.5, pb: 2,
      borderLeft: '1px solid', borderColor: 'divider',
      '&::before': { content: '""', position: 'absolute', left: -4.5, top: 18, width: 8,
        height: 8, bgcolor: 'primary.main', borderRadius: '50%' } }}>
      <Paper component="article" variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2 }}>
        <Stack spacing={1.25} sx={{ overflowWrap: 'anywhere' }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
            <Typography component="h3" variant="subtitle2" fontWeight={700}>{entry.objectiveTitle}</Typography>
            <StatusBadge status={entry.status} />
          </Stack>
          <Typography variant="caption" color="text.secondary">
            {entry.submittedBy.name} · {fullDate.format(new Date(entry.submittedAt))}
          </Typography>
          <Typography variant="body2" fontWeight={600}>
            Progress {entry.previousProgress}% → {entry.progress}%
            {entry.previousStatus !== entry.status && ' · ' + entry.previousStatus + ' → ' + entry.status}
          </Typography>
          {(entry.changes ?? []).map(change => (
            <Typography key={change.id} variant="body2" color="text.secondary">
              {change.title}: {change.previousValue} → {change.currentValue}
            </Typography>
          ))}
          {entry.summary && <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{entry.summary}</Typography>}
          {entry.blockers && <Alert severity="warning" variant="outlined" sx={{ whiteSpace: 'pre-wrap' }}>
            <strong>Blockers</strong><br />{entry.blockers}
          </Alert>}
          {(entry.feedback ?? []).map(item => (
            <Box key={item.id} sx={{ borderLeft: '2px solid', borderColor: 'primary.main', pl: 1.5, py: 0.5 }}>
              <Typography variant="caption" color="text.secondary">
                {item.author.name} · {fullDate.format(new Date(item.createdAt))}
              </Typography>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>{item.message}</Typography>
            </Box>
          ))}
          {onFeedback && <Button size="small" onClick={onFeedback} sx={{ alignSelf: 'flex-start' }}>
            Add feedback
          </Button>}
        </Stack>
      </Paper>
    </Box>
  );
}

export default function OKRCheckIns({
  currentUser, objectives = [], cycles = [], checkIns = [], onSaveCheckIn, onSaveFeedback,
  workspaceCycleId, initialObjectiveId, initialTab = 'weekly', cycleStatus, historyObjectiveId,
}) {
  const [tab, setTab] = useState(initialTab);
  const [historyFilter, setHistoryFilter] = useState(historyObjectiveId);
  const [search, setSearch] = useState('');
  const [localCycle, setCycle] = useState('all');
  const cycle = workspaceCycleId ?? localCycle;
  const [selectedId, setSelectedId] = useState(initialObjectiveId ?? null);
  const [feedbackId, setFeedbackId] = useState(null);
  const [notice, setNotice] = useState('');
  const week = getWeek();
  const query = search.trim().toLowerCase();
  const matchesCycle = item => cycle === 'all' || String(item.cycleId) === cycle;
  const scopedObjectives = objectives.filter(item => canCheckIn(item, currentUser) && matchesCycle(item));
  const displayedObjectives = scopedObjectives.filter(item =>
    (item.title + ' ' + (item.ownerName ?? '')).toLowerCase().includes(query));
  const byId = new Map(objectives.map(item => [item.id, item]));
  const visibleEntries = checkIns.filter(entry => canViewCheckIn(entry, byId.get(entry.objectiveId), currentUser));
  const history = visibleEntries.filter(entry => (!historyFilter || entry.objectiveId === historyFilter) && matchesCycle(entry) &&
    (entry.objectiveTitle + ' ' + entry.submittedBy.name).toLowerCase().includes(query))
    .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
  const checkedIn = new Set(visibleEntries
    .filter(entry => entry.weekStart === week.date)
    .map(entry => entry.objectiveId));
  const checkedInCount = scopedObjectives.filter(item => checkedIn.has(item.id)).length;
  const selected = byId.get(selectedId);
  const feedbackEntry = visibleEntries.find(entry => entry.id === feedbackId);
  const isInactive = Boolean(cycleStatus && cycleStatus !== 'Active');

  return (
    <Page>
      <PageHeader eyebrow="Review" title="Check-ins"
        description={isInactive ? 'Review saved progress and feedback.' : checkedInCount + ' of ' + scopedObjectives.length + ' objectives checked in · Week of ' + week.label} />
      <Stack spacing={2}>
        {notice && <Alert severity="success" onClose={() => setNotice('')}>{notice}</Alert>}
        {historyFilter && <Alert severity="info" action={<Button color="inherit" size="small" onClick={() => setHistoryFilter(null)}>Show all</Button>}>Showing check-ins for {byId.get(historyFilter)?.title || 'this objective'}.</Alert>}
        {isInactive && <Alert severity="info" variant="outlined">
          {cycleStatus === 'Draft' ? 'Weekly check-ins open when this cycle is activated.' : 'This cycle is read-only. Its check-in history is still available.'}
        </Alert>}

        <MetricStrip items={statuses.map(item => ({
          label: item.label,
          value: scopedObjectives.filter(objective => (objective.status || 'On Track') === item.label).length,
          color: item.color + '.main',
        }))} />

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <SearchField label="Search objectives or people" value={search} onChange={setSearch} />
          {workspaceCycleId == null && <TextField select size="small" label="OKR cycle" value={cycle} onChange={event => setCycle(event.target.value)}
            sx={{ minWidth: { sm: 180 } }}>
            <MenuItem value="all">All cycles</MenuItem>
            {cycles.map(item => <MenuItem key={item.id} value={String(item.id)}>{item.name}</MenuItem>)}
          </TextField>}
        </Stack>

        <Tabs value={tab} onChange={(_, value) => setTab(value)} aria-label="Check-in views"
          sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tab id="weekly-tab" aria-controls="weekly-panel" value="weekly" label="Weekly check-in" disabled={isInactive} />
          <Tab id="history-tab" aria-controls="history-panel" value="history" label="History" />
        </Tabs>

        {tab === 'weekly' && (
          <Paper id="weekly-panel" role="tabpanel" aria-labelledby="weekly-tab" variant="outlined" sx={{ borderRadius: 2 }}>
            {!displayedObjectives.length && (
              <Typography color="text.secondary" sx={{ p: 3 }}>No objectives match your filters.</Typography>
            )}
            <Stack divider={<Divider />}>
              {displayedObjectives.map(item => (
                <Stack key={item.id} direction={{ xs: 'column', sm: 'row' }}
                  sx={{ px: 2.5, py: 2.25, gap: 2, alignItems: { sm: 'center' } }}>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: '.06em' }}>OBJECTIVE</Typography>
                    <Typography component="h2" variant="subtitle1" fontWeight={700} sx={{ mt: .25, lineHeight: 1.35 }}>{item.title}</Typography>
                    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: .75, mt: 1 }}>
                      <Chip size="small" variant="outlined" label={'Owner: ' + (item.ownerName || 'Unassigned')} />
                      {item.department && <Chip size="small" variant="outlined" label={item.department} />}
                      <DeadlineBadge dueDate={item.dueDate} status={item.status} />
                      <Chip size="small" label={checkedIn.has(item.id) ? 'Checked in this week' : 'Due this week'} />
                    </Stack>
                  </Box>
                  <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                    <Typography variant="body2" fontWeight={700}>Progress: {item.progress ?? 0}%</Typography>
                    <StatusBadge status={item.status} />
                    {onSaveCheckIn && <Button size="small" startIcon={<EventNote />}
                      onClick={() => setSelectedId(item.id)}>Check in</Button>}
                  </Stack>
                </Stack>
              ))}
            </Stack>
          </Paper>
        )}

        {tab === 'history' && (
          <Box id="history-panel" role="tabpanel" aria-labelledby="history-tab">
            {history.length ? (
              <Box component="ol" sx={{ m: 0, pl: 0.75 }}>
                {history.map(entry => (
                  <HistoryEntry key={entry.id} entry={entry}
                    onFeedback={onSaveFeedback && canReview(entry, byId.get(entry.objectiveId), currentUser)
                      ? () => setFeedbackId(entry.id) : undefined} />
                ))}
              </Box>
            ) : (
              <Paper variant="outlined" sx={{ p: 3, borderRadius: 2 }}>
                <Typography color="text.secondary">No check-ins match your filters.</Typography>
              </Paper>
            )}
          </Box>
        )}
      </Stack>

      {selected && canCheckIn(selected, currentUser) && onSaveCheckIn && (
        <CheckInDialog key={selected.id} objective={selected} currentUser={currentUser} week={week}
          availableObjectives={scopedObjectives} onSelectObjective={setSelectedId}
          onClose={() => setSelectedId(null)}
          onSave={async payload => {
            const result = await onSaveCheckIn(payload);
            if (result !== 'pending') setTab('history');
            setSearch('');
            setNotice(result === 'pending' ? 'Submitted for manager approval. Current progress remains unchanged.' : 'Check-in saved. Objective progress is up to date.');
          }} />
      )}
      {feedbackEntry && onSaveFeedback && canReview(feedbackEntry, byId.get(feedbackEntry.objectiveId), currentUser) && (
        <FeedbackDialog key={feedbackEntry.id} entry={feedbackEntry} currentUser={currentUser}
          onClose={() => setFeedbackId(null)}
          onSave={async payload => {
            await onSaveFeedback(payload);
            setNotice('Feedback saved.');
          }} />
      )}
    </Page>
  );
}

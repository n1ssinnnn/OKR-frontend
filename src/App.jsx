import React, { useMemo, useRef, useState } from 'react';
import {
  Alert, Avatar, Badge, Box, Button, CssBaseline, IconButton, MenuItem, Snackbar, Stack, Tab, Tabs, TextField,
  ThemeProvider, Tooltip, Typography,
} from '@mui/material';
import DashboardOutlined from '@mui/icons-material/DashboardOutlined';
import DarkMode from '@mui/icons-material/DarkMode';
import EventNote from '@mui/icons-material/EventNote';
import NotificationsOutlined from '@mui/icons-material/NotificationsOutlined';
import GpsFixed from '@mui/icons-material/GpsFixed';
import LightMode from '@mui/icons-material/LightMode';
import Logout from '@mui/icons-material/Logout';
import PeopleAlt from '@mui/icons-material/PeopleAlt';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import Settings from '@mui/icons-material/Settings';
import OKRUserManagement, { INITIAL_PEOPLE } from './pages/module1.jsx';
import OKRCycles from './pages/module2.jsx';
import Delegation, { withDemoDelegation } from './workspace/Delegation.jsx';
import ObjectiveTimeline from './workspace/ObjectiveTimeline.jsx';
import OKRWorkspace, { INITIAL_OBJECTIVES, OKR_CYCLES, normalizeObjective } from './pages/module3.jsx';
import OKRAlignment from './pages/module4.jsx';
import OKRCheckIns, { canCheckIn, CheckInDialog, getWeek } from './pages/module5.jsx';
import SettingsPage from './pages/setting.jsx';
import LoginScreen from './pages/login.jsx';
import Overview from './workspace/Overview.jsx';
import MyPerformance from './workspace/MyPerformance.jsx';
import Approvals from './workspace/Approvals.jsx';
import { createWorkspaceTheme, healthStatus, Page, PageHeader } from './workspace/design.jsx';
import { cycleForDueDate, cycleIsActive, cycleIsWritable } from './workspace/cycles.js';
import companyLogo from './assets/company-logo.png';

const goalViews = ['objectives', 'timeline', 'alignment', 'delegation', 'cycles'];
// The older goal prototype and the directory used different sample IDs.
const directoryIds = { 1: 1, 2: 2, 3: 4, 4: 6, 5: 3, 6: 5 };

function demoObjectives() {
  return withDemoDelegation(INITIAL_OBJECTIVES).map(objective => ({
    ...objective,
    cycleId: cycleForDueDate(OKR_CYCLES, objective.dueDate)?.id || 'q2-2026',
    dueDate: OKR_CYCLES.find(cycle => cycle.id === (cycleForDueDate(OKR_CYCLES, objective.dueDate)?.id || 'q2-2026'))?.endDate || objective.dueDate,
    ownerId: directoryIds[objective.ownerId],
    ownerName: INITIAL_PEOPLE.find(person => person.id === directoryIds[objective.ownerId])?.name ?? objective.ownerName,
    status: healthStatus(objective.status, OKR_CYCLES.find(cycle => cycle.id === (cycleForDueDate(OKR_CYCLES, objective.dueDate)?.id || 'q2-2026'))?.endDate || objective.dueDate, objective.progress),
    keyResults: objective.keyResults.map(result => ({ ...result, ownerId: directoryIds[result.ownerId] })),
  }));
}

function demoRequests() {
  const goals = demoObjectives();
  const now = new Date();
  const week = getWeek();
  return [
    { goal: goals.find(item => item.id === 'o4'), value: 9, authorId: 4, reviewerId: 2,
      authorName: 'LMS Developer', summary: 'Completed one more accessible interface component.' },
    { goal: goals.find(item => item.id === 'o1'), value: 120, authorId: 2, reviewerId: 1,
      authorName: 'Lead Engineer', summary: 'Reduced API latency after infrastructure improvements.' },
  ].map(({ goal, value, authorId, reviewerId, authorName, summary }) => {
    const result = goal.keyResults[0];
    const proposed = normalizeObjective({ ...goal, keyResults: [{ ...result, currentValue: value }, ...goal.keyResults.slice(1)] });
    const changes = [{ id: result.id, title: result.title, previousValue: String(result.currentValue), currentValue: String(value) }];
    const entry = { id: crypto.randomUUID(), objectiveId: goal.id, objectiveTitle: goal.title,
      department: goal.department, level: goal.level, cycleId: goal.cycleId, weekStart: week.date,
      submittedAt: now.toISOString(), submittedBy: { id: authorId, name: authorName },
      previousProgress: goal.progress, previousStatus: goal.status, progress: proposed.progress,
      status: proposed.status, summary, blockers: '', changes, feedback: [] };
    return { id: crypto.randomUUID(), type: 'progress', title: 'Progress update', objectiveId: goal.id,
      objectiveTitle: goal.title, authorId, authorName, reviewerId, status: 'Pending',
      createdAt: now.toISOString(), details: [result.title + ': ' + result.currentValue + ' → ' + value, summary],
      before: goal, proposed, entry, isSample: true };
  });
}

const navigation = [
  { label: 'Workspace', pages: [
    { id: 'overview', label: 'Overview', Icon: DashboardOutlined },
    { id: 'objectives', label: 'Goals', Icon: GpsFixed },
    { id: 'check-ins', label: 'Check-ins', Icon: EventNote },
    { id: 'performance', label: 'My performance', Icon: PersonOutlined },
    { id: 'approvals', label: 'Approvals', Icon: NotificationsOutlined },
  ] },
  { label: 'Organization', pages: [
    { id: 'users', label: 'People', Icon: PeopleAlt },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ] },
];

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [location, setLocation] = useState({ view: 'overview' });
  const [checkInObjectiveId, setCheckInObjectiveId] = useState(null);
  const [checkInSaved, setCheckInSaved] = useState(false);
  const [cycles, setCycles] = useState(OKR_CYCLES);
  const [cycleId, setCycleId] = useState('q4-2026');
  const [mode, setMode] = useState('dark');
  const [weeklyReminder, setWeeklyReminder] = useState(true);
  const [people, setPeople] = useState(INITIAL_PEOPLE);
  const [teamLeads, setTeamLeads] = useState({});
  const [trusted, setTrusted] = useState({});
  const [requests, setRequests] = useState(demoRequests);
  const [saveMessage, setSaveMessage] = useState('');
  const [workspace, setWorkspace] = useState(() => ({
    objectives: demoObjectives(),
    checkIns: [],
  }));
  const main = useRef(null);
  const theme = useMemo(() => createWorkspaceTheme(mode, currentUser?.role), [mode, currentUser?.role]);
  const { view, objectiveId, tab } = location;
  const { objectives, checkIns } = workspace;
  const cycle = cycles.find(item => item.id === cycleId);
  const canWrite = cycleIsWritable(cycle);
  const canCheckInThisCycle = cycleIsActive(cycle);
  const isExecutive = ['Executive', 'Admin'].includes(currentUser?.role);
  const isManager = ['Manager', 'Team Lead'].includes(currentUser?.role);
  const teamIds = new Set(people.filter(person => isManager && person.department === currentUser.department).map(person => String(person.id)));
  const inScope = id => String(id) === String(currentUser?.id) || (isManager && teamIds.has(String(id)));
  const visibleObjectives = isExecutive ? objectives : objectives
    .filter(goal => inScope(goal.ownerId) || goal.keyResults.some(result => inScope(result.ownerId)))
    .map(goal => {
      if (isManager && goal.department === currentUser.department) return goal;
      const keyResults = goal.keyResults.filter(result => inScope(result.ownerId));
      return { ...goal, keyResults, progress: normalizeObjective({ ...goal, keyResults }).progress };
    });
  const cycleObjectives = visibleObjectives.filter(item => item.cycleId === cycleId);
  const quickCheckInObjective = cycleObjectives.find(item => item.id === checkInObjectiveId);
  const pendingCount = requests.filter(item => item.status === 'Pending' && String(item.reviewerId) === String(currentUser?.id)).length;
  const inGoals = goalViews.includes(view);
  const activePage = inGoals ? 'objectives' : view;
  const activeSection = navigation.find(group => group.pages.some(page => page.id === activePage));
  const activeLabel = activeSection?.pages.find(page => page.id === activePage)?.label;

  function navigate(view, objective, tab) {
    setCheckInObjectiveId(null);
    if (objective?.cycleId && cycles.some(item => item.id === objective.cycleId)) setCycleId(objective.cycleId);
    setLocation({ view, objectiveId: objective?.id, tab });
    if (main.current) main.current.scrollTop = 0;
  }

  function changeCycle(nextCycle) {
    setCheckInObjectiveId(null);
    setCycleId(nextCycle);
    setLocation({ view });
    if (main.current) main.current.scrollTop = 0;
  }

  function openCycle(nextCycle) {
    setCycleId(nextCycle);
    navigate('objectives');
  }

  function setObjectives(nextObjectives) {
    const visibleIds = new Set(visibleObjectives.map(item => item.id));
    setWorkspace(previous => ({ ...previous, objectives: [
      ...nextObjectives.map(next => {
        const original = previous.objectives.find(item => item.id === next.id);
        const projected = visibleObjectives.find(item => item.id === next.id);
        if (!original || !projected || projected.keyResults.length === original.keyResults.length) return next;
        const visibleKrIds = new Set(projected.keyResults.map(item => item.id));
        return normalizeObjective({ ...original, ...next,
          keyResults: [...next.keyResults, ...original.keyResults.filter(item => !visibleKrIds.has(item.id))] });
      }),
      ...previous.objectives.filter(item => !visibleIds.has(item.id)),
    ] }));
  }

  function updatePeople(nextPeople) {
    const names = new Map(nextPeople.map(person => [String(person.id), person.name]));
    setPeople(nextPeople);
    setWorkspace(previous => ({
      ...previous,
      objectives: previous.objectives.map(goal => names.has(String(goal.ownerId)) && goal.ownerName !== names.get(String(goal.ownerId))
        ? { ...goal, ownerName: names.get(String(goal.ownerId)) } : goal),
    }));
  }

  function signIn(account) {
    const member = people.find(person => person.id === directoryIds[account.id]);
    if (!member) return false;
    const role = teamLeads[member.department] === member.id && member.role === 'Employee' ? 'Team Lead' : member.role;
    setCurrentUser({ ...member, role });
    navigate(role === 'Employee' ? 'performance' : 'overview');
    return true;
  }

  function saveCheckIn({ objective, entry }) {
    const source = objectives.find(item => item.id === objective.id);
    const projected = visibleObjectives.find(item => item.id === objective.id);
    if (source && projected && projected.keyResults.length !== source.keyResults.length) {
      const visibleIds = new Set(projected.keyResults.map(item => item.id));
      objective = normalizeObjective({ ...source, ...objective,
        keyResults: [...objective.keyResults, ...source.keyResults.filter(item => !visibleIds.has(item.id))] });
    }
    if (!source || !canCheckIn(source, currentUser)) throw new Error('Objective is no longer available.');
    const member = people.find(item => String(item.id) === String(currentUser.id));
    if (!member) throw new Error('Your directory record is unavailable.');
    if (!member.managerId && !['Executive', 'Admin'].includes(currentUser.role)) throw new Error('Ask an administrator to assign your manager before submitting.');
    const needsApproval = member?.managerId && !trusted[member.id];
    if (needsApproval && (entry.changes.length || entry.status !== entry.previousStatus)) {
      if (requests.some(item => item.status === 'Pending' && item.objectiveId === objective.id && String(item.authorId) === String(currentUser.id))) {
        throw new Error('A request for this objective is already pending.');
      }
      setRequests(previous => [{ id: crypto.randomUUID(), type: 'progress', title: 'Progress update',
        objectiveId: objective.id, objectiveTitle: objective.title, authorId: currentUser.id, authorName: currentUser.name,
        reviewerId: member.managerId, status: 'Pending', createdAt: new Date().toISOString(),
        details: [...entry.changes.map(change => change.title + ': ' + change.previousValue + ' → ' + change.currentValue),
          ...(entry.previousStatus !== entry.status ? ['Status: ' + entry.previousStatus + ' → ' + entry.status] : [])],
        before: source, proposed: objective, entry }, ...previous]);
      setSaveMessage('Submitted for manager approval. Current progress stays unchanged until approved.');
      return 'pending';
    }
    setWorkspace(previous => ({
      objectives: previous.objectives.map(item => item.id === objective.id ? objective : item),
      checkIns: [entry, ...previous.checkIns],
    }));
    setSaveMessage('Check-in saved. Progress updated.');
    return 'saved';
  }

  function addKeyResult(objective, result) {
    const source = objectives.find(item => item.id === objective.id);
    if (!source || !cycleIsWritable(cycles.find(item => item.id === source.cycleId)) ||
      (String(source.ownerId) !== String(currentUser.id) && !source.keyResults.some(item => String(item.ownerId) === String(currentUser.id)))) {
      throw new Error('You cannot add a key result to this objective.');
    }
    const member = people.find(item => String(item.id) === String(currentUser.id));
    if (!member) throw new Error('Your directory record is unavailable.');
    if (!member.managerId && !['Executive', 'Admin'].includes(currentUser.role)) throw new Error('Ask an administrator to assign your manager before submitting.');
    if (member?.managerId && !trusted[member.id]) {
      setRequests(previous => [{ id: crypto.randomUUID(), type: 'add', title: 'New key result',
        objectiveId: source.id, objectiveTitle: source.title, authorId: currentUser.id, authorName: currentUser.name,
        reviewerId: member.managerId, status: 'Pending', createdAt: new Date().toISOString(),
        details: [result.title, 'Target: ' + result.targetValue, 'Weight: 0%'], result }, ...previous]);
      setSaveMessage('New key result submitted for manager approval.');
    } else {
      setWorkspace(previous => ({ ...previous, objectives: previous.objectives.map(item => item.id === source.id
        ? normalizeObjective({ ...item, keyResults: [...item.keyResults, result] }) : item) }));
      setSaveMessage('Key result added. Ask a manager to set its weight.');
    }
    setCheckInSaved(true);
  }

  function decideRequest(id, decision, reason) {
    const request = requests.find(item => item.id === id && item.status === 'Pending');
    if (!request || String(request.reviewerId) !== String(currentUser.id)) return;
    const source = objectives.find(item => item.id === request.objectiveId);
    if (decision === 'Approved') {
      if (!source || !cycleIsWritable(cycles.find(item => item.id === source.cycleId))) {
        setSaveMessage('This objective is unavailable or its cycle is closed.'); setCheckInSaved(true); return;
      }
      if (request.type === 'progress' && JSON.stringify(source) !== JSON.stringify(request.before)) {
        setSaveMessage('The objective changed since submission. Reject and ask the employee to submit again.'); setCheckInSaved(true); return;
      }
      setWorkspace(previous => ({
        ...previous,
        objectives: previous.objectives.map(item => item.id !== source.id ? item : request.type === 'add'
          ? normalizeObjective({ ...item, keyResults: [...item.keyResults, request.result] }) : request.proposed),
        checkIns: request.type === 'progress' ? [request.entry, ...previous.checkIns] : previous.checkIns,
      }));
    }
    setRequests(previous => previous.map(item => item.id === id ? { ...item, status: decision, reason: reason.trim() } : item));
  }

  function openCheckIn(objective) {
    if (canCheckInThisCycle && objective.cycleId === cycleId && canCheckIn(objective, currentUser)) {
      setCheckInObjectiveId(objective.id);
    }
  }

  function saveFeedback({ entryId, feedback }) {
    setWorkspace(previous => ({
      ...previous,
      checkIns: previous.checkIns.map(entry => entry.id === entryId
        ? { ...entry, feedback: [...(entry.feedback ?? []), feedback] }
        : entry),
    }));
  }

  const pageKey = view + ':' + cycleId + ':' + (objectiveId ?? '') + ':' + (tab ?? '');

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      {!currentUser ? <LoginScreen onLogin={signIn} /> : (
        <Box sx={{ display: 'flex', width: '100%', height: '100dvh', minHeight: 0, overflow: 'hidden' }}>
          <Box component="aside" sx={{ width: { xs: 56, md: 218 }, flexShrink: 0, display: 'flex', flexDirection: 'column',
            bgcolor: 'background.paper', borderRight: 1, borderColor: 'divider', px: { xs: 0.75, md: 1.5 }, overflowY: 'auto' }}>
            <Button aria-label="Open overview" onClick={() => navigate('overview')} color="inherit"
              sx={{ justifyContent: { xs: 'center', md: 'flex-start' }, gap: 1.25, py: 2, px: 0.75, minWidth: 0, mb: 1.25 }}>
              <Box component="img" src={companyLogo} alt="CyberDefence" sx={{ width: 40, height: 30, objectFit: 'cover',
                mixBlendMode: mode === 'dark' ? 'screen' : 'multiply',
                filter: mode === 'dark' ? 'contrast(2)' : 'invert(1) hue-rotate(180deg) contrast(2)',
                flexShrink: 0 }} />
              <Typography noWrap sx={{ display: { xs: 'none', md: 'block' }, minWidth: 0, color: 'text.primary',
                fontFamily: '"Barlow Condensed", "Arial Narrow", sans-serif', fontSize: 20,
                fontWeight: 700, letterSpacing: '.035em', lineHeight: 1 }}>
                CyberDefence
              </Typography>
            </Button>
            <Box component="nav" aria-label="Main navigation" sx={{ flex: 1 }}>
              {navigation.map(group => (
                <Box key={group.label} sx={{ mb: 2.5 }}>
                  <Typography variant="overline" sx={{ display: { xs: 'none', md: 'block' }, color: 'text.secondary',
                    px: 1.25, mb: 0.5, fontSize: 10, letterSpacing: '.1em' }}>{group.label}</Typography>
                  <Stack spacing={0.5}>
                    {group.pages.map(({ id, label, Icon }) => (
                      <Tooltip key={id} title={label} placement="right">
                        <Button aria-label={label} aria-current={activePage === id ? 'page' : undefined} onClick={() => navigate(id)}
                          sx={{ justifyContent: { xs: 'center', md: 'flex-start' }, minWidth: 0, minHeight: 42, px: 1.25, gap: 1.15,
                            bgcolor: activePage === id ? 'action.selected' : 'transparent',
                            color: activePage === id ? 'primary.main' : 'text.secondary',
                            '@media (hover: hover)': { '&:hover': { transform: 'translateX(3px)', color: 'primary.main' } },
                            '@media (prefers-reduced-motion: reduce)': { '&:hover': { transform: 'none' } } }}>
                          <Badge badgeContent={id === 'approvals' ? pendingCount : 0} color="error"><Icon sx={{ fontSize: 19, flexShrink: 0 }} /></Badge>
                          <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>{label}</Box>
                        </Button>
                      </Tooltip>
                    ))}
                  </Stack>
                </Box>
              ))}
            </Box>
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1, minHeight: 62, borderTop: 1, borderColor: 'divider' }}>
              <Tooltip title="Profile settings" placement="right">
                <Button aria-label="Open profile settings" onClick={() => navigate('settings')} color="inherit"
                  sx={{ display: { xs: 'none', md: 'flex' }, flex: 1, minWidth: 0, justifyContent: 'flex-start', gap: 1, px: 0.5, textAlign: 'left' }}>
                  <Avatar src={currentUser.avatarUrl || undefined} sx={{ width: 30, height: 30, bgcolor: 'action.selected', color: 'primary.main', fontSize: 14 }}>
                    {currentUser.name?.charAt(0) || 'U'}
                  </Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography noWrap variant="body2" fontWeight={650}>{currentUser.name}</Typography>
                    <Typography noWrap variant="caption" color="text.secondary" component="div">{currentUser.role}</Typography>
                  </Box>
                </Button>
              </Tooltip>
              <Tooltip title="Sign out">
                <IconButton aria-label="Sign out" onClick={() => { setCurrentUser(null); navigate('overview'); }}
                  sx={{ mx: { xs: 'auto', md: 0 } }}><Logout fontSize="small" /></IconButton>
              </Tooltip>
            </Stack>
          </Box>

          <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, minHeight: 0 }}>
            <Stack component="header" direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between',
              gap: 1, minHeight: 60, px: { xs: 1.5, md: 3 }, bgcolor: 'background.paper', borderBottom: 1, borderColor: 'divider' }}>
              <Stack direction="row" sx={{ gap: 0.75, alignItems: 'center', minWidth: 0 }}>
                <Typography variant="body2" color="text.secondary" sx={{ display: { xs: 'none', sm: 'block' } }}>{activeSection?.label} /</Typography>
                <Typography variant="body2" fontWeight={700} noWrap>{activeLabel}</Typography>
              </Stack>
              <Stack direction="row" sx={{ alignItems: 'center', gap: { xs: 0.25, sm: 1 } }}>
                {view !== 'users' && view !== 'settings' && (
                  <TextField select size="small" value={cycleId} onChange={event => changeCycle(event.target.value)}
                    slotProps={{ select: { inputProps: { 'aria-label': 'Workspace cycle' } } }}
                    sx={{ minWidth: { xs: 96, sm: 130 } }}>
                    {cycles.map(item => <MenuItem key={item.id} value={item.id}>{item.name}</MenuItem>)}
                  </TextField>
                )}
                <Tooltip title={mode === 'dark' ? 'Light appearance' : 'Dark appearance'}>
                  <IconButton aria-label="Toggle appearance" size="small" onClick={() => setMode(value => value === 'dark' ? 'light' : 'dark')}>
                    {mode === 'dark' ? <LightMode fontSize="small" /> : <DarkMode fontSize="small" />}
                  </IconButton>
                </Tooltip>
              </Stack>
            </Stack>
            <Box component="main" ref={main} sx={{ flex: 1, minHeight: 0, minWidth: 0, overflowY: 'auto', overflowX: 'hidden' }}>
              {view === 'overview' && <Overview key={cycleId} objectives={cycleObjectives} checkIns={checkIns} user={currentUser} cycleName={cycle?.name} navigate={navigate}
                weeklyReminder={weeklyReminder && canCheckInThisCycle} onOpenCheckIn={openCheckIn} />}
              {view === 'performance' && <MyPerformance user={currentUser} objectives={cycleObjectives} checkIns={checkIns} cycleName={cycle?.name} navigate={navigate}
                onOpenCheckIn={canCheckInThisCycle ? openCheckIn : undefined} onAddKeyResult={canWrite ? addKeyResult : undefined} />}
              {view === 'approvals' && <Approvals user={currentUser} people={people} requests={requests} trusted={trusted}
                onTrust={(id, allowed) => setTrusted(previous => ({ ...previous, [id]: allowed }))} onDecision={decideRequest} />}
              {inGoals && (
                <Page>
                  <PageHeader eyebrow="Workspace" title="Goals" description="Plan cycles, define outcomes, and connect work across teams." />
                  <Tabs value={view} onChange={(_, next) => navigate(next)} aria-label="Goals views"
                    variant="scrollable" sx={{ borderBottom: 1, borderColor: 'divider' }}>
                    <Tab label="Objectives" value="objectives" id="objectives-tab" aria-controls="goals-panel" />
                    <Tab label="Timeline" value="timeline" id="timeline-tab" aria-controls="goals-panel" />
                    <Tab label="Alignment" value="alignment" id="alignment-tab" aria-controls="goals-panel" />
                    <Tab label="Delegation" value="delegation" id="delegation-tab" aria-controls="goals-panel" />
                    <Tab label="Cycles" value="cycles" id="cycles-tab" aria-controls="goals-panel" />
                  </Tabs>
                  <Box role="tabpanel" id="goals-panel" aria-labelledby={view + '-tab'}>
                    {view !== 'cycles' && cycle && !canWrite && <Alert severity="info" variant="outlined" sx={{ mt: 2 }}>
                      {cycle.name} is {cycle.status.toLowerCase()}. Its goals are read-only.
                    </Alert>}
                    {view === 'objectives' && <OKRWorkspace embedded key={pageKey} currentUser={currentUser} objectives={visibleObjectives} cycles={cycles} users={people}
                      onObjectivesChange={canWrite ? setObjectives : undefined} workspaceCycleId={cycleId} onCycleChange={changeCycle}
                      initialObjectiveId={objectiveId} initialStatus={tab || 'all'} onOpenCheckIn={canCheckInThisCycle ? openCheckIn : undefined}
                      onOpenAlignment={objective => navigate('alignment', objective)} />}
                    {view === 'timeline' && <ObjectiveTimeline objectives={visibleObjectives} cycles={cycles} onOpenObjective={objective => navigate('objectives', objective)} />}
                    {view === 'alignment' && <OKRAlignment embedded key={pageKey} currentUser={currentUser} objectives={visibleObjectives} cycles={cycles}
                      onObjectivesChange={canWrite ? setObjectives : undefined} workspaceCycleId={cycleId} initialObjectiveId={objectiveId}
                      onOpenObjective={objective => navigate('objectives', objective)} />}
                    {view === 'delegation' && <Delegation embedded key={pageKey} currentUser={currentUser} objectives={visibleObjectives} people={people}
                      cycleId={cycleId} cycles={cycles} onObjectivesChange={canWrite ? setObjectives : undefined} onOpenObjective={objective => navigate('objectives', objective)} />}
                    {view === 'cycles' && <OKRCycles key={cycleId} currentUser={currentUser} cycles={cycles} objectives={visibleObjectives}
                      cycleId={cycleId} onChange={setCycles} onOpen={openCycle} />}
                  </Box>
                </Page>
              )}
              {view === 'check-ins' && <OKRCheckIns key={pageKey} currentUser={currentUser} objectives={visibleObjectives} cycles={cycles}
                checkIns={checkIns} onSaveCheckIn={canCheckInThisCycle ? saveCheckIn : undefined} onSaveFeedback={canCheckInThisCycle ? saveFeedback : undefined}
                workspaceCycleId={cycleId} initialObjectiveId={tab === 'history' ? undefined : objectiveId}
                historyObjectiveId={tab === 'history' ? objectiveId : undefined} initialTab={tab ?? (canCheckInThisCycle ? undefined : 'history')}
                cycleStatus={cycle?.status} />}
              {view === 'users' && <OKRUserManagement currentUser={currentUser} users={people} onUsersChange={updatePeople}
                teamLeads={teamLeads} onTeamLeadChange={(department, id) => setTeamLeads(previous => ({ ...previous, [department]: id }))}
                canRemove={person => !objectives.some(goal => String(goal.ownerId) === String(person.id) ||
                  goal.keyResults.some(result => String(result.ownerId) === String(person.id)))} />}
              {view === 'settings' && <SettingsPage currentUser={currentUser} mode={mode} onModeChange={setMode}
                weeklyReminder={weeklyReminder} onReminderChange={setWeeklyReminder}
                onSaveProfile={profile => {
                  setCurrentUser(previous => ({ ...previous, ...profile }));
                  updatePeople(people.map(person => String(person.id) === String(currentUser.id) ? { ...person, ...profile } : person));
                }} />}
            </Box>
          </Box>
          {canCheckInThisCycle && quickCheckInObjective && canCheckIn(quickCheckInObjective, currentUser) && (
            <CheckInDialog key={quickCheckInObjective.id} objective={quickCheckInObjective} currentUser={currentUser} week={getWeek()}
              availableObjectives={cycleObjectives.filter(item => canCheckIn(item, currentUser))}
              onSelectObjective={setCheckInObjectiveId}
              onClose={() => setCheckInObjectiveId(null)}
              onSave={payload => { const result = saveCheckIn(payload); setCheckInSaved(true); return result; }} />
          )}
          <Snackbar open={checkInSaved} autoHideDuration={5000} onClose={() => setCheckInSaved(false)}>
            <Alert severity="info" onClose={() => setCheckInSaved(false)}>{saveMessage}</Alert>
          </Snackbar>
        </Box>
      )}
    </ThemeProvider>
  );
}

import React, { useMemo, useRef, useState } from 'react';
import {
  Alert, Avatar, Box, Button, CssBaseline, IconButton, MenuItem, Stack, Tab, Tabs, TextField,
  ThemeProvider, Tooltip, Typography,
} from '@mui/material';
import DashboardOutlined from '@mui/icons-material/DashboardOutlined';
import DarkMode from '@mui/icons-material/DarkMode';
import EventNote from '@mui/icons-material/EventNote';
import GpsFixed from '@mui/icons-material/GpsFixed';
import LightMode from '@mui/icons-material/LightMode';
import Logout from '@mui/icons-material/Logout';
import PeopleAlt from '@mui/icons-material/PeopleAlt';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import Settings from '@mui/icons-material/Settings';
import OKRUserManagement, { INITIAL_PEOPLE } from './pages/module1.jsx';
import OKRCycles from './pages/module2.jsx';
import Delegation, { withDemoDelegation } from './workspace/Delegation.jsx';
import OKRWorkspace, { INITIAL_OBJECTIVES, OKR_CYCLES } from './pages/module3.jsx';
import OKRAlignment from './pages/module4.jsx';
import OKRCheckIns from './pages/module5.jsx';
import SettingsPage from './pages/setting.jsx';
import LoginScreen from './pages/login.jsx';
import Overview from './workspace/Overview.jsx';
import MyPerformance from './workspace/MyPerformance.jsx';
import { createWorkspaceTheme, Page, PageHeader } from './workspace/design.jsx';
import { cycleIsActive, cycleIsWritable } from './workspace/cycles.js';

const goalViews = ['objectives', 'alignment', 'delegation', 'cycles'];
// The older goal prototype and the directory used different sample IDs.
const directoryIds = { 1: 1, 2: 2, 3: 4, 4: 6, 5: 3, 6: 5 };

function demoObjectives() {
  return withDemoDelegation(INITIAL_OBJECTIVES).map(objective => ({
    ...objective,
    ownerId: directoryIds[objective.ownerId],
    ownerName: INITIAL_PEOPLE.find(person => person.id === directoryIds[objective.ownerId])?.name ?? objective.ownerName,
    keyResults: objective.keyResults.map(result => ({ ...result, ownerId: directoryIds[result.ownerId] })),
  }));
}

const navigation = [
  { label: 'Workspace', pages: [
    { id: 'overview', label: 'Overview', Icon: DashboardOutlined },
    { id: 'objectives', label: 'Goals', Icon: GpsFixed },
    { id: 'check-ins', label: 'Check-ins', Icon: EventNote },
    { id: 'performance', label: 'My performance', Icon: PersonOutlined },
  ] },
  { label: 'Organization', pages: [
    { id: 'users', label: 'People', Icon: PeopleAlt },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ] },
];

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [location, setLocation] = useState({ view: 'overview' });
  const [cycles, setCycles] = useState(OKR_CYCLES);
  const [cycleId, setCycleId] = useState(OKR_CYCLES[0]?.id ?? '');
  const [mode, setMode] = useState('dark');
  const [weeklyReminder, setWeeklyReminder] = useState(true);
  const [people, setPeople] = useState(INITIAL_PEOPLE);
  const [teamLeads, setTeamLeads] = useState({});
  const [workspace, setWorkspace] = useState(() => ({
    objectives: demoObjectives(),
    checkIns: [],
  }));
  const main = useRef(null);
  const theme = useMemo(() => createWorkspaceTheme(mode), [mode]);
  const { view, objectiveId, tab } = location;
  const { objectives, checkIns } = workspace;
  const cycle = cycles.find(item => item.id === cycleId);
  const canWrite = cycleIsWritable(cycle);
  const canCheckInThisCycle = cycleIsActive(cycle);
  const cycleObjectives = objectives.filter(item => item.cycleId === cycleId);
  const inGoals = goalViews.includes(view);
  const activePage = inGoals ? 'objectives' : view;
  const activeSection = navigation.find(group => group.pages.some(page => page.id === activePage));
  const activeLabel = activeSection?.pages.find(page => page.id === activePage)?.label;

  function navigate(view, objective, tab) {
    if (objective?.cycleId && cycles.some(item => item.id === objective.cycleId)) setCycleId(objective.cycleId);
    setLocation({ view, objectiveId: objective?.id, tab });
    if (main.current) main.current.scrollTop = 0;
  }

  function changeCycle(nextCycle) {
    setCycleId(nextCycle);
    setLocation({ view });
    if (main.current) main.current.scrollTop = 0;
  }

  function openCycle(nextCycle) {
    setCycleId(nextCycle);
    navigate('objectives');
  }

  function setObjectives(nextObjectives) {
    setWorkspace(previous => ({ ...previous, objectives: nextObjectives }));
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
    navigate('overview');
    return true;
  }

  function saveCheckIn({ objective, entry }) {
    setWorkspace(previous => ({
      objectives: previous.objectives.map(item => item.id === objective.id ? objective : item),
      checkIns: [entry, ...previous.checkIns],
    }));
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
              <Box sx={{ bgcolor: 'primary.main', color: 'primary.contrastText', borderRadius: 1, display: 'grid',
                placeItems: 'center', fontWeight: 800, width: 33, height: 33, flexShrink: 0, letterSpacing: '-.06em' }}>O</Box>
              <Box sx={{ display: { xs: 'none', md: 'block' }, textAlign: 'left' }}>
                <Typography variant="body2" fontWeight={750} lineHeight={1.2}>OKR Intelligent</Typography>
                <Typography variant="caption" color="text.secondary">Performance workspace</Typography>
              </Box>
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
                            color: activePage === id ? 'primary.main' : 'text.secondary' }}>
                          <Icon sx={{ fontSize: 19, flexShrink: 0 }} />
                          <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>{label}</Box>
                        </Button>
                      </Tooltip>
                    ))}
                  </Stack>
                </Box>
              ))}
            </Box>
            <Stack direction="row" sx={{ alignItems: 'center', gap: 1, minHeight: 62, borderTop: 1, borderColor: 'divider' }}>
              <Avatar sx={{ width: 30, height: 30, bgcolor: 'action.selected', color: 'primary.main', display: { xs: 'none', md: 'flex' } }}>
                {currentUser.name?.charAt(0) || 'U'}
              </Avatar>
              <Box sx={{ display: { xs: 'none', md: 'block' }, flex: 1, minWidth: 0 }}>
                <Typography noWrap variant="body2" fontWeight={650}>{currentUser.name}</Typography>
                <Typography noWrap variant="caption" color="text.secondary" component="div">{currentUser.role}</Typography>
              </Box>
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
                weeklyReminder={weeklyReminder && canCheckInThisCycle} />}
              {view === 'performance' && <MyPerformance user={currentUser} objectives={cycleObjectives} checkIns={checkIns} cycleName={cycle?.name} navigate={navigate}
                checkInsEnabled={canCheckInThisCycle} />}
              {inGoals && (
                <Page>
                  <PageHeader eyebrow="Workspace" title="Goals" description="Plan cycles, define outcomes, and connect work across teams." />
                  <Tabs value={view} onChange={(_, next) => navigate(next)} aria-label="Goals views"
                    variant="scrollable" sx={{ borderBottom: 1, borderColor: 'divider' }}>
                    <Tab label="Objectives" value="objectives" id="objectives-tab" aria-controls="goals-panel" />
                    <Tab label="Alignment" value="alignment" id="alignment-tab" aria-controls="goals-panel" />
                    <Tab label="Delegation" value="delegation" id="delegation-tab" aria-controls="goals-panel" />
                    <Tab label="Cycles" value="cycles" id="cycles-tab" aria-controls="goals-panel" />
                  </Tabs>
                  <Box role="tabpanel" id="goals-panel" aria-labelledby={view + '-tab'}>
                    {view !== 'cycles' && cycle && !canWrite && <Alert severity="info" variant="outlined" sx={{ mt: 2 }}>
                      {cycle.name} is {cycle.status.toLowerCase()}. Its goals are read-only.
                    </Alert>}
                    {view === 'objectives' && <OKRWorkspace embedded key={pageKey} currentUser={currentUser} objectives={objectives} cycles={cycles} users={people}
                      onObjectivesChange={canWrite ? setObjectives : undefined} workspaceCycleId={cycleId} onCycleChange={changeCycle}
                      initialObjectiveId={objectiveId} onOpenCheckIn={canCheckInThisCycle ? objective => navigate('check-ins', objective) : undefined}
                      onOpenAlignment={objective => navigate('alignment', objective)} />}
                    {view === 'alignment' && <OKRAlignment embedded key={pageKey} currentUser={currentUser} objectives={objectives} cycles={cycles}
                      onObjectivesChange={canWrite ? setObjectives : undefined} workspaceCycleId={cycleId} initialObjectiveId={objectiveId}
                      onOpenObjective={objective => navigate('objectives', objective)} />}
                    {view === 'delegation' && <Delegation embedded key={pageKey} currentUser={currentUser} objectives={objectives} people={people}
                      cycleId={cycleId} onObjectivesChange={canWrite ? setObjectives : undefined} onOpenObjective={objective => navigate('objectives', objective)} />}
                    {view === 'cycles' && <OKRCycles key={cycleId} currentUser={currentUser} cycles={cycles} objectives={objectives}
                      cycleId={cycleId} onChange={setCycles} onOpen={openCycle} />}
                  </Box>
                </Page>
              )}
              {view === 'check-ins' && <OKRCheckIns key={pageKey} currentUser={currentUser} objectives={objectives} cycles={cycles}
                checkIns={checkIns} onSaveCheckIn={canCheckInThisCycle ? saveCheckIn : undefined} onSaveFeedback={canCheckInThisCycle ? saveFeedback : undefined}
                workspaceCycleId={cycleId} initialObjectiveId={objectiveId} initialTab={tab ?? (canCheckInThisCycle ? undefined : 'history')}
                cycleStatus={cycle?.status} />}
              {view === 'users' && <OKRUserManagement currentUser={currentUser} users={people} onUsersChange={updatePeople}
                teamLeads={teamLeads} onTeamLeadChange={(department, id) => setTeamLeads(previous => ({ ...previous, [department]: id }))}
                canRemove={person => !objectives.some(goal => String(goal.ownerId) === String(person.id) ||
                  goal.keyResults.some(result => String(result.ownerId) === String(person.id)))} />}
              {view === 'settings' && <SettingsPage currentUser={currentUser} mode={mode} onModeChange={setMode}
                weeklyReminder={weeklyReminder} onReminderChange={setWeeklyReminder}
                onSaveProfile={name => setCurrentUser(previous => ({ ...previous, name }))} />}
            </Box>
          </Box>
        </Box>
      )}
    </ThemeProvider>
  );
}

import React, { useState } from 'react';
import { Box, Button, Chip, Divider, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material';
import ArrowForward from '@mui/icons-material/ArrowForward';
import { DeadlineBadge, PanelHeading, StatusBadge, healthStatus } from './design.jsx';

const stamp = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? Date.parse(value + 'T00:00:00Z') : NaN;
const dateLabel = value => new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(stamp(value)));
const quarters = ['Jan – Mar', 'Apr – Jun', 'Jul – Sep', 'Oct – Dec'];
const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function YearLine({ objectives, year, onOpenObjective }) {
  const yearStart = Date.UTC(year, 0, 1);
  const yearEnd = Date.UTC(year + 1, 0, 1);
  const yearLength = yearEnd - yearStart;
  const percent = value => 100 * (value - yearStart) / yearLength;
  const now = new Date();
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const items = objectives.filter(item => {
    const due = stamp(item.dueDate);
    const start = stamp(item.startDate);
    return Number.isFinite(due) && (Number.isFinite(start) && start <= due ? start < yearEnd && due >= yearStart : due >= yearStart && due < yearEnd);
  }).sort((a, b) => stamp(a.dueDate) - stamp(b.dueDate));
  return <Box sx={{ p: 2.5, borderBottom: 1, borderColor: 'divider' }}>
    <Typography component="h3" variant="subtitle1">Annual timeline</Typography>
    <Typography variant="body2" color="text.secondary" sx={{ mt: .5, mb: 1 }}>Each tube starts when the Objective is assigned and ends on the last day of its Cycle. Its fill shows objective progress; its color shows objective health. Select an objective for details.</Typography>
    <Stack direction="row" sx={{ gap: 1.5, flexWrap: 'wrap', mb: 2, alignItems: 'center' }}>
      {[["On Track", 'success.main'], ['At Risk', 'warning.main'], ['Off Track', 'error.main'], ['Completed', 'info.main']].map(([label, color]) => <Stack key={label} direction="row" sx={{ gap: .5, alignItems: 'center' }}><Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: color }} /><Typography variant="caption" color="text.secondary">{label}</Typography></Stack>)}
      <Typography variant="caption" color="text.secondary">Dot = start date not set</Typography>
    </Stack>
    <Box sx={{ overflowX: 'auto', pb: 1 }}>
      <Box sx={{ minWidth: 720 }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: '190px 1fr', alignItems: 'end' }}>
          <Typography variant="caption" color="text.secondary" sx={{ pb: 1, fontWeight: 700 }}>OBJECTIVE / OWNER</Typography>
          <Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)' }}>{quarters.map((quarter, index) => <Box key={quarter} sx={{ pl: 1, py: .5, borderLeft: 1, borderColor: 'divider' }}><Typography variant="caption" fontWeight={700}>Q{index + 1}</Typography></Box>)}</Box>
            <Box sx={{ position: 'relative', height: 30, borderBottom: 2, borderColor: 'text.secondary' }}>{months.map((month, index) => <Box key={month} sx={{ position: 'absolute', left: `${percent(Date.UTC(year, index, 1))}%`, bottom: 0, height: 23, borderLeft: 1, borderColor: 'divider', pl: .5 }}><Typography variant="caption" color="text.secondary">{month}</Typography></Box>)}</Box>
          </Box>
        </Box>
        {items.map(item => {
          const due = stamp(item.dueDate);
          const start = stamp(item.startDate);
          const hasStart = Number.isFinite(start) && start <= due;
          const visibleStart = hasStart ? Math.max(start, yearStart) : due;
          const visibleEnd = Math.min(due + 86400000, yearEnd);
          const left = Math.max(0, Math.min(100, percent(visibleStart)));
          const right = Math.max(0, Math.min(100, percent(visibleEnd)));
          const progress = Math.min(100, Math.max(0, Number(item.progress) || 0));
          const progressEnd = hasStart ? start + (due + 86400000 - start) * progress / 100 : due;
          const visibleFill = hasStart ? Math.max(0, Math.min(100, 100 * (progressEnd - visibleStart) / Math.max(visibleEnd - visibleStart, 1))) : 0;
          const effectiveStatus = healthStatus(item.status, item.dueDate, item.progress);
          const healthColor = ({ 'On Track': 'success.main', 'At Risk': 'warning.main', 'Off Track': 'error.main', Completed: 'info.main' })[effectiveStatus] || 'text.secondary';
          const dueQuarter = Math.floor(new Date(due).getUTCMonth() / 3) + 1;
          return <Box key={item.id} sx={{ display: 'grid', gridTemplateColumns: '190px 1fr', minHeight: 74, borderBottom: 1, borderColor: 'divider' }}>
            <Box sx={{ py: 1, pr: 2 }}><Button onClick={() => onOpenObjective(item)} sx={{ p: 0, minWidth: 0, textAlign: 'left', justifyContent: 'flex-start', lineHeight: 1.3, fontWeight: 700 }}>{item.title}</Button><Typography component="div" variant="caption" color="text.secondary">{item.ownerName || 'Unassigned'}</Typography></Box>
            <Box sx={{ position: 'relative', borderLeft: 1, borderColor: 'divider', backgroundImage: 'linear-gradient(to right, transparent calc(100% - 1px), rgba(128,128,128,.22) 1px)', backgroundSize: '25% 100%' }}>
              {today >= yearStart && today < yearEnd && <Box aria-hidden="true" sx={{ position: 'absolute', left: `${percent(today)}%`, height: '100%', borderLeft: '1px dashed', borderColor: 'text.secondary' }} />}
              <Box component="button" type="button" onClick={() => onOpenObjective(item)} aria-label={`${item.title}: ${hasStart ? `start ${dateLabel(item.startDate)}, ` : 'start date not set, '}due ${dateLabel(item.dueDate)}, Q${dueQuarter}, ${progress}% progress, ${item.status || 'health not set'}. View objective`} title={`${hasStart ? `${dateLabel(item.startDate)} – ` : 'Start date not set · '}Due ${dateLabel(item.dueDate)} (Q${dueQuarter}) · ${progress}% · ${item.status || 'Health not set'}`} sx={{ position: 'absolute', left: `${left}%`, width: hasStart ? `${Math.max(right - left, .8)}%` : 12, height: 16, top: 18, p: 0, overflow: 'hidden', border: 1, borderColor: healthColor, borderRadius: 8, bgcolor: 'action.hover', cursor: 'pointer', transform: hasStart ? 'none' : 'translateX(-50%)', '&:focus-visible': { outline: '2px solid', outlineColor: 'text.primary', outlineOffset: 3 } }}>
                <Box sx={{ width: hasStart ? `${visibleFill}%` : '100%', height: '100%', bgcolor: healthColor }} />
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ position: 'absolute', top: 38, left: 1 }}>Due Q{dueQuarter} {new Date(due).getUTCFullYear()} · {dateLabel(item.dueDate)} · {progress}% · {effectiveStatus}</Typography>
            </Box>
          </Box>;
        })}
        {!items.length && <Typography variant="body2" color="text.secondary" sx={{ py: 2 }}>No scheduled objectives in {year}.</Typography>}
      </Box>
    </Box>
    {today >= yearStart && today < yearEnd && <Typography variant="caption" color="text.secondary">Dashed line = today</Typography>}
  </Box>;
}

export default function ObjectiveTimeline({ objectives, onOpenObjective }) {
  const currentYear = new Date().getFullYear();
  const [year, setYear] = useState(currentYear);
  const dateYears = objectives.flatMap(item => [item.startDate, item.dueDate]).filter(value => Number.isFinite(stamp(value))).map(value => Number(value.slice(0, 4)));
  const years = [...new Set([currentYear - 1, currentYear, currentYear + 1, ...dateYears])].sort((a, b) => a - b);
  const undated = objectives.filter(item => !Number.isFinite(stamp(item.dueDate)));
  const dated = objectives.filter(item => Number.isFinite(stamp(item.dueDate)));

  return <Stack spacing={2} sx={{ mt: 2.5 }}>
    <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
      <PanelHeading title="Year at a glance" description="Explore objectives across all cycles. Objectives spanning multiple quarters appear in each relevant quarter."
        action={<TextField select size="small" label="Year" value={year} onChange={event => setYear(Number(event.target.value))} sx={{ minWidth: 105 }}>{years.map(option => <MenuItem key={option} value={option}>{option}</MenuItem>)}</TextField>} />
      <YearLine objectives={dated} year={year} onOpenObjective={onOpenObjective} />
      <Typography component="h3" variant="subtitle1" sx={{ px: 2.5, pt: 2.5 }}>Objectives by quarter</Typography>
      <Box sx={{ p: 2, display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' }, gap: 2 }}>
        {quarters.map((months, index) => {
          const quarterStart = Date.UTC(year, index * 3, 1);
          const nextQuarter = Date.UTC(year, index * 3 + 3, 1);
          const items = dated.filter(item => {
            const due = stamp(item.dueDate);
            const start = stamp(item.startDate);
            return Number.isFinite(start) && start <= due ? start < nextQuarter && due >= quarterStart : due >= quarterStart && due < nextQuarter;
          }).sort((a, b) => stamp(a.dueDate) - stamp(b.dueDate));
          return <Paper key={months} variant="outlined" sx={{ overflow: 'hidden', backgroundImage: 'none' }}>
            <Stack direction="row" sx={{ px: 2, py: 1.5, bgcolor: 'action.hover', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
              <Box><Typography fontWeight={750}>Q{index + 1} <Box component="span" sx={{ color: 'text.secondary', fontWeight: 400 }}>· {months}</Box></Typography><Typography variant="caption" color="text.secondary">{items.length} {items.length === 1 ? 'objective' : 'objectives'}</Typography></Box>
              {year === currentYear && index === Math.floor(new Date().getMonth() / 3) && <Chip size="small" color="primary" label="Current quarter" />}
            </Stack>
            <Stack divider={<Divider />}>
              {items.map(item => {
                const hasStart = Number.isFinite(stamp(item.startDate)) && stamp(item.startDate) <= stamp(item.dueDate);
                return <Box key={item.id} sx={{ p: 2 }}>
                  <Typography fontWeight={700} sx={{ overflowWrap: 'anywhere' }}>{item.title}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Owner: {item.ownerName || 'Unassigned'} · {item.department || 'No department'}</Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: .5 }}>{hasStart ? `${dateLabel(item.startDate)} – ${dateLabel(item.dueDate)}` : `Start date not set · Due ${dateLabel(item.dueDate)}`}</Typography>
                  {item.keyResults?.length > 0 && <Box sx={{ mt: 1, pl: 1.25, borderLeft: 2, borderColor: 'divider' }}><Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>KEY RESULTS</Typography>{item.keyResults.map(result => <Typography key={result.id} variant="body2" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>• {result.title}</Typography>)}</Box>}
                  <Stack direction="row" sx={{ gap: .75, flexWrap: 'wrap', mt: 1.25, alignItems: 'center' }}><DeadlineBadge dueDate={item.dueDate} status={item.status} /><StatusBadge status={item.status} dueDate={item.dueDate} progress={item.progress} /><Typography variant="caption" fontWeight={700}>Progress: {item.progress ?? 0}%</Typography></Stack>
                  <Button size="small" endIcon={<ArrowForward />} onClick={() => onOpenObjective(item)} sx={{ mt: 1, px: 0 }}>View objective</Button>
                </Box>;
              })}
              {!items.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>No scheduled objectives in this quarter.</Typography>}
            </Stack>
          </Paper>;
        })}
      </Box>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', px: 2.5, pb: 2 }}>Objectives without a start date appear only in the quarter they are due. A repeated objective is the same item, shown in each quarter it spans. Key results are listed under their objective; they do not have separate dates here.</Typography>
    </Paper>
    {undated.length > 0 && <Paper variant="outlined"><PanelHeading title="Without a due date" description="A manager can add dates to place these objectives in the year view." /><Stack divider={<Divider />}>{undated.map(item => <Stack key={item.id} direction="row" sx={{ p: 2, gap: 1, alignItems: 'center', justifyContent: 'space-between' }}><Box><Typography fontWeight={700}>{item.title}</Typography><Typography variant="caption" color="text.secondary">Owner: {item.ownerName || 'Unassigned'}</Typography></Box><Button size="small" onClick={() => onOpenObjective(item)}>View objective</Button></Stack>)}</Stack></Paper>}
  </Stack>;
}

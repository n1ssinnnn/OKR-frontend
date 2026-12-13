export const INITIAL_CYCLES = [
  { id: 'q1-2026', name: 'Q1 2026', type: 'Quarterly', status: 'Active', startDate: '2026-01-01', endDate: '2026-03-31' },
  { id: 'q2-2026', name: 'Q2 2026', type: 'Quarterly', status: 'Active', startDate: '2026-04-01', endDate: '2026-06-30' },
  { id: 'q3-2026', name: 'Q3 2026', type: 'Quarterly', status: 'Active', startDate: '2026-07-01', endDate: '2026-09-30' },
  { id: 'q4-2026', name: 'Q4 2026', type: 'Quarterly', status: 'Active', startDate: '2026-10-01', endDate: '2026-12-31' },
];

export function cycleForDueDate(cycles, dueDate) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate || '')) return null;
  const year = Number(dueDate.slice(0, 4));
  const month = Number(dueDate.slice(5, 7));
  if (month < 1 || month > 12) return null;
  const quarter = Math.floor((month - 1) / 3);
  const startMonth = quarter * 3 + 1;
  const endMonth = startMonth + 2;
  const pad = value => String(value).padStart(2, '0');
  const start = `${year}-${pad(startMonth)}-01`;
  const end = `${year}-${pad(endMonth)}-${new Date(Date.UTC(year, endMonth, 0)).getUTCDate()}`;
  return cycles.find(cycle => cycle.type === 'Quarterly' && cycle.startDate === start && cycle.endDate === end) || null;
}

export const NEXT_STATUS = { Draft: 'Active', Active: 'Closed', Closed: 'Archived' };
export const cycleIsWritable = cycle => Boolean(cycle && ['Draft', 'Active'].includes(cycle.status));
export const cycleIsActive = cycle => cycle?.status === 'Active';
export const canManageCycles = user => ['Executive', 'Admin'].includes(user?.role);

export const INITIAL_CYCLES = [
  { id: 'h1-2026', name: 'H1 2026', type: 'Half-year', status: 'Active', startDate: '2026-01-01', endDate: '2026-06-30' },
  { id: 'h2-2026', name: 'H2 2026', type: 'Half-year', status: 'Draft', startDate: '2026-07-01', endDate: '2026-12-31' },
];

export const NEXT_STATUS = { Draft: 'Active', Active: 'Closed', Closed: 'Archived' };
export const cycleIsWritable = cycle => Boolean(cycle && ['Draft', 'Active'].includes(cycle.status));
export const cycleIsActive = cycle => cycle?.status === 'Active';
export const canManageCycles = user => ['Executive', 'Admin'].includes(user?.role);

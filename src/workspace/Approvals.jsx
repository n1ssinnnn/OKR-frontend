import React, { useState } from 'react';
import { Alert, Box, Button, Chip, Divider, FormControlLabel, MenuItem, Paper, Stack, Switch, TextField, Typography } from '@mui/material';
import { Page, PageHeader, PanelHeading } from './design.jsx';

export default function Approvals({ user, people, requests, trusted, onTrust, onDecision }) {
  const [reason, setReason] = useState({});
  const manager = ['Executive', 'Admin', 'Manager', 'Team Lead'].includes(user.role);
  const reports = people.filter(person => String(person.managerId) === String(user.id));
  const assigned = requests.filter(item => String(item.reviewerId) === String(user.id));
  const mine = requests.filter(item => String(item.authorId) === String(user.id));
  return <Page sx={{ maxWidth: 1000 }}>
    <PageHeader eyebrow="Workspace" title="KR approvals" description="Review proposed changes and follow your requests." />
    <Stack spacing={2}>
      {manager && <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
        <Box sx={{ color: '#161616', background: ['Executive', 'Admin'].includes(user.role)
          ? 'linear-gradient(110deg, #B48632 0%, #E4C77F 45%, #CDA24E 100%)'
          : 'linear-gradient(110deg, #909BA8 0%, #D9E0E5 45%, #ABB7C2 100%)',
          '& .MuiTypography-body2': { color: '#303030' }, '& .MuiStack-root': { borderColor: 'rgba(0,0,0,.18)' } }}>
          <PanelHeading title="Requests for your review" description="Check the proposed changes before approving." />
        </Box>
        <Stack divider={<Divider />}>
          {assigned.map(request => <Box key={request.id} sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack spacing={2}>
              <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                <Typography fontWeight={700} sx={{ fontSize: '1.05rem' }}>{request.title}</Typography><Chip size="small" label={request.status} />
                {request.isSample && <Chip size="small" variant="outlined" label="Sample" />}
              </Stack>
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 1.5 }}>
                {[
                  ['SUBMITTED BY', request.authorName],
                  ['DEPARTMENT', people.find(person => String(person.id) === String(request.authorId))?.department || 'Not specified'],
                  ['SUBMITTED ON', new Date(request.createdAt).toLocaleString()],
                ].map(([label, value]) => <Box key={label} sx={{ px: 1.5, py: 1.25, border: 1, borderColor: 'divider', borderRadius: 1.5 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', fontWeight: 700, letterSpacing: '.06em' }}>{label}</Typography>
                  <Typography variant="body2" fontWeight={700} sx={{ mt: .5, overflowWrap: 'anywhere' }}>{value}</Typography>
                </Box>)}
              </Box>
              <Box>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: '.06em' }}>OBJECTIVE</Typography>
                <Typography fontWeight={700} sx={{ mt: .5 }}>{request.objectiveTitle}</Typography>
              </Box>
              <Box sx={{ p: 2, border: 1, borderColor: 'divider', borderLeft: 4, borderLeftColor: 'primary.main', borderRadius: 1.5, bgcolor: 'action.hover' }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: '.06em' }}>{request.type === 'add' ? 'PROPOSED KEY RESULT' : 'PROPOSED CHANGES'}</Typography>
                <Stack spacing={1} sx={{ mt: 1 }}>
                  {request.details.map((detail, index) => {
                    const change = detail.match(/^(.*):\s*(.*?)\s*→\s*(.*)$/);
                    return change ? <Box key={index} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
                      <Typography variant="body2" fontWeight={700}>{change[1]}</Typography>
                      <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <Chip size="small" variant="outlined" label={'Current: ' + change[2]} />
                        <Typography color="text.secondary" aria-hidden="true">→</Typography>
                        <Chip size="small" color="primary" label={'Proposed: ' + change[3]} />
                      </Stack>
                    </Box> : <Typography key={index} variant="body2">{detail}</Typography>;
                  })}
                </Stack>
              </Box>
              {request.reason && <Typography variant="body2" color="text.secondary">Decision note: {request.reason}</Typography>}
              {request.status === 'Pending' && <>
                <TextField size="small" label="Decision note" value={reason[request.id] ?? ''} onChange={event => setReason(previous => ({ ...previous, [request.id]: event.target.value }))} />
                <Stack direction="row" spacing={1}>
                  <Button variant="contained" onClick={() => onDecision(request.id, 'Approved', reason[request.id] ?? '')}>Approve</Button>
                  <Button color="error" onClick={() => onDecision(request.id, 'Rejected', reason[request.id] ?? '')}>Reject</Button>
                </Stack>
              </>}
            </Stack>
          </Box>)}
          {!assigned.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>No requests for review.</Typography>}
        </Stack>
      </Paper>}
      {manager && <Paper variant="outlined"><PanelHeading title="Team permissions" description="Allow direct reports to add and update key results without approval." />
        <Stack divider={<Divider />}>
          {reports.map(person => <Box key={person.id} sx={{ px: 2, py: 1 }}>
            <FormControlLabel control={<Switch checked={Boolean(trusted[person.id])} onChange={event => onTrust(person.id, event.target.checked)} />}
              label={person.name + (trusted[person.id] ? ' · Direct changes allowed' : ' · Approval required')} />
          </Box>)}
          {!reports.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>No direct reports.</Typography>}
        </Stack>
      </Paper>}
      <Paper variant="outlined"><PanelHeading title="My requests" />
        <Stack divider={<Divider />}>
          {mine.map(request => <Box key={request.id} sx={{ p: 2 }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
              <Box><Typography variant="body2" fontWeight={700}>{request.title}</Typography><Typography variant="caption" color="text.secondary">{request.objectiveTitle} · {new Date(request.createdAt).toLocaleString()}</Typography></Box>
              <Stack direction="row" spacing={1}>{request.isSample && <Chip size="small" variant="outlined" label="Sample" />}<Chip size="small" label={request.status} /></Stack>
            </Stack>
            {request.reason && <Typography variant="body2" sx={{ mt: 1 }}>Decision note: {request.reason}</Typography>}
          </Box>)}
          {!mine.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>Your submitted requests will appear here.</Typography>}
        </Stack>
      </Paper>
    </Stack>
  </Page>;
}

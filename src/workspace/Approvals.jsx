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
      {manager && <Paper variant="outlined"><PanelHeading title="Team permissions" description="Allow direct reports to add and update key results without approval." />
        <Stack divider={<Divider />}>
          {reports.map(person => <Box key={person.id} sx={{ px: 2, py: 1 }}>
            <FormControlLabel control={<Switch checked={Boolean(trusted[person.id])} onChange={event => onTrust(person.id, event.target.checked)} />}
              label={person.name + (trusted[person.id] ? ' · Direct changes allowed' : ' · Approval required')} />
          </Box>)}
          {!reports.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>No direct reports.</Typography>}
        </Stack>
      </Paper>}
      {manager && <Paper variant="outlined"><PanelHeading title="Requests for your review" description="Check the proposed changes before approving." />
        <Stack divider={<Divider />}>
          {assigned.map(request => <Box key={request.id} sx={{ p: 2 }}>
            <Stack spacing={1}>
              <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
                <Typography fontWeight={700}>{request.title}</Typography><Chip size="small" label={request.status} />
              </Stack>
              <Typography variant="body2" color="text.secondary">{request.authorName} · {request.objectiveTitle} · {new Date(request.createdAt).toLocaleString()}</Typography>
              {request.details.map((detail, index) => <Typography key={index} variant="body2">{detail}</Typography>)}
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
      <Paper variant="outlined"><PanelHeading title="My requests" />
        <Stack divider={<Divider />}>
          {mine.map(request => <Box key={request.id} sx={{ p: 2 }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
              <Box><Typography variant="body2" fontWeight={700}>{request.title}</Typography><Typography variant="caption" color="text.secondary">{request.objectiveTitle} · {new Date(request.createdAt).toLocaleString()}</Typography></Box>
              <Chip size="small" label={request.status} />
            </Stack>
            {request.reason && <Typography variant="body2" sx={{ mt: 1 }}>Decision note: {request.reason}</Typography>}
          </Box>)}
          {!mine.length && <Typography variant="body2" color="text.secondary" sx={{ p: 2 }}>Your submitted requests will appear here.</Typography>}
        </Stack>
      </Paper>
    </Stack>
  </Page>;
}

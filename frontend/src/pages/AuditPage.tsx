import { Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import { useMemo, useState } from 'react';
import { useLoad } from '../api/hooks';
import { ENTITY_LABELS, fmt, label, LoadState, Mono, PageHeader, Section, SimpleTag } from '../components/ui';

const TONE: Record<string, 'bad' | 'warn' | 'good' | 'info'> = {
  GUARD_BLOCKED: 'bad',
  REDUNDANCY_OVERRIDE: 'bad',
  GUARD_WARNING_ACCEPTED: 'warn',
  PLANNING_CONFLICT: 'warn',
  WO_CLOSED: 'good',
};

export function AuditPage() {
  const logs = useLoad((a) => a.audit.latest());
  const [query, setQuery] = useState('');
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (logs.data ?? []).filter(
      (l) => !q || `${l.action} ${l.actorEmail} ${l.details ?? ''}`.toLowerCase().includes(q),
    );
  }, [logs.data, query]);

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Journal d'audit"
        subtitle="Journal en ajout seul (protégé par trigger en base) : démarrages bloqués, dérogations, clôtures, changements de rôles."
      />
      <Section
        title="Derniers événements"
        actions={
          <TextField
            size="small"
            placeholder="Filtrer (action, acteur…)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            sx={{ width: 240 }}
          />
        }
      >
        <LoadState loading={logs.loading && !logs.data} error={logs.error} />
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell>Acteur</TableCell>
              <TableCell>Action</TableCell>
              <TableCell>Objet</TableCell>
              <TableCell>Détails</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((l) => (
              <TableRow key={l.id}>
                <TableCell>
                  <Mono>{fmt.dateTime(l.at)}</Mono>
                </TableCell>
                <TableCell>
                  <Mono>{l.actorEmail}</Mono>
                </TableCell>
                <TableCell>
                  <SimpleTag label={l.action} tone={TONE[l.action] ?? 'info'} />
                </TableCell>
                <TableCell>
                  <Mono>
                    {label(ENTITY_LABELS, l.entityType)}
                    {l.entityId ? ` #${l.entityId}` : ''}
                  </Mono>
                </TableCell>
                <TableCell sx={{ maxWidth: 460 }}>
                  <Typography variant="body2">{l.details}</Typography>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
    </Stack>
  );
}

import {
  Alert,
  Box,
  Button,
  MenuItem,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApi, useLoad } from '../api/hooks';
import type { WorkOrder, WorkOrderStatus } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { GuardDialog } from '../components/GuardDialog';
import {
  fmt,
  LoadState,
  Mono,
  PageHeader,
  PriorityTag,
  Section,
  TYPE_LABELS,
  WO_STATUS_LABELS,
  WorkOrderStatusTag,
} from '../components/ui';
import { VerdictChip, VerdictStripe } from '../components/VerdictChip';
import {
  AssignDialog,
  CloseWorkOrderDialog,
  CreateWorkOrderDialog,
  WorkOrderDrawer,
} from '../components/WorkOrderDialogs';

type Flash = { text: string; severity: 'success' | 'warning' | 'error' | 'info' };

const OPEN: WorkOrderStatus[] = ['CREATED', 'ASSIGNED', 'IN_PROGRESS'];

export function WorkOrdersPage() {
  const api = useApi();
  const { hasAnyRole } = useAuth();
  const isTechnician = hasAnyRole('TECHNICIAN') && !hasAnyRole('MAINTENANCE_MANAGER', 'ADMIN');
  const canManage = hasAnyRole('MAINTENANCE_MANAGER', 'ADMIN');
  const [mine, setMine] = useState(isTechnician);
  const [statusFilter, setStatusFilter] = useState<'OPEN' | WorkOrderStatus | 'ALL'>('OPEN');
  const [query, setQuery] = useState('');
  const orders = useLoad((a) => a.workOrders.list(mine), [mine]);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [creating, setCreating] = useState(false);
  const [starting, setStarting] = useState<WorkOrder | null>(null);
  const [assigning, setAssigning] = useState<WorkOrder | null>(null);
  const [closing, setClosing] = useState<WorkOrder | null>(null);
  const [params, setParams] = useSearchParams();
  const wo = params.get('wo');
  const detailId = wo && /^\d+$/.test(wo) ? Number(wo) : null;
  const setDetailId = (id: number | null) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (id === null) next.delete('wo');
        else next.set('wo', String(id));
        return next;
      },
      { replace: true },
    );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (orders.data ?? []).filter((wo) => {
      const statusOk =
        statusFilter === 'ALL' || (statusFilter === 'OPEN' ? OPEN.includes(wo.status) : wo.status === statusFilter);
      const queryOk =
        !q ||
        wo.reference.toLowerCase().includes(q) ||
        wo.equipmentCode.toLowerCase().includes(q) ||
        wo.title.toLowerCase().includes(q);
      return statusOk && queryOk;
    });
  }, [orders.data, statusFilter, query]);

  function done(text: string, severity: Flash['severity'] = 'success') {
    setFlash({ text, severity });
    orders.reload();
  }

  async function cancel(wo: WorkOrder) {
    const reason = window.prompt(`Motif d'annulation de ${wo.reference} ?`);
    if (reason === null) return;
    try {
      await api.workOrders.cancel(wo.id, reason);
      done(`${wo.reference} annulé.`, 'info');
    } catch (e) {
      setFlash({ text: (e as Error).message, severity: 'error' });
    }
  }

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Ordres de travail"
        subtitle="Avant chaque démarrage avec mise à l'arrêt, le garde-fou évalue le groupe de redondance : VERT, ORANGE (confirmation) ou ROUGE (dérogation du responsable)."
        actions={
          <Button variant="contained" onClick={() => setCreating(true)}>
            Nouvel OT
          </Button>
        }
      />

      {flash && (
        <Alert severity={flash.severity} onClose={() => setFlash(null)}>
          {flash.text}
        </Alert>
      )}

      <Section
        title={
          <Tabs value={mine ? 'mine' : 'all'} onChange={(_, v) => setMine(v === 'mine')} sx={{ minHeight: 0 }}>
            <Tab value="all" label="Tous les OT" sx={{ minHeight: 0, py: 1 }} />
            <Tab value="mine" label="Mes OT" sx={{ minHeight: 0, py: 1 }} />
          </Tabs>
        }
        actions={
          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField
              size="small"
              placeholder="Rechercher (réf., équipement…)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              sx={{ width: 230 }}
            />
            <TextField
              select
              size="small"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              sx={{ width: 150 }}
            >
              <MenuItem value="OPEN">Ouverts</MenuItem>
              <MenuItem value="ALL">Tous statuts</MenuItem>
              {Object.entries(WO_STATUS_LABELS).map(([k, v]) => (
                <MenuItem key={k} value={k}>
                  {v}
                </MenuItem>
              ))}
            </TextField>
          </Box>
        }
      >
        <LoadState loading={orders.loading && !orders.data} error={orders.error} />
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell width={12} />
              <TableCell>Référence</TableCell>
              <TableCell>Équipement</TableCell>
              <TableCell>Intitulé</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Priorité</TableCell>
              <TableCell>Statut</TableCell>
              <TableCell>Technicien</TableCell>
              <TableCell>Verdict</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((wo) => (
              <TableRow key={wo.id} hover sx={{ cursor: 'pointer' }} onClick={() => setDetailId(wo.id)}>
                <TableCell sx={{ p: 0, width: 8 }}>
                  {wo.guardVerdict && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 1 }}>
                      <VerdictStripe verdict={wo.guardVerdict} />
                    </Box>
                  )}
                </TableCell>
                <TableCell>
                  <Mono strong>{wo.reference}</Mono>
                </TableCell>
                <TableCell>
                  <Mono>{wo.equipmentCode}</Mono>
                </TableCell>
                <TableCell sx={{ maxWidth: 260 }}>
                  <Typography variant="body2" noWrap title={wo.title}>
                    {wo.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {wo.requiresOutage ? 'Arrêt requis · ' : ''}
                    {fmt.day(wo.plannedStart ?? wo.createdAt)}
                  </Typography>
                </TableCell>
                <TableCell>{TYPE_LABELS[wo.type]}</TableCell>
                <TableCell>
                  <PriorityTag priority={wo.priority} />
                </TableCell>
                <TableCell>
                  <WorkOrderStatusTag status={wo.status} />
                </TableCell>
                <TableCell>{wo.assigneeName ?? '—'}</TableCell>
                <TableCell>{wo.guardVerdict ? <VerdictChip verdict={wo.guardVerdict} /> : '—'}</TableCell>
                <TableCell align="right" onClick={(e) => e.stopPropagation()} sx={{ whiteSpace: 'nowrap' }}>
                  {canManage && (wo.status === 'CREATED' || wo.status === 'ASSIGNED') && (
                    <Button size="small" onClick={() => setAssigning(wo)}>
                      Assigner
                    </Button>
                  )}
                  {(wo.status === 'CREATED' || wo.status === 'ASSIGNED') && (
                    <Button size="small" variant="contained" onClick={() => setStarting(wo)} sx={{ ml: 0.5 }}>
                      Démarrer
                    </Button>
                  )}
                  {wo.status === 'IN_PROGRESS' && (
                    <Button size="small" variant="contained" color="success" onClick={() => setClosing(wo)}>
                      Clôturer
                    </Button>
                  )}
                  {canManage && OPEN.includes(wo.status) && (
                    <Button size="small" color="inherit" onClick={() => cancel(wo)} sx={{ ml: 0.5 }}>
                      Annuler
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {!orders.loading && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={10}>
                  <Typography variant="body2" color="text.secondary" sx={{ py: 2, textAlign: 'center' }}>
                    Aucun ordre de travail pour ce filtre.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Section>

      <GuardDialog
        workOrder={starting}
        onClose={() => setStarting(null)}
        onStarted={(_, message) => {
          setStarting(null);
          done(message);
        }}
      />
      <CreateWorkOrderDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(wo) => {
          setCreating(false);
          done(`${wo.reference} créé.`);
        }}
      />
      <AssignDialog
        workOrder={assigning}
        onClose={() => setAssigning(null)}
        onDone={(wo) => {
          setAssigning(null);
          done(`${wo.reference} assigné à ${wo.assigneeName}.`);
        }}
      />
      <CloseWorkOrderDialog
        workOrder={closing}
        onClose={() => setClosing(null)}
        onDone={(d) => {
          setClosing(null);
          done(
            `${d.workOrder.reference} clôturé · coût ${fmt.mad(
              (d.intervention?.laborCost ?? 0) + (d.intervention?.partsCost ?? 0),
            )} · rapport réinjecté dans la base documentaire.`,
          );
        }}
      />
      <WorkOrderDrawer workOrderId={detailId} onClose={() => setDetailId(null)} />
    </Stack>
  );
}

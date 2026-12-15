import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Drawer,
  FormControlLabel,
  IconButton,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import { Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useApi, useLoad } from '../api/hooks';
import type { Priority, WorkOrder, WorkOrderDetail, WorkOrderType } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import {
  fmt,
  LoadState,
  Mono,
  PRIORITY_LABELS,
  PriorityTag,
  TYPE_LABELS,
  WorkOrderStatusTag,
} from './ui';
import { VerdictChip } from './VerdictChip';
import { c } from '../tokens';

function useSubmit() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(action: () => Promise<void>) {
    setSubmitting(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }
  return { submitting, error, run, setError };
}

export function CreateWorkOrderDialog({
  open,
  onClose,
  onCreated,
  defaultEquipmentId,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (wo: WorkOrder) => void;
  defaultEquipmentId?: number;
}) {
  const api = useApi();
  const { hasAnyRole } = useAuth();
  const canAssign = hasAnyRole('MAINTENANCE_MANAGER', 'ADMIN');
  const equipments = useLoad((a) => a.assets.equipments());
  const technicians = useLoad((a) => a.workOrders.technicians());
  const [equipmentId, setEquipmentId] = useState<number | ''>(defaultEquipmentId ?? '');
  const [type, setType] = useState<WorkOrderType>('CORRECTIVE');
  const [priority, setPriority] = useState<Priority>('HIGH');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [requiresOutage, setRequiresOutage] = useState(true);
  const [assigneeId, setAssigneeId] = useState<number | ''>('');
  const { submitting, error, run } = useSubmit();

  useEffect(() => {
    if (open) setEquipmentId(defaultEquipmentId ?? '');
  }, [open, defaultEquipmentId]);

  const valid = equipmentId !== '' && title.trim().length > 2;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Nouvel ordre de travail</DialogTitle>
      <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField
          select
          label="Équipement"
          value={equipmentId}
          onChange={(e) => setEquipmentId(Number(e.target.value))}
        >
          {(equipments.data ?? []).map((e) => (
            <MenuItem key={e.id} value={e.id}>
              {e.code}, {e.name}
            </MenuItem>
          ))}
        </TextField>
        <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
          <TextField select label="Type" value={type} onChange={(e) => setType(e.target.value as WorkOrderType)}>
            {Object.entries(TYPE_LABELS).map(([k, v]) => (
              <MenuItem key={k} value={k}>
                {v}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Priorité"
            value={priority}
            onChange={(e) => setPriority(e.target.value as Priority)}
          >
            {Object.entries(PRIORITY_LABELS).map(([k, v]) => (
              <MenuItem key={k} value={k}>
                {v}
              </MenuItem>
            ))}
          </TextField>
        </Box>
        <TextField label="Titre" value={title} onChange={(e) => setTitle(e.target.value)} />
        <TextField
          label="Description / symptômes"
          multiline
          minRows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
        {canAssign && (
          <TextField
            select
            label="Technicien (optionnel)"
            value={assigneeId}
            onChange={(e) => setAssigneeId(e.target.value === '' ? '' : Number(e.target.value))}
          >
            <MenuItem value="">Non assigné</MenuItem>
            {(technicians.data ?? []).map((t) => (
              <MenuItem key={t.id} value={t.id}>
                {t.fullName}
              </MenuItem>
            ))}
          </TextField>
        )}
        <FormControlLabel
          control={<Checkbox checked={requiresOutage} onChange={(e) => setRequiresOutage(e.target.checked)} />}
          label="L'intervention impose l'arrêt de l'équipement (contrôle de redondance au démarrage)"
        />
        {error && <Alert severity="error">{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Annuler</Button>
        <Button
          variant="contained"
          disabled={!valid || submitting}
          onClick={() =>
            run(async () => {
              const wo = await api.workOrders.create({
                equipmentId: Number(equipmentId),
                type,
                priority,
                title: title.trim(),
                description: description.trim() || undefined,
                requiresOutage,
                assigneeId: assigneeId === '' ? null : assigneeId,
              });
              setTitle('');
              setDescription('');
              onCreated(wo);
            })
          }
        >
          Créer
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function AssignDialog({
  workOrder,
  onClose,
  onDone,
}: {
  workOrder: WorkOrder | null;
  onClose: () => void;
  onDone: (wo: WorkOrder) => void;
}) {
  const api = useApi();
  const technicians = useLoad((a) => a.workOrders.technicians());
  const [assigneeId, setAssigneeId] = useState<number | ''>('');
  const { submitting, error, run } = useSubmit();

  useEffect(() => {
    setAssigneeId(workOrder?.assigneeId ?? '');
  }, [workOrder]);

  return (
    <Dialog open={workOrder !== null} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Assigner {workOrder?.reference}</DialogTitle>
      <DialogContent dividers>
        <TextField
          select
          fullWidth
          label="Technicien"
          value={assigneeId}
          onChange={(e) => setAssigneeId(Number(e.target.value))}
        >
          {(technicians.data ?? []).map((t) => (
            <MenuItem key={t.id} value={t.id}>
              {t.fullName}
            </MenuItem>
          ))}
        </TextField>
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Annuler</Button>
        <Button
          variant="contained"
          disabled={assigneeId === '' || submitting}
          onClick={() => run(async () => onDone(await api.workOrders.assign(workOrder!.id, Number(assigneeId))))}
        >
          Assigner
        </Button>
      </DialogActions>
    </Dialog>
  );
}

type PartLine = { partId: number | ''; quantity: number };

export function CloseWorkOrderDialog({
  workOrder,
  onClose,
  onDone,
}: {
  workOrder: WorkOrder | null;
  onClose: () => void;
  onDone: (detail: WorkOrderDetail) => void;
}) {
  const api = useApi();
  const codes = useLoad((a) => a.workOrders.failureCodes());
  const parts = useLoad((a) => a.stock.parts());
  const [failureCodeId, setFailureCodeId] = useState<number | ''>('');
  const [report, setReport] = useState('');
  const [lines, setLines] = useState<PartLine[]>([]);
  const { submitting, error, run } = useSubmit();

  useEffect(() => {
    setFailureCodeId('');
    setReport('');
    setLines([]);
  }, [workOrder]);

  const corrective = workOrder?.type === 'CORRECTIVE';
  const valid = report.trim().length >= 10 && (!corrective || failureCodeId !== '');

  return (
    <Dialog open={workOrder !== null} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        Clôturer {workOrder?.reference}
        <Typography variant="body2" color="text.secondary">
          Le rapport est réinjecté dans la base documentaire de l'assistant.
        </Typography>
      </DialogTitle>
      <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField
          select
          label={corrective ? 'Code panne (obligatoire)' : 'Code panne (optionnel)'}
          value={failureCodeId}
          onChange={(e) => setFailureCodeId(e.target.value === '' ? '' : Number(e.target.value))}
        >
          {!corrective && <MenuItem value="">Aucun</MenuItem>}
          {(codes.data ?? []).map((c) => (
            <MenuItem key={c.id} value={c.id}>
              {c.code}, {c.label}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Rapport d'intervention"
          multiline
          minRows={4}
          value={report}
          onChange={(e) => setReport(e.target.value)}
          helperText="Constat, cause, actions réalisées (10 caractères minimum)"
        />
        <Box>
          <Typography variant="body2" sx={{ fontWeight: 600, mb: 1 }}>
            Pièces consommées
          </Typography>
          {lines.map((line, i) => (
            <Box key={i} sx={{ display: 'flex', gap: 1, mb: 1, alignItems: 'center' }}>
              <TextField
                select
                size="small"
                label="Pièce"
                sx={{ flex: 1 }}
                value={line.partId}
                onChange={(e) =>
                  setLines(lines.map((l, j) => (j === i ? { ...l, partId: Number(e.target.value) } : l)))
                }
              >
                {(parts.data ?? []).map((p) => (
                  <MenuItem key={p.id} value={p.id} disabled={p.quantityOnHand === 0}>
                    {p.reference}, {p.name} (stock {p.quantityOnHand})
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                size="small"
                type="number"
                label="Qté"
                sx={{ width: 90 }}
                value={line.quantity}
                onChange={(e) =>
                  setLines(lines.map((l, j) => (j === i ? { ...l, quantity: Math.max(1, Number(e.target.value)) } : l)))
                }
              />
              <IconButton aria-label="Retirer" onClick={() => setLines(lines.filter((_, j) => j !== i))}>
                <Trash2 size={16} strokeWidth={1.75} />
              </IconButton>
            </Box>
          ))}
          <Button size="small" onClick={() => setLines([...lines, { partId: '', quantity: 1 }])}>
            Ajouter une pièce
          </Button>
        </Box>
        {error && <Alert severity="error">{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Annuler</Button>
        <Button
          variant="contained"
          color="success"
          disabled={!valid || submitting}
          onClick={() =>
            run(async () => {
              const detail = await api.workOrders.close(workOrder!.id, {
                failureCodeId: failureCodeId === '' ? null : failureCodeId,
                report: report.trim(),
                parts: lines
                  .filter((l) => l.partId !== '')
                  .map((l) => ({ partId: Number(l.partId), quantity: l.quantity })),
              });
              onDone(detail);
            })
          }
        >
          Clôturer
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export function WorkOrderDrawer({ workOrderId, onClose }: { workOrderId: number | null; onClose: () => void }) {
  const detail = useLoad((a) => (workOrderId ? a.workOrders.detail(workOrderId) : Promise.resolve(undefined)), [
    workOrderId,
  ]);
  const d = detail.data;
  const wo = d?.workOrder;

  return (
    <Drawer anchor="right" open={workOrderId !== null} onClose={onClose}>
      <Box sx={{ width: { xs: '100vw', sm: 460 }, p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Typography variant="h6" sx={{ flex: 1 }}>
            {wo?.reference ?? 'Ordre de travail'}
          </Typography>
          <IconButton onClick={onClose} aria-label="Fermer">
            <X size={18} strokeWidth={1.75} />
          </IconButton>
        </Box>
        <LoadState loading={detail.loading} error={detail.error} />
        {wo && (
          <>
            <Box>
              <Typography sx={{ fontWeight: 600 }}>{wo.title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {wo.equipmentCode}, {wo.equipmentName}
                {wo.groupCode ? `, groupe ${wo.groupCode}` : ''}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
              <WorkOrderStatusTag status={wo.status} />
              <PriorityTag priority={wo.priority} />
              {wo.guardVerdict && <VerdictChip verdict={wo.guardVerdict} />}
            </Box>
            {wo.description && <Typography variant="body2">{wo.description}</Typography>}
            <Box sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 2, rowGap: 0.5 }}>
              <Info label="Type" value={TYPE_LABELS[wo.type]} />
              <Info label="Arrêt requis" value={wo.requiresOutage ? 'Oui' : 'Non'} />
              <Info label="Technicien" value={wo.assigneeName ?? '—'} />
              <Info label="Affecté par" value={wo.assignedByName ?? '—'} />
              <Info label="Créé" value={fmt.dateTime(wo.createdAt)} />
              <Info label="Démarré" value={fmt.dateTime(wo.startedAt)} />
              <Info label="Clôturé" value={fmt.dateTime(wo.closedAt)} />
            </Box>
            {d.conflicts.length > 0 && (
              <Alert severity="warning">
                Conflit de planification sur le groupe : {d.conflicts.join(', ')}
              </Alert>
            )}
            {d.intervention && (
              <Box sx={{ p: 2, bgcolor: c.subtle, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                <Typography sx={{ fontWeight: 600, mb: 1 }}>Intervention</Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 2, rowGap: 0.5, mb: 1 }}>
                  <Info label="Code panne" value={d.intervention.failureCode ?? '—'} />
                  <Info label="Main d'œuvre" value={`${fmt.num(d.intervention.laborHours, ' h')}, ${fmt.mad(d.intervention.laborCost)}`} />
                  <Info label="Pièces" value={fmt.mad(d.intervention.partsCost)} />
                </Box>
                {d.intervention.parts.map((p) => (
                  <Typography key={p.reference} variant="body2">
                    {p.quantity} × {p.reference} ({fmt.mad(p.unitCost)})
                  </Typography>
                ))}
                <Typography variant="body2" sx={{ mt: 1, whiteSpace: 'pre-wrap' }}>
                  {d.intervention.report}
                </Typography>
              </Box>
            )}
            {wo.status !== 'DONE' && wo.status !== 'CANCELLED' && (
              <Button
                component={RouterLink}
                to={`/assistant?equipmentId=${wo.equipmentId}&workOrderId=${wo.id}`}
                variant="outlined"
              >
                Demander à l'assistant (contexte {wo.equipmentCode})
              </Button>
            )}
          </>
        )}
      </Box>
    </Drawer>
  );
}

const MIN_CANCEL_REASON = 15;

export function CancelWorkOrderDialog({
  workOrder,
  onClose,
  onDone,
}: {
  workOrder: WorkOrder | null;
  onClose: () => void;
  onDone: (wo: WorkOrder) => void;
}) {
  const api = useApi();
  const { submitting, error, run } = useSubmit();
  const [reason, setReason] = useState('');

  useEffect(() => {
    setReason('');
  }, [workOrder]);

  const longEnough = reason.trim().length >= MIN_CANCEL_REASON;
  const stopped = workOrder?.status === 'IN_PROGRESS' && workOrder.requiresOutage;

  return (
    <Dialog open={workOrder !== null} onClose={submitting ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Annuler {workOrder?.reference}</DialogTitle>
      <DialogContent>
        {workOrder && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 0.5 }}>
            <Typography variant="body2" color="text.secondary">
              {workOrder.equipmentCode} · {workOrder.title}. Le motif est conservé dans le journal d'audit.
              {stopped ? " L'équipement redevient opérationnel." : ''}
            </Typography>
            <TextField
              autoFocus
              label="Motif"
              multiline
              minRows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Essai reporté : un autre équipement du même groupe est déjà arrêté, la marge de redondance ne le permet plus."
              helperText={`${reason.trim().length} / ${MIN_CANCEL_REASON} caractères minimum`}
              error={reason.length > 0 && !longEnough}
            />
            {error && <Alert severity="error">{error}</Alert>}
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={submitting}>
          Revenir
        </Button>
        <Button
          variant="contained"
          color="error"
          disabled={!longEnough || submitting || !workOrder}
          onClick={() =>
            run(async () => {
              if (!workOrder) return;
              onDone(await api.workOrders.cancel(workOrder.id, reason.trim()));
            })
          }
        >
          Confirmer l'annulation
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2">
        <Mono>{value}</Mono>
      </Typography>
    </>
  );
}

import {
  Alert,
  Box,
  Button,
  Drawer,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApi, useLoad } from '../api/hooks';
import type { EquipmentStatus, GroupState, Notification } from '../api/types';
import { useRealtimeEvent } from '../realtime/realtime';
import {
  CATEGORY_LABELS,
  CRITICALITY_LABELS,
  EQUIPMENT_STATUS_LABELS,
  EquipmentStatusTag,
  fmt,
  label,
  LoadState,
  MODE_LABELS,
  Mono,
  PageHeader,
  Section,
  TYPE_LABELS,
  WorkOrderStatusTag,
} from '../components/ui';
import { VerdictChip, VerdictStripe } from '../components/VerdictChip';
import { CreateWorkOrderDialog } from '../components/WorkOrderDialogs';

export function PatrimoinePage() {
  const equipments = useLoad((a) => a.assets.equipments());
  const groups = useLoad((a) => a.redundancy.groups());
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('ALL');
  const [params, setParams] = useSearchParams();
  const eq = params.get('eq');
  const selected = eq && /^\d+$/.test(eq) ? Number(eq) : null;
  const groupFilter = params.get('group');

  const setParam = (key: 'eq' | 'group', value: string | null) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === null) next.delete(key);
        else next.set(key, value);
        return next;
      },
      { replace: key === 'eq' },
    );

  const categories = useMemo(
    () => Array.from(new Set((equipments.data ?? []).map((e) => e.category))).sort(),
    [equipments.data],
  );
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (equipments.data ?? []).filter(
      (e) =>
        (category === 'ALL' || e.category === category) &&
        (!groupFilter || e.groupCode === groupFilter) &&
        (!q || `${e.code} ${e.name} ${e.zoneName} ${e.modelLabel}`.toLowerCase().includes(q)),
    );
  }, [equipments.data, query, category, groupFilter]);

  function refresh() {
    equipments.reload();
    groups.reload();
  }

  useRealtimeEvent<Notification>('notification', (n) => {
    if (n.kind.startsWith('REDUNDANCY_')) refresh();
  });

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Patrimoine"
        subtitle="Inventaire AtlasDC et état en temps réel des groupes de redondance (un équipement compte comme disponible s'il est opérationnel ou dégradé)."
      />

      <LoadState loading={groups.loading && !groups.data} error={groups.error} />
      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', lg: 'repeat(5, 1fr)' } }}>
        {(groups.data ?? []).map((g) => (
          <GroupCard
            key={g.id}
            group={g}
            selected={g.code === groupFilter}
            onSelect={() => setParam('group', g.code === groupFilter ? null : g.code)}
          />
        ))}
      </Box>

      <Section
        title={groupFilter ? `Équipements du groupe ${groupFilter} (${rows.length})` : `Équipements (${rows.length})`}
        actions={
          <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
            {groupFilter && (
              <Button size="small" onClick={() => setParam('group', null)}>
                Tous les groupes
              </Button>
            )}
            <TextField
              size="small"
              placeholder="Rechercher"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              sx={{ width: 200 }}
            />
            <TextField
              select
              size="small"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              sx={{ width: 210 }}
            >
              <MenuItem value="ALL">Toutes familles</MenuItem>
              {categories.map((c) => (
                <MenuItem key={c} value={c}>
                  {label(CATEGORY_LABELS, c)}
                </MenuItem>
              ))}
            </TextField>
          </Box>
        }
      >
        <LoadState loading={equipments.loading && !equipments.data} error={equipments.error} />
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Code</TableCell>
              <TableCell>Équipement</TableCell>
              <TableCell>Zone</TableCell>
              <TableCell>Modèle</TableCell>
              <TableCell>Groupe</TableCell>
              <TableCell>Criticité</TableCell>
              <TableCell>Statut</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rows.map((e) => (
              <TableRow key={e.id} hover selected={e.id === selected} sx={{ cursor: 'pointer' }} onClick={() => setParam('eq', String(e.id))}>
                <TableCell>
                  <Mono strong>{e.code}</Mono>
                </TableCell>
                <TableCell>{e.name}</TableCell>
                <TableCell>{e.zoneName}</TableCell>
                <TableCell>{e.modelLabel}</TableCell>
                <TableCell>
                  <Mono>{e.groupCode ?? '—'}</Mono>
                </TableCell>
                <TableCell>{label(CRITICALITY_LABELS, e.criticality)}</TableCell>
                <TableCell>
                  <EquipmentStatusTag status={e.status} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>

      <EquipmentDrawer equipmentId={selected} onClose={() => setParam('eq', null)} onChanged={refresh} />
    </Stack>
  );
}

function GroupCard({ group, selected, onSelect }: { group: GroupState; selected: boolean; onSelect: () => void }) {
  return (
    <Paper
      component="button"
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      title={selected ? 'Afficher tous les équipements' : `Filtrer les équipements du groupe ${group.code}`}
      sx={{
        p: 2,
        display: 'flex',
        gap: 1.5,
        textAlign: 'left',
        font: 'inherit',
        color: 'inherit',
        cursor: 'pointer',
        border: '1px solid',
        borderColor: selected ? '#27348B' : 'divider',
        boxShadow: selected ? '0 0 0 2px rgba(21,101,168,0.25)' : undefined,
        '&:hover': { borderColor: '#27348B' },
      }}
    >
      <VerdictStripe verdict={group.state} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
          <Typography className="mono" sx={{ fontWeight: 700, fontSize: '0.9rem', flex: 1 }}>
            {group.code}
          </Typography>
          <VerdictChip verdict={group.state} />
        </Box>
        <Typography variant="body2" color="text.secondary" noWrap title={group.name}>
          {group.name}
        </Typography>
        <Typography className="mono" sx={{ fontSize: '1.4rem', fontWeight: 700, mt: 0.5 }}>
          {group.availableCount}/{group.totalCount}
          <Typography component="span" className="mono" color="text.secondary" sx={{ fontSize: '0.8rem', ml: 1 }}>
            N={group.requiredCount} · {label(MODE_LABELS, group.mode)}
          </Typography>
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, mt: 0.75 }}>
          {group.members.map((m) => (
            <Box
              key={m.code}
              title={EQUIPMENT_STATUS_LABELS[m.status]}
              sx={{
                width: 10,
                height: 10,
                borderRadius: '2px',
                bgcolor: m.available ? (m.status === 'DEGRADED' ? '#C77700' : '#1E8E5A') : '#C62E2E',
              }}
            />
          ))}
        </Box>
      </Box>
    </Paper>
  );
}

function EquipmentDrawer({
  equipmentId,
  onClose,
  onChanged,
}: {
  equipmentId: number | null;
  onClose: () => void;
  onChanged: () => void;
}) {
  const api = useApi();
  const detail = useLoad((a) => (equipmentId ? a.assets.equipment(equipmentId) : Promise.resolve(undefined)), [
    equipmentId,
  ]);
  const [status, setStatus] = useState<EquipmentStatus | ''>('');
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [info, setInfo] = useState<string | null>(null);
  const d = detail.data;

  async function changeStatus() {
    if (!equipmentId || !status) return;
    setError(null);
    try {
      await api.assets.setStatus(equipmentId, status, 'Changement manuel depuis le patrimoine');
      setStatus('');
      detail.reload();
      onChanged();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Drawer anchor="right" open={equipmentId !== null} onClose={onClose}>
      <Box sx={{ width: { xs: '100vw', sm: 520 }, p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Typography variant="h6" className="mono" sx={{ flex: 1 }}>
            {d?.equipment.code ?? 'Équipement'}
          </Typography>
          <IconButton onClick={onClose} aria-label="Fermer">
            <CloseIcon />
          </IconButton>
        </Box>
        <LoadState loading={detail.loading} error={detail.error} />
        {d && (
          <>
            <Box>
              <Typography sx={{ fontWeight: 600 }}>{d.equipment.name}</Typography>
              <Typography variant="body2" color="text.secondary">
                {d.equipment.modelLabel} · {d.equipment.zoneName}
                {d.equipment.serialNumber ? ` · S/N ${d.equipment.serialNumber}` : ''}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Mis en service le {fmt.day(d.equipment.commissionedOn)}
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <EquipmentStatusTag status={d.equipment.status} />
              <Box sx={{ flex: 1 }} />
              <TextField
                select
                size="small"
                label="Nouveau statut"
                value={status}
                onChange={(e) => setStatus(e.target.value as EquipmentStatus)}
                sx={{ width: 170 }}
              >
                {Object.entries(EQUIPMENT_STATUS_LABELS)
                  .filter(([k]) => k !== d.equipment.status)
                  .map(([k, v]) => (
                    <MenuItem key={k} value={k}>
                      {v}
                    </MenuItem>
                  ))}
              </TextField>
              <Button size="small" variant="outlined" disabled={!status} onClick={changeStatus}>
                Appliquer
              </Button>
            </Box>
            {error && <Alert severity="error">{error}</Alert>}
            {info && (
              <Alert severity="success" onClose={() => setInfo(null)}>
                {info}
              </Alert>
            )}
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1.5 }}>
              <Paper sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary">
                  Main d'œuvre cumulée
                </Typography>
                <Typography className="mono" sx={{ fontWeight: 700 }}>
                  {fmt.mad(d.totalLaborCost)}
                </Typography>
              </Paper>
              <Paper sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary">
                  Pièces cumulées
                </Typography>
                <Typography className="mono" sx={{ fontWeight: 700 }}>
                  {fmt.mad(d.totalPartsCost)}
                </Typography>
              </Paper>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Typography sx={{ fontWeight: 600, flex: 1 }}>Historique ({d.history.length})</Typography>
              <Button size="small" variant="contained" onClick={() => setCreating(true)}>
                Créer un OT
              </Button>
            </Box>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Réf.</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Panne</TableCell>
                  <TableCell>Statut</TableCell>
                  <TableCell align="right">Coût</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {d.history.map((h) => (
                  <TableRow key={h.workOrderId}>
                    <TableCell>
                      <Mono>{h.reference}</Mono>
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        {fmt.day(h.closedAt ?? h.createdAt)}
                      </Typography>
                    </TableCell>
                    <TableCell>{TYPE_LABELS[h.type]}</TableCell>
                    <TableCell>
                      <Mono>{h.failureCode ?? '—'}</Mono>
                    </TableCell>
                    <TableCell>
                      <WorkOrderStatusTag status={h.status} />
                    </TableCell>
                    <TableCell align="right">
                      <Mono>
                        {h.laborCost == null ? '—' : fmt.mad((h.laborCost ?? 0) + (h.partsCost ?? 0))}
                      </Mono>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </Box>
      <CreateWorkOrderDialog
        open={creating}
        defaultEquipmentId={equipmentId ?? undefined}
        onClose={() => setCreating(false)}
        onCreated={(wo) => {
          setCreating(false);
          setInfo(`${wo.reference} créé.`);
          detail.reload();
        }}
      />
    </Drawer>
  );
}

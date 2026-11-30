import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
} from '@mui/material';
import { useState } from 'react';
import { useApi, useLoad } from '../api/hooks';
import { useAuth } from '../auth/AuthContext';
import { fmt, LoadState, Mono, PageHeader, Section, SimpleTag } from '../components/ui';

export function PreventivePage() {
  const api = useApi();
  const { hasAnyRole } = useAuth();
  const canManage = hasAnyRole('MAINTENANCE_MANAGER', 'ADMIN');
  const plans = useLoad((a) => a.preventive.plans());
  const [flash, setFlash] = useState<{ text: string; severity: 'success' | 'info' | 'error' } | null>(null);
  const [creating, setCreating] = useState(false);
  const [running, setRunning] = useState(false);

  async function run() {
    setRunning(true);
    try {
      const refs = await api.preventive.run();
      setFlash(
        refs.length
          ? { severity: 'success', text: `${refs.length} OT préventif(s) généré(s) : ${refs.join(', ')}` }
          : { severity: 'info', text: 'Aucune échéance atteinte : aucun OT généré.' },
      );
      plans.reload();
    } catch (e) {
      setFlash({ severity: 'error', text: (e as Error).message });
    } finally {
      setRunning(false);
    }
  }

  async function toggle(id: number, active: boolean) {
    try {
      await api.preventive.setActive(id, active);
      plans.reload();
    } catch (e) {
      setFlash({ severity: 'error', text: (e as Error).message });
    }
  }

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Maintenance préventive"
        subtitle="Les OT préventifs sont générés automatiquement chaque matin à l'échéance de chaque plan ; la génération peut aussi être lancée manuellement."
        actions={
          canManage && (
            <>
              <Button variant="outlined" onClick={() => setCreating(true)}>
                Nouveau plan
              </Button>
              <Button variant="contained" onClick={run} disabled={running}>
                Générer les OT échus
              </Button>
            </>
          )
        }
      />
      {flash && (
        <Alert severity={flash.severity} onClose={() => setFlash(null)}>
          {flash.text}
        </Alert>
      )}
      <Section title="Plans de maintenance">
        <LoadState loading={plans.loading && !plans.data} error={plans.error} />
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Équipement</TableCell>
              <TableCell>Gamme</TableCell>
              <TableCell align="right">Périodicité</TableCell>
              <TableCell>Prochaine échéance</TableCell>
              <TableCell>Arrêt</TableCell>
              <TableCell>Actif</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(plans.data ?? []).map((p) => (
              <TableRow key={p.id} sx={{ opacity: p.active ? 1 : 0.55 }}>
                <TableCell>
                  <Mono strong>{p.equipmentCode}</Mono>
                </TableCell>
                <TableCell>{p.title}</TableCell>
                <TableCell align="right">
                  <Mono>{p.periodicityDays} j</Mono>
                </TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                    <Mono>{fmt.day(p.nextDueDate)}</Mono>
                    {p.active && p.overdue && <SimpleTag label="Échu" tone="bad" />}
                    {p.active && !p.overdue && p.dueSoon && <SimpleTag label="Bientôt" tone="warn" />}
                  </Box>
                </TableCell>
                <TableCell>{p.requiresOutage ? 'Oui' : 'Non'}</TableCell>
                <TableCell>
                  <Switch
                    size="small"
                    checked={p.active}
                    disabled={!canManage}
                    onChange={(e) => toggle(p.id, e.target.checked)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
      <CreatePlanDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={() => {
          setCreating(false);
          setFlash({ severity: 'success', text: 'Plan créé.' });
          plans.reload();
        }}
      />
    </Stack>
  );
}

function CreatePlanDialog({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: () => void }) {
  const api = useApi();
  const equipments = useLoad((a) => a.assets.equipments());
  const [equipmentId, setEquipmentId] = useState<number | ''>('');
  const [title, setTitle] = useState('');
  const [periodicityDays, setPeriodicity] = useState(90);
  const [nextDueDate, setNextDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [requiresOutage, setRequiresOutage] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    try {
      await api.preventive.create({
        equipmentId: Number(equipmentId),
        title: title.trim(),
        periodicityDays,
        nextDueDate,
        requiresOutage,
      });
      setTitle('');
      onCreated();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>Nouveau plan préventif</DialogTitle>
      <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField select label="Équipement" value={equipmentId} onChange={(e) => setEquipmentId(Number(e.target.value))}>
          {(equipments.data ?? []).map((e) => (
            <MenuItem key={e.id} value={e.id}>
              {e.code} · {e.name}
            </MenuItem>
          ))}
        </TextField>
        <TextField label="Gamme" value={title} onChange={(e) => setTitle(e.target.value)} />
        <TextField
          label="Périodicité (jours)"
          type="number"
          value={periodicityDays}
          onChange={(e) => setPeriodicity(Math.max(1, Number(e.target.value)))}
        />
        <TextField label="Première échéance" type="date" value={nextDueDate} onChange={(e) => setNextDueDate(e.target.value)} />
        <FormControlLabel
          control={<Checkbox checked={requiresOutage} onChange={(e) => setRequiresOutage(e.target.checked)} />}
          label="Nécessite l'arrêt de l'équipement"
        />
        {error && <Alert severity="error">{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Annuler</Button>
        <Button variant="contained" disabled={equipmentId === '' || title.trim().length < 3} onClick={submit}>
          Créer
        </Button>
      </DialogActions>
    </Dialog>
  );
}

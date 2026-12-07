import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApi, useLoad } from '../api/hooks';
import type { Notification, SparePart } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { fmt, LoadState, Mono, PageHeader, Section, SimpleTag } from '../components/ui';
import { useRealtimeEvent } from '../realtime/realtime';
import { c } from '../tokens';

export function StockPage() {
  const { hasAnyRole } = useAuth();
  const canManage = hasAnyRole('MAINTENANCE_MANAGER', 'ADMIN');
  const parts = useLoad((a) => a.stock.parts());
  const movements = useLoad((a) => a.stock.movements());
  const [receiving, setReceiving] = useState<SparePart | null>(null);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [receiveKey, setReceiveKey] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const [params] = useSearchParams();
  const highlighted = Number(params.get('part')) || null;

  const low = (parts.data ?? []).filter((p) => p.belowThreshold);
  const value = (parts.data ?? []).reduce((sum, p) => sum + p.unitCost * p.quantityOnHand, 0);

  useRealtimeEvent<Notification>('notification', (n) => {
    if (n.kind === 'STOCK_LOW') parts.reload();
  });

  useEffect(() => {
    if (highlighted && parts.data) {
      document.getElementById(`part-${highlighted}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }, [highlighted, parts.data]);

  function received(part: SparePart, quantity: number) {
    setReceiveOpen(false);
    setFlash(`${quantity} × ${part.reference} réceptionné(s) : stock à ${part.quantityOnHand}.`);
    parts.reload();
    movements.reload();
  }

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Pièces de rechange"
        subtitle={`Stock valorisé à ${fmt.mad(value)}. Les sorties sont enregistrées à la clôture des OT ; une alerte part sous le seuil minimal.`}
      />
      {low.length > 0 && (
        <Alert severity="warning">
          {low.length} référence(s) sous le seuil : {low.map((p) => p.reference).join(', ')}
        </Alert>
      )}
      {flash && (
        <Alert severity="success" onClose={() => setFlash(null)}>
          {flash}
        </Alert>
      )}
      <Section title="Références">
        <LoadState loading={parts.loading && !parts.data} error={parts.error} />
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Référence</TableCell>
              <TableCell>Désignation</TableCell>
              <TableCell>Modèle</TableCell>
              <TableCell align="right">Prix unitaire</TableCell>
              <TableCell align="right">En stock</TableCell>
              <TableCell align="right">Seuil</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {(parts.data ?? []).map((p) => (
              <TableRow
                key={p.id}
                id={`part-${p.id}`}
                selected={p.id === highlighted}
                sx={p.id === highlighted ? { outline: `2px solid ${c.petrol}`, outlineOffset: -2 } : undefined}
              >
                <TableCell>
                  <Mono strong>{p.reference}</Mono>
                </TableCell>
                <TableCell>{p.name}</TableCell>
                <TableCell>{p.modelLabel ?? '—'}</TableCell>
                <TableCell align="right">
                  <Mono>{fmt.mad(p.unitCost)}</Mono>
                </TableCell>
                <TableCell align="right">
                  <Box sx={{ display: 'inline-flex', gap: 1, alignItems: 'center' }}>
                    {p.belowThreshold && <SimpleTag label="Bas" tone="bad" />}
                    <Mono strong>{p.quantityOnHand}</Mono>
                  </Box>
                </TableCell>
                <TableCell align="right">
                  <Mono>{p.minQuantity}</Mono>
                </TableCell>
                <TableCell align="right">
                  {canManage && (
                    <Button
                      size="small"
                      onClick={() => {
                        setReceiving(p);
                        setReceiveKey((k) => k + 1);
                        setReceiveOpen(true);
                      }}
                    >
                      Réception
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
      <Section title="Derniers mouvements">
        <LoadState loading={movements.loading && !movements.data} error={movements.error} />
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell>Pièce</TableCell>
              <TableCell>Sens</TableCell>
              <TableCell align="right">Qté</TableCell>
              <TableCell>OT</TableCell>
              <TableCell>Par</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {(movements.data ?? []).slice(0, 25).map((m) => (
              <TableRow key={m.id}>
                <TableCell>
                  <Mono>{fmt.dateTime(m.createdAt)}</Mono>
                </TableCell>
                <TableCell>
                  <Mono>{m.partReference}</Mono>
                </TableCell>
                <TableCell>
                  <SimpleTag label={m.direction === 'IN' ? 'Entrée' : 'Sortie'} tone={m.direction === 'IN' ? 'good' : 'info'} />
                </TableCell>
                <TableCell align="right">
                  <Mono>{m.quantity}</Mono>
                </TableCell>
                <TableCell>
                  <Mono>{m.workOrderReference ?? '—'}</Mono>
                </TableCell>
                <TableCell>
                  <Typography variant="body2">{m.userName ?? '—'}</Typography>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>
      <ReceiveDialog
        key={receiveKey}
        part={receiving}
        open={receiveOpen}
        onClose={() => setReceiveOpen(false)}
        onDone={received}
      />
    </Stack>
  );
}

function ReceiveDialog({
  part,
  open,
  onClose,
  onDone,
}: {
  part: SparePart | null;
  open: boolean;
  onClose: () => void;
  onDone: (part: SparePart, quantity: number) => void;
}) {
  const api = useApi();
  const [quantity, setQuantity] = useState('1');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const parsed = Number(quantity);
  const valid = Number.isInteger(parsed) && parsed >= 1 && parsed <= 10000;

  async function submit() {
    if (!part || !valid) return;
    setSaving(true);
    try {
      const updated = await api.stock.restock(part.id, parsed);
      onDone(updated, parsed);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <Box
        component="form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <DialogTitle>Réception de pièces</DialogTitle>
        <DialogContent>
          <Typography variant="body2" sx={{ mb: 2 }}>
            <Mono strong>{part?.reference}</Mono> {part?.name}, en stock : {part?.quantityOnHand} (seuil {part?.minQuantity})
          </Typography>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          <TextField
            autoFocus
            fullWidth
            label="Quantité reçue"
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            error={!valid}
            helperText={valid ? ' ' : 'Nombre entier entre 1 et 10 000'}
            slotProps={{ htmlInput: { min: 1, max: 10000, step: 1 } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Annuler</Button>
          <Button type="submit" variant="contained" disabled={!valid || saving}>
            Enregistrer
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}

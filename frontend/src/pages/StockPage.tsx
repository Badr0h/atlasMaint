import { Alert, Box, Button, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { useState } from 'react';
import { useApi, useLoad } from '../api/hooks';
import { useAuth } from '../auth/AuthContext';
import { fmt, LoadState, Mono, PageHeader, Section, SimpleTag } from '../components/ui';

export function StockPage() {
  const api = useApi();
  const { hasAnyRole } = useAuth();
  const canManage = hasAnyRole('MAINTENANCE_MANAGER', 'ADMIN');
  const parts = useLoad((a) => a.stock.parts());
  const movements = useLoad((a) => a.stock.movements());
  const [error, setError] = useState<string | null>(null);

  const low = (parts.data ?? []).filter((p) => p.belowThreshold);
  const value = (parts.data ?? []).reduce((sum, p) => sum + p.unitCost * p.quantityOnHand, 0);

  async function restock(id: number, reference: string) {
    const raw = window.prompt(`Quantité reçue pour ${reference} ?`, '1');
    if (!raw) return;
    const quantity = Number(raw);
    if (!Number.isInteger(quantity) || quantity < 1) return;
    try {
      await api.stock.restock(id, quantity);
      parts.reload();
      movements.reload();
    } catch (e) {
      setError((e as Error).message);
    }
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
      {error && (
        <Alert severity="error" onClose={() => setError(null)}>
          {error}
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
              <TableRow key={p.id}>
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
                    <Button size="small" onClick={() => restock(p.id, p.reference)}>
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
    </Stack>
  );
}

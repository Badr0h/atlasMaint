import {
  Alert,
  Box,
  Button,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { VerdictChip, VerdictStripe } from '../components/VerdictChip';
import { WORK_ORDERS, type Verdict } from '../maquettes/mockData';

export function WorkOrdersPage() {
  const [message, setMessage] = useState<{ text: string; severity: 'success' | 'warning' | 'error' } | null>(
    null,
  );

  function simulateStart(ref: string, verdict: Verdict) {
    if (verdict === 'ROUGE') {
      setMessage({
        severity: 'error',
        text: `${ref} bloqué. Capacité insuffisante — dérogation responsable requise.`,
      });
      return;
    }
    if (verdict === 'ORANGE') {
      setMessage({
        severity: 'warning',
        text: `${ref} démarré avec avertissement. Plus de secours — événement audité.`,
      });
      return;
    }
    setMessage({ severity: 'success', text: `${ref} démarré. Redondance conservée.` });
  }

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="h4" gutterBottom>
          Ordres de travail
        </Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 60 * 8 }}>
          Avant chaque démarrage avec mise hors service, le système évalue le groupe de redondance.
        </Typography>
      </Box>

      {message && (
        <Alert severity={message.severity} onClose={() => setMessage(null)}>
          {message.text}
        </Alert>
      )}

      <Paper sx={{ p: 0, overflow: 'hidden' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell width={12} />
              <TableCell>Référence</TableCell>
              <TableCell>Équipement</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Statut</TableCell>
              <TableCell>Verdict</TableCell>
              <TableCell align="right">Action</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {WORK_ORDERS.map((ot) => (
              <TableRow key={ot.ref}>
                <TableCell sx={{ p: 0, width: 8 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'center', py: 1 }}>
                    <VerdictStripe verdict={ot.verdict} />
                  </Box>
                </TableCell>
                <TableCell>
                  <Typography className="mono" sx={{ fontWeight: 600, fontSize: '0.85rem' }}>
                    {ot.ref}
                  </Typography>
                </TableCell>
                <TableCell className="mono">{ot.equipment}</TableCell>
                <TableCell>{ot.type}</TableCell>
                <TableCell>{ot.status}</TableCell>
                <TableCell>
                  <VerdictChip verdict={ot.verdict} />
                </TableCell>
                <TableCell align="right">
                  {ot.status === 'ASSIGNÉ' || ot.status === 'BLOQUÉ' ? (
                    <Button size="small" variant="contained" onClick={() => simulateStart(ot.ref, ot.verdict)}>
                      Démarrer
                    </Button>
                  ) : (
                    <Typography variant="caption" color="text.secondary">
                      —
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Stack>
  );
}

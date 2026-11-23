import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { WORK_ORDERS, verdictColor, type Verdict } from '../maquettes/mockData';

export function WorkOrdersPage() {
  const [message, setMessage] = useState<string | null>(null);

  function simulateStart(ref: string, verdict: Verdict) {
    if (verdict === 'ROUGE') {
      setMessage(
        `${ref} : démarrage bloqué (verdict ROUGE). Une dérogation du responsable est requise.`,
      );
      return;
    }
    if (verdict === 'ORANGE') {
      setMessage(
        `${ref} : démarrage autorisé avec avertissement (ORANGE) — plus de secours. Événement tracé dans l’audit.`,
      );
      return;
    }
    setMessage(`${ref} : intervention démarrée (VERT).`);
  }

  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h5" color="primary" gutterBottom>
        Ordres de travail
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Maquette S2 — cycle de vie OT + simulation du garde-fou avant démarrage (mise hors
        service).
      </Typography>
      {message && (
        <Alert
          severity={message.includes('bloqué') ? 'error' : message.includes('ORANGE') ? 'warning' : 'success'}
          sx={{ mb: 2 }}
          onClose={() => setMessage(null)}
        >
          {message}
        </Alert>
      )}
      <Table size="small">
        <TableHead>
          <TableRow>
            <TableCell>Référence</TableCell>
            <TableCell>Équipement</TableCell>
            <TableCell>Type</TableCell>
            <TableCell>Priorité</TableCell>
            <TableCell>Statut</TableCell>
            <TableCell>Verdict</TableCell>
            <TableCell align="right">Action</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {WORK_ORDERS.map((ot) => (
            <TableRow key={ot.ref}>
              <TableCell>{ot.ref}</TableCell>
              <TableCell>{ot.equipment}</TableCell>
              <TableCell>{ot.type}</TableCell>
              <TableCell>{ot.priority}</TableCell>
              <TableCell>{ot.status}</TableCell>
              <TableCell>
                <Chip size="small" label={ot.verdict} color={verdictColor(ot.verdict)} />
              </TableCell>
              <TableCell align="right">
                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                  {ot.status === 'ASSIGNÉ' || ot.status === 'BLOQUÉ' ? (
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => simulateStart(ot.ref, ot.verdict)}
                    >
                      Démarrer
                    </Button>
                  ) : (
                    <Typography variant="caption" color="text.secondary">
                      —
                    </Typography>
                  )}
                </Box>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Paper>
  );
}

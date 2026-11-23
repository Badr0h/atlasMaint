import {
  Alert,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { EQUIPMENTS, REDUNDANCY_GROUPS, verdictColor } from '../maquettes/mockData';

export function PatrimoinePage() {
  return (
    <Stack spacing={3}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" color="primary" gutterBottom>
          Patrimoine
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Maquette S2 — hiérarchie site / zone / équipement et rattachement aux groupes de
          redondance (données fictives AtlasDC).
        </Typography>
        <Alert severity="info" sx={{ mb: 2 }}>
          Scénario fil rouge : groupe <b>CRAH-SI2</b> (6 unités, N=5). CRAH-13 hors service →
          verdict ORANGE si on arrête CRAH-12.
        </Alert>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Code</TableCell>
              <TableCell>Équipement</TableCell>
              <TableCell>Zone</TableCell>
              <TableCell>Modèle</TableCell>
              <TableCell>Groupe</TableCell>
              <TableCell>Statut</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {EQUIPMENTS.map((e) => (
              <TableRow key={e.code} selected={e.code === 'CRAH-12'}>
                <TableCell>{e.code}</TableCell>
                <TableCell>{e.name}</TableCell>
                <TableCell>{e.zone}</TableCell>
                <TableCell>{e.model}</TableCell>
                <TableCell>{e.group}</TableCell>
                <TableCell>
                  <Chip
                    size="small"
                    label={e.status === 'OPERATIONAL' ? 'Opérationnel' : 'Hors service'}
                    color={e.status === 'OPERATIONAL' ? 'success' : 'default'}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" color="primary" gutterBottom>
          Groupes de redondance
        </Typography>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Groupe</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Dispo / Total</TableCell>
              <TableCell>N requis</TableCell>
              <TableCell>Verdict</TableCell>
              <TableCell>Commentaire</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {REDUNDANCY_GROUPS.map((g) => (
              <TableRow key={g.name}>
                <TableCell>{g.name}</TableCell>
                <TableCell>{g.type}</TableCell>
                <TableCell>
                  {g.available} / {g.total}
                </TableCell>
                <TableCell>{g.required}</TableCell>
                <TableCell>
                  <Chip size="small" label={g.verdict} color={verdictColor(g.verdict)} />
                </TableCell>
                <TableCell>{g.note}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Stack>
  );
}

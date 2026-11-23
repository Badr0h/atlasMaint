import {
  Alert,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { USERS_DEMO } from '../maquettes/mockData';

export function AdminPage() {
  return (
    <Stack spacing={3}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" color="primary" gutterBottom>
          Administration
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Maquette S2 — utilisateurs, rôles et (plus tard) corpus documentaire RAG.
        </Typography>
        <Alert severity="info" sx={{ mb: 2 }}>
          Mot de passe démo commun : <b>AtlasMaint2026!</b>
        </Alert>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Nom</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Rôle</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {USERS_DEMO.map((u) => (
              <TableRow key={u.email}>
                <TableCell>{u.name}</TableCell>
                <TableCell>{u.email}</TableCell>
                <TableCell>{u.roles}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" color="primary" gutterBottom>
          Corpus RAG (à venir)
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Upload PDF/DOCX, rattachement au modèle d’équipement, indexation pgvector — livré en
          module B (S5).
        </Typography>
      </Paper>
    </Stack>
  );
}

import {
  Box,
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
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="h4" gutterBottom>
          Administration
        </Typography>
        <Typography color="text.secondary">
          Comptes démo et rôles. Le corpus RAG sera branché en module B.
        </Typography>
      </Box>

      <Paper sx={{ p: 0, overflow: 'hidden' }}>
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
                <TableCell className="mono">{u.email}</TableCell>
                <TableCell className="mono">{u.roles}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      <Paper sx={{ p: 2.5 }}>
        <Typography sx={{ fontWeight: 600, mb: 0.5 }}>Corpus documentaire</Typography>
        <Typography variant="body2" color="text.secondary">
          Upload PDF/DOCX et indexation pgvector — S5. Mot de passe démo : AtlasMaint2026!
        </Typography>
      </Paper>
    </Stack>
  );
}

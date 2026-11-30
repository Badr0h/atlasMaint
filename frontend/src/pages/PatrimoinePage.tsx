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
import { VerdictChip } from '../components/VerdictChip';
import { EQUIPMENTS, REDUNDANCY_GROUPS } from '../maquettes/mockData';

export function PatrimoinePage() {
  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="h4" gutterBottom>
          Patrimoine
        </Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 60 * 8 }}>
          Inventaire AtlasDC. Le groupe CRAH-SI2 porte la règle N+1 : 6 unités, 5 requises.
        </Typography>
      </Box>

      <Paper sx={{ p: 0, overflow: 'hidden' }}>
        <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography sx={{ fontWeight: 600 }}>Équipements</Typography>
        </Box>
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
                <TableCell>
                  <Typography className="mono" sx={{ fontSize: '0.85rem', fontWeight: 600 }}>
                    {e.code}
                  </Typography>
                </TableCell>
                <TableCell>{e.name}</TableCell>
                <TableCell>{e.zone}</TableCell>
                <TableCell>{e.model}</TableCell>
                <TableCell className="mono">{e.group}</TableCell>
                <TableCell>
                  {e.status === 'OPERATIONAL' ? (
                    <Typography sx={{ color: 'success.main', fontWeight: 600, fontSize: '0.85rem' }}>
                      Opérationnel
                    </Typography>
                  ) : (
                    <Typography sx={{ color: 'text.secondary', fontWeight: 600, fontSize: '0.85rem' }}>
                      Hors service
                    </Typography>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>

      <Paper sx={{ p: 0, overflow: 'hidden' }}>
        <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography sx={{ fontWeight: 600 }}>Groupes de redondance</Typography>
        </Box>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Groupe</TableCell>
              <TableCell>Type</TableCell>
              <TableCell>Dispo</TableCell>
              <TableCell>N</TableCell>
              <TableCell>Verdict</TableCell>
              <TableCell>Lecture</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {REDUNDANCY_GROUPS.map((g) => (
              <TableRow key={g.name}>
                <TableCell>
                  <Typography className="mono" sx={{ fontWeight: 600, fontSize: '0.85rem' }}>
                    {g.name}
                  </Typography>
                </TableCell>
                <TableCell>{g.type}</TableCell>
                <TableCell className="mono">
                  {g.available}/{g.total}
                </TableCell>
                <TableCell className="mono">{g.required}</TableCell>
                <TableCell>
                  <VerdictChip verdict={g.verdict} />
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

import { Box, Paper, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const STEPS = [
  { to: '/patrimoine', title: 'Patrimoine', detail: 'Groupe CRAH-SI2, N=5, CRAH-13 hors service' },
  { to: '/ordres', title: 'Ordres de travail', detail: 'Démarrer OT ORANGE puis OT ROUGE bloqué' },
  { to: '/assistant', title: 'Assistant IA', detail: 'Réponse citée, puis refus motivé' },
  { to: '/dashboards', title: 'Dashboards', detail: 'KPI continuité (compte Direction)' },
];

export function HomePage() {
  const { user } = useAuth();

  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="h4" sx={{ mb: 0.75 }}>
          Bonjour, {user?.fullName}
        </Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 52 * 8 }}>
          Maquettes J2 prêtes pour la démo. Le différenciateur à montrer : le garde-fou de
          redondance avant toute mise hors service.
        </Typography>
      </Box>

      <Paper sx={{ p: 0, overflow: 'hidden' }}>
        <Box sx={{ px: 2.5, py: 1.5, borderBottom: '1px solid', borderColor: 'divider', bgcolor: '#F8FAFC' }}>
          <Typography sx={{ fontWeight: 600 }}>Parcours démo</Typography>
        </Box>
        {STEPS.map((step, i) => (
          <Box
            key={step.to}
            component={RouterLink}
            to={step.to}
            sx={{
              display: 'flex',
              gap: 2,
              alignItems: 'baseline',
              px: 2.5,
              py: 1.75,
              textDecoration: 'none',
              color: 'inherit',
              borderBottom: i < STEPS.length - 1 ? '1px solid' : 'none',
              borderColor: 'divider',
              '&:hover': { bgcolor: '#F0F6FB' },
            }}
          >
            <Typography className="mono" color="text.secondary" sx={{ width: 28 }}>
              {i + 1}.
            </Typography>
            <Box>
              <Typography sx={{ fontWeight: 600 }}>{step.title}</Typography>
              <Typography variant="body2" color="text.secondary">
                {step.detail}
              </Typography>
            </Box>
          </Box>
        ))}
      </Paper>
    </Stack>
  );
}

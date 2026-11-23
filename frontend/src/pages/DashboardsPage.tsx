import { Alert, Box, Paper, Stack, Typography } from '@mui/material';
import { DASHBOARD_KPIS } from '../maquettes/mockData';

export function DashboardsPage() {
  return (
    <Stack spacing={3}>
      <Paper sx={{ p: 3 }}>
        <Typography variant="h5" color="primary" gutterBottom>
          Dashboards
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Maquette S2 — aperçu des KPI Power BI (connexion PostgreSQL en lecture seule prévue en
          S7).
        </Typography>
        <Alert severity="info">
          Accessible à Responsable, Administrateur et Direction. Les heures de redondance dégradée
          et les dérogations sont le différenciateur AtlasMaint.
        </Alert>
      </Paper>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' },
        }}
      >
        {DASHBOARD_KPIS.map((kpi) => (
          <Paper key={kpi.label} sx={{ p: 2.5 }}>
            <Typography variant="overline" color="text.secondary">
              {kpi.label}
            </Typography>
            <Typography variant="h4" color="primary" sx={{ fontWeight: 700 }}>
              {kpi.value}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {kpi.hint}
            </Typography>
          </Paper>
        ))}
      </Box>
    </Stack>
  );
}

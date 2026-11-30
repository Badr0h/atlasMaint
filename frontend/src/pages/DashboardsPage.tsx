import { Box, Paper, Stack, Typography } from '@mui/material';
import { DASHBOARD_KPIS } from '../maquettes/mockData';

export function DashboardsPage() {
  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="h4" gutterBottom>
          Dashboards
        </Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 60 * 8 }}>
          Aperçu des indicateurs Power BI. Les heures de redondance dégradée sont le signal
          continuité propre à AtlasMaint.
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: '1fr 1fr 1fr' },
        }}
      >
        {DASHBOARD_KPIS.map((kpi) => (
          <Paper key={kpi.label} sx={{ p: 2.25 }}>
            <Typography color="text.secondary" sx={{ fontSize: '0.85rem', mb: 0.75 }}>
              {kpi.label}
            </Typography>
            <Typography
              className={kpi.label.includes('Heures') || kpi.label === 'MTBF' || kpi.label === 'MTTR' ? 'mono' : undefined}
              sx={{ fontSize: '1.75rem', fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.1 }}
            >
              {kpi.value}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {kpi.hint.replace('★ ', '')}
            </Typography>
          </Paper>
        ))}
      </Box>
    </Stack>
  );
}

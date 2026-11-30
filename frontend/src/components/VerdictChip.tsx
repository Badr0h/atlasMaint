import { Box, Typography } from '@mui/material';
import type { Verdict } from '../maquettes/mockData';

const META: Record<Verdict, { bg: string; label: string }> = {
  VERT: { bg: '#1F7A4C', label: 'VERT' },
  ORANGE: { bg: '#B86E00', label: 'ORANGE' },
  ROUGE: { bg: '#B42318', label: 'ROUGE' },
};

export function VerdictChip({ verdict }: { verdict: Verdict }) {
  const m = META[verdict];
  return (
    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.75,
        px: 1,
        py: 0.35,
        borderRadius: 1,
        bgcolor: `${m.bg}14`,
        border: `1px solid ${m.bg}55`,
      }}
    >
      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: m.bg }} />
      <Typography className="mono" sx={{ fontSize: '0.72rem', fontWeight: 600, color: m.bg }}>
        {m.label}
      </Typography>
    </Box>
  );
}

export function VerdictStripe({ verdict }: { verdict: Verdict }) {
  const m = META[verdict];
  return <Box sx={{ width: 4, alignSelf: 'stretch', bgcolor: m.bg, borderRadius: 1 }} />;
}

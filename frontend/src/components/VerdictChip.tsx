import { Box } from '@mui/material';
import type { Verdict } from '../api/types';
import { c } from '../tokens';

const META: Record<Verdict, { color: string; label: string }> = {
  VERT: { color: c.ok, label: 'Vert' },
  ORANGE: { color: c.warn, label: 'Orange' },
  ROUGE: { color: c.crit, label: 'Rouge' },
};

export function VerdictChip({ verdict }: { verdict: Verdict }) {
  const m = META[verdict];
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.6,
        px: 0.85,
        height: 22,
        borderRadius: 1,
        fontSize: '0.75rem',
        fontWeight: 600,
        color: m.color,
        bgcolor: `${m.color}12`,
        border: `1px solid ${m.color}40`,
        whiteSpace: 'nowrap',
      }}
    >
      <Box component="span" sx={{ width: 7, height: 7, borderRadius: '50%', bgcolor: m.color }} />
      Garde {m.label.toLowerCase()}
    </Box>
  );
}

export function VerdictStripe({ verdict }: { verdict: Verdict }) {
  const m = META[verdict];
  return <Box sx={{ width: 3, alignSelf: 'stretch', bgcolor: m.color, borderRadius: 1 }} />;
}

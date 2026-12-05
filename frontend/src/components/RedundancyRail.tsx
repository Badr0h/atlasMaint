import { Box, Tooltip, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useLoad } from '../api/hooks';
import type { GroupState, Notification, Verdict } from '../api/types';
import { useRealtimeEvent } from '../realtime/realtime';

const STATE: Record<Verdict, string> = { VERT: '#1E8E5A', ORANGE: '#C77700', ROUGE: '#C62E2E' };
const UNIT: Record<string, string> = {
  OPERATIONAL: '#1E8E5A',
  DEGRADED: '#C77700',
  IN_MAINTENANCE: '#169BC4',
  OUT_OF_SERVICE: '#C62E2E',
};

/** Une cellule par unité, un bloc par groupe. C'est l'état du site, pas une décoration. */
export function RedundancyRail() {
  const navigate = useNavigate();
  const groups = useLoad((a) => a.redundancy.groups());

  useRealtimeEvent<Notification>('notification', (n) => {
    if (n.kind.startsWith('REDUNDANCY_')) groups.reload();
  });

  if (!groups.data?.length) return null;

  return (
    <Box
      role="navigation"
      aria-label="État de redondance"
      sx={{ display: 'flex', gap: 1.25, alignItems: 'center', overflowX: 'auto', flex: 1, minWidth: 0, py: 0.25 }}
    >
      {groups.data.map((g) => (
        <Group key={g.id} group={g} onOpen={() => navigate(`/patrimoine?group=${encodeURIComponent(g.code)}`)} />
      ))}
    </Box>
  );
}

function Group({ group, onOpen }: { group: GroupState; onOpen: () => void }) {
  return (
    <Tooltip title={`${group.name} : ${group.availableCount}/${group.totalCount} disponibles, besoin ${group.requiredCount}. ${group.note}`}>
      <Box
        component="button"
        type="button"
        onClick={onOpen}
        aria-label={`${group.code}, état ${group.state}, ${group.availableCount} sur ${group.totalCount}`}
        sx={{
          all: 'unset',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          px: 0.75,
          py: 0.4,
          borderRadius: 1,
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: '#fff',
          '&:hover': { borderColor: '#27348B' },
        }}
      >
        <Typography className="mono" sx={{ fontSize: '0.68rem', fontWeight: 600, color: STATE[group.state] }}>
          {group.code}
        </Typography>
        <Box sx={{ display: 'flex', gap: '3px' }}>
          {group.members.map((m) => (
            <Box
              key={m.code}
              title={`${m.code} : ${m.status}`}
              sx={{ width: 8, height: 14, borderRadius: '2px', bgcolor: m.available ? UNIT[m.status] ?? '#1E8E5A' : '#C62E2E' }}
            />
          ))}
        </Box>
      </Box>
    </Tooltip>
  );
}

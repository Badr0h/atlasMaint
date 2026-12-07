import { Box, Tooltip, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useLoad } from '../api/hooks';
import { useAuth } from '../auth/AuthContext';
import { FIELD_ROLES } from '../auth/ProtectedRoute';
import type { GroupState, Notification, Verdict } from '../api/types';
import { useRealtimeEvent } from '../realtime/realtime';
import { c } from '../tokens';

const VERDICT_COLOR: Record<Verdict, string> = { VERT: c.ok, ORANGE: c.warn, ROUGE: c.crit };
const UNIT_COLOR: Record<string, string> = {
  OPERATIONAL: c.ok,
  DEGRADED: c.warn,
  IN_MAINTENANCE: c.maint,
  OUT_OF_SERVICE: c.crit,
};

/** Une cellule par unité, un bloc par groupe. C'est l'état du site, pas une décoration. */
export function RedundancyRail() {
  const navigate = useNavigate();
  const { hasAnyRole } = useAuth();
  const canBrowse = hasAnyRole(...FIELD_ROLES);
  const groups = useLoad((a) => a.redundancy.groups());

  useRealtimeEvent<Notification>('notification', (n) => {
    if (n.kind.startsWith('REDUNDANCY_')) groups.reload();
  });

  if (!groups.data?.length) return <Box sx={{ flex: 1 }} />;

  return (
    <Box
      role="navigation"
      aria-label="État de redondance"
      sx={{ display: 'flex', gap: 0.75, alignItems: 'center', overflowX: 'auto', flex: 1, minWidth: 0, py: 0.25, scrollbarWidth: 'none' }}
    >
      {groups.data.map((g) => (
        <Group key={g.id} group={g} onOpen={canBrowse ? () => navigate(`/patrimoine?group=${encodeURIComponent(g.code)}`) : undefined} />
      ))}
    </Box>
  );
}

function Group({ group, onOpen }: { group: GroupState; onOpen?: () => void }) {
  const alert = group.state !== 'VERT';
  return (
    <Tooltip title={`${group.name} : ${group.availableCount}/${group.totalCount} disponibles, besoin ${group.requiredCount}. ${group.note}`}>
      <Box
        component={onOpen ? 'button' : 'div'}
        type={onOpen ? 'button' : undefined}
        onClick={onOpen}
        aria-label={`${group.code}, état ${group.state}, ${group.availableCount} sur ${group.totalCount}`}
        sx={{
          all: 'unset',
          cursor: onOpen ? 'pointer' : 'default',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          pl: 0.9,
          pr: 0.75,
          height: 30,
          borderRadius: 1,
          border: '1px solid',
          borderColor: alert ? VERDICT_COLOR[group.state] : c.line,
          bgcolor: alert ? `${VERDICT_COLOR[group.state]}0F` : c.surface,
          '&:hover': { borderColor: alert ? VERDICT_COLOR[group.state] : c.muted },
          '&:focus-visible': { outline: `2px solid ${c.petrol}`, outlineOffset: 2 },
        }}
      >
        <Typography sx={{ fontSize: '0.75rem', fontWeight: 600, color: alert ? VERDICT_COLOR[group.state] : c.ink, whiteSpace: 'nowrap' }}>
          {group.code}
        </Typography>
        <UnitCells members={group.members} />
      </Box>
    </Tooltip>
  );
}

export function UnitCells({ members, height = 14 }: { members: { code: string; status: string; available: boolean }[]; height?: number }) {
  return (
    <Box sx={{ display: 'flex', gap: '2px' }}>
      {members.map((m) => (
        <Box
          key={m.code}
          title={`${m.code} : ${m.status}`}
          sx={{ width: 6, height, borderRadius: '1px', bgcolor: m.available ? (UNIT_COLOR[m.status] ?? c.ok) : c.crit }}
        />
      ))}
    </Box>
  );
}

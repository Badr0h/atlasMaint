import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import { useApi, useLoad } from '../api/hooks';
import { useAuth } from '../auth/AuthContext';
import { fmt, label, Mono, NOTIFICATION_LABELS, PageHeader, Section, WorkOrderStatusTag } from '../components/ui';
import { VerdictChip, VerdictStripe } from '../components/VerdictChip';

const DEMO_STEPS = [
  { to: '/patrimoine', title: 'Patrimoine', detail: 'Groupe CRAH-SI2 : 6 unités, N = 5' },
  { to: '/ordres', title: 'Ordres de travail', detail: 'OT-2026-0142 (CRAH-12) : ORANGE puis ROUGE si CRAH-14 est déjà arrêté' },
  { to: '/assistant', title: 'Assistant IA', detail: 'Réponse citée sur le Liebert CRV, puis refus hors corpus' },
  { to: '/dashboards', title: 'Tableaux de bord', detail: 'MTBF, MTTR, heures de redondance dégradée (compte Direction)' },
];

export function HomePage() {
  const api = useApi();
  const { user, hasAnyRole } = useAuth();
  const field = hasAnyRole('TECHNICIAN', 'MAINTENANCE_MANAGER', 'ADMIN');
  const groups = useLoad((a) => a.redundancy.groups());
  const orders = useLoad((a) => (field ? a.workOrders.list(true) : Promise.resolve([])), [field]);
  const notifications = useLoad((a) => a.notifications.mine());

  const open = (orders.data ?? []).filter((o) => o.status !== 'DONE' && o.status !== 'CANCELLED');
  const unread = (notifications.data ?? []).filter((n) => !n.read);
  const degraded = (groups.data ?? []).filter((g) => g.state !== 'VERT');
  const insufficient = degraded.filter((g) => g.state === 'ROUGE');
  const noMargin = degraded.filter((g) => g.state === 'ORANGE');
  const codes = (list: typeof degraded) => list.map((g) => g.code).join(', ');

  async function markRead(id: number) {
    await api.notifications.read(id);
    notifications.reload();
  }

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title={`Bonjour, ${user?.fullName ?? ''}`}
        subtitle={
          degraded.length === 0
            ? 'Tous les groupes de redondance disposent de leur marge de secours.'
            : [
                insufficient.length > 0 && `Capacité insuffisante : ${codes(insufficient)}.`,
                noMargin.length > 0 && `Sans marge de secours : ${codes(noMargin)}.`,
              ]
                .filter(Boolean)
                .join(' ')
        }
      />

      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(5, 1fr)' } }}>
        {(groups.data ?? []).map((g) => (
          <Paper key={g.id} component={RouterLink} to="/patrimoine" sx={{ p: 1.5, display: 'flex', gap: 1.25, textDecoration: 'none', color: 'inherit' }}>
            <VerdictStripe verdict={g.state} />
            <Box>
              <Mono strong>{g.code}</Mono>
              <Typography className="mono" sx={{ fontSize: '1.2rem', fontWeight: 700 }}>
                {g.availableCount}/{g.totalCount}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                besoin N = {g.requiredCount}
              </Typography>
            </Box>
          </Paper>
        ))}
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '3fr 2fr' }, alignItems: 'start' }}>
        {field ? (
          <Section
            title={`Mes ordres de travail ouverts (${open.length})`}
            actions={
              <Button size="small" component={RouterLink} to="/ordres">
                Tout voir
              </Button>
            }
          >
            {open.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ p: 2.5 }}>
                Aucun OT ouvert à votre nom.
              </Typography>
            )}
            {open.slice(0, 6).map((o, i) => (
              <Box
                key={o.id}
                component={RouterLink}
                to="/ordres"
                sx={{
                  display: 'flex',
                  gap: 1.5,
                  alignItems: 'center',
                  px: 2.5,
                  py: 1.25,
                  textDecoration: 'none',
                  color: 'inherit',
                  borderTop: i ? '1px solid' : 'none',
                  borderColor: 'divider',
                  '&:hover': { bgcolor: '#F0F6FB' },
                }}
              >
                <Mono strong>{o.reference}</Mono>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" noWrap>
                    {o.equipmentCode} · {o.title}
                  </Typography>
                </Box>
                {o.guardVerdict && <VerdictChip verdict={o.guardVerdict} />}
                <WorkOrderStatusTag status={o.status} />
              </Box>
            ))}
          </Section>
        ) : (
          <Section title="Pilotage">
            <Box sx={{ p: 2.5 }}>
              <Typography variant="body2" sx={{ mb: 1.5 }}>
                Les indicateurs de disponibilité, de coûts et de continuité sont consultables dans les tableaux de bord.
              </Typography>
              <Button variant="contained" component={RouterLink} to="/dashboards">
                Ouvrir les tableaux de bord
              </Button>
            </Box>
          </Section>
        )}

        <Section title={`Notifications${unread.length ? ` (${unread.length} non lues)` : ''}`}>
          {(notifications.data ?? []).length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ p: 2.5 }}>
              Aucune notification.
            </Typography>
          )}
          {(notifications.data ?? []).slice(0, 8).map((n, i) => (
            <Box
              key={n.id}
              sx={{
                px: 2.5,
                py: 1.25,
                borderTop: i ? '1px solid' : 'none',
                borderColor: 'divider',
                bgcolor: n.read ? 'transparent' : '#F5F9FD',
                display: 'flex',
                gap: 1,
                alignItems: 'flex-start',
              }}
            >
              <Box sx={{ flex: 1 }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                  {label(NOTIFICATION_LABELS, n.kind)}
                  {n.createdAt ? ` · ${fmt.dateTime(n.createdAt)}` : ''}
                </Typography>
                <Typography variant="body2">{n.message}</Typography>
              </Box>
              {!n.read && (
                <Button size="small" onClick={() => markRead(n.id)}>
                  Lu
                </Button>
              )}
            </Box>
          ))}
        </Section>
      </Box>

      <Section title="Parcours de démonstration">
        {DEMO_STEPS.filter((s) => field || s.to === '/dashboards').map((step, i) => (
          <Box
            key={step.to}
            component={RouterLink}
            to={step.to}
            sx={{
              display: 'flex',
              gap: 2,
              alignItems: 'baseline',
              px: 2.5,
              py: 1.5,
              textDecoration: 'none',
              color: 'inherit',
              borderTop: i ? '1px solid' : 'none',
              borderColor: 'divider',
              '&:hover': { bgcolor: '#F0F6FB' },
            }}
          >
            <Typography className="mono" color="text.secondary" sx={{ width: 24 }}>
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
      </Section>
    </Stack>
  );
}

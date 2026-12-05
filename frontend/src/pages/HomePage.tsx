import { Alert, Box, Button, Link, Paper, Stack, Typography } from '@mui/material';
import { useState, type ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useLoad } from '../api/hooks';
import type { GroupState, Priority, WorkOrder } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { fmt, LoadState, Mono, PageHeader, PriorityTag, Section, WorkOrderStatusTag } from '../components/ui';
import { VerdictChip } from '../components/VerdictChip';

const PRIORITY_RANK: Record<Priority, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const isOpen = (o: WorkOrder) => o.status !== 'DONE' && o.status !== 'CANCELLED';
const isOverdue = (o: WorkOrder) =>
  (o.status === 'CREATED' || o.status === 'ASSIGNED') && o.plannedEnd != null && new Date(o.plannedEnd) < new Date();

/** En cours d'abord, puis par priorité, puis par date planifiée. */
function byUrgency(a: WorkOrder, b: WorkOrder) {
  const running = Number(b.status === 'IN_PROGRESS') - Number(a.status === 'IN_PROGRESS');
  if (running) return running;
  const priority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  if (priority) return priority;
  return (a.plannedStart ?? a.createdAt).localeCompare(b.plannedStart ?? b.createdAt);
}

export function HomePage() {
  const { user, hasAnyRole } = useAuth();
  const manager = hasAnyRole('MAINTENANCE_MANAGER', 'ADMIN');
  const technician = !manager && hasAnyRole('TECHNICIAN');
  const [today] = useState(() => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' }).format(new Date()));

  return (
    <Stack spacing={2.5}>
      <PageHeader title={`Bonjour, ${user?.fullName ?? ''}`} subtitle={today.charAt(0).toUpperCase() + today.slice(1)} />
      <RedundancyBanner />
      {manager && <ManagerHome />}
      {technician && <TechnicianHome />}
      {!manager && !technician && <DirectionHome />}
    </Stack>
  );
}

function RedundancyBanner() {
  const groups = useLoad((a) => a.redundancy.groups());
  if (groups.error) return null;
  const degraded = (groups.data ?? []).filter((g) => g.state !== 'VERT');
  if (!groups.data) return null;
  if (degraded.length === 0) {
    return <Alert severity="success">Tous les groupes de redondance disposent de leur marge de secours.</Alert>;
  }
  const rouge = degraded.filter((g) => g.state === 'ROUGE');
  const orange = degraded.filter((g) => g.state === 'ORANGE');
  const links = (list: GroupState[]) =>
    list.map((g, i) => (
      <span key={g.id}>
        {i > 0 && ', '}
        <Link component={RouterLink} to={`/patrimoine?group=${encodeURIComponent(g.code)}`} color="inherit" sx={{ fontWeight: 600 }}>
          {g.code}
        </Link>{' '}
        ({g.availableCount}/{g.totalCount}, N = {g.requiredCount})
      </span>
    ));
  return (
    <Alert severity={rouge.length ? 'error' : 'warning'}>
      {rouge.length > 0 && <div>Capacité insuffisante : {links(rouge)}.</div>}
      {orange.length > 0 && <div>Sans marge de secours : {links(orange)}.</div>}
    </Alert>
  );
}

function TechnicianHome() {
  const orders = useLoad((a) => a.workOrders.list(true));
  const open = (orders.data ?? []).filter(isOpen).sort(byUrgency);
  const running = open.filter((o) => o.status === 'IN_PROGRESS');
  const todo = open.filter((o) => o.status !== 'IN_PROGRESS');

  return (
    <>
      <LoadState loading={orders.loading && !orders.data} error={orders.error} />
      {orders.data && (
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, alignItems: 'start' }}>
          <Section title={`En cours (${running.length})`}>
            <OrderList orders={running} empty="Aucune intervention en cours." />
          </Section>
          <Section
            title={`À traiter (${todo.length})`}
            actions={
              <Button size="small" component={RouterLink} to="/ordres">
                Tous mes OT
              </Button>
            }
          >
            <OrderList orders={todo.slice(0, 8)} empty="Aucun OT en attente à votre nom." />
          </Section>
        </Box>
      )}
    </>
  );
}

function ManagerHome() {
  const orders = useLoad((a) => a.workOrders.list());
  const parts = useLoad((a) => a.stock.parts());
  const open = (orders.data ?? []).filter(isOpen).sort(byUrgency);
  const blocked = open.filter((o) => o.guardVerdict === 'ROUGE' && o.status !== 'IN_PROGRESS');
  const unassigned = open.filter((o) => o.assigneeId == null && o.status === 'CREATED');
  const overdue = open.filter(isOverdue);
  const lowStock = (parts.data ?? []).filter((p) => p.belowThreshold);

  return (
    <>
      <LoadState loading={orders.loading && !orders.data} error={orders.error} />
      {orders.data && (
        <>
          <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' } }}>
            <Count label="Bloqués par la garde" value={blocked.length} tone={blocked.length ? '#C62E2E' : undefined} />
            <Count label="Sans technicien" value={unassigned.length} tone={unassigned.length ? '#C77700' : undefined} />
            <Count label="En retard" value={overdue.length} tone={overdue.length ? '#C77700' : undefined} />
            <Count label="Pièces sous le seuil" value={lowStock.length} tone={lowStock.length ? '#C77700' : undefined} />
          </Box>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, alignItems: 'start' }}>
            <Section title="Démarrages bloqués (ROUGE) : dérogation ou report">
              <OrderList orders={blocked} empty="Aucun OT bloqué par la garde de redondance." />
            </Section>
            <Section title="OT à affecter">
              <OrderList orders={unassigned} empty="Tous les OT ouverts ont un technicien." />
            </Section>
            <Section title="OT en retard">
              <OrderList orders={overdue} empty="Aucun OT en retard." />
            </Section>
            <Section title="Pièces à réapprovisionner">
              {lowStock.length === 0 ? (
                <Empty>Aucune pièce sous son seuil minimal.</Empty>
              ) : (
                lowStock.map((p, i) => (
                  <Row key={p.id} to={`/stock?part=${p.id}`} first={i === 0}>
                    <Mono strong>{p.reference}</Mono>
                    <Typography variant="body2" noWrap sx={{ flex: 1, minWidth: 0 }}>
                      {p.name}
                    </Typography>
                    <Mono>
                      {p.quantityOnHand} / min {p.minQuantity}
                    </Mono>
                  </Row>
                ))
              )}
            </Section>
          </Box>
        </>
      )}
    </>
  );
}

function DirectionHome() {
  return (
    <Paper sx={{ p: 2.5 }}>
      <Typography sx={{ fontWeight: 600, mb: 0.5 }}>Pilotage</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        Disponibilité, fiabilité, continuité de service et coûts, avec comparaison à la période précédente.
      </Typography>
      <Button variant="contained" component={RouterLink} to="/dashboards">
        Ouvrir les tableaux de bord
      </Button>
    </Paper>
  );
}

function OrderList({ orders, empty }: { orders: WorkOrder[]; empty: string }) {
  if (orders.length === 0) return <Empty>{empty}</Empty>;
  return (
    <>
      {orders.map((o, i) => (
        <Row key={o.id} to={`/ordres?wo=${o.id}`} first={i === 0}>
          <Mono strong>{o.reference}</Mono>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" noWrap>
              {o.equipmentCode} · {o.title}
            </Typography>
            <Typography variant="caption" color={isOverdue(o) ? 'error' : 'text.secondary'}>
              {o.plannedStart ? `Prévu le ${fmt.dateTime(o.plannedStart)}` : `Créé ${fmt.relative(o.createdAt)}`}
              {o.assigneeName ? ` · ${o.assigneeName}` : ''}
            </Typography>
          </Box>
          <PriorityTag priority={o.priority} />
          {o.guardVerdict && <VerdictChip verdict={o.guardVerdict} />}
          <WorkOrderStatusTag status={o.status} />
        </Row>
      ))}
    </>
  );
}

function Row({ to, first, children }: { to: string; first: boolean; children: ReactNode }) {
  return (
    <Box
      component={RouterLink}
      to={to}
      sx={{
        display: 'flex',
        gap: 1.25,
        alignItems: 'center',
        px: 2.5,
        py: 1.1,
        textDecoration: 'none',
        color: 'inherit',
        borderTop: first ? 'none' : '1px solid',
        borderColor: 'divider',
        '&:hover, &:focus-visible': { bgcolor: '#F0F6FB' },
      }}
    >
      {children}
    </Box>
  );
}

function Count({ label, value, tone }: { label: string; value: number; tone?: string }) {
  return (
    <Paper sx={{ p: 1.75, borderLeft: `3px solid ${tone ?? '#D7E0EA'}` }}>
      <Typography className="mono" sx={{ fontSize: '1.6rem', fontWeight: 700, lineHeight: 1.1, color: tone }}>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Paper>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return (
    <Typography variant="body2" color="text.secondary" sx={{ p: 2.5 }}>
      {children}
    </Typography>
  );
}

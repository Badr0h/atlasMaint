import { Alert, Box, Button, Paper, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import { CircleAlert, CircleCheck, TriangleAlert } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { useLoad } from '../api/hooks';
import type { GroupState, KpiReport, Priority, Verdict, WorkOrder } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { FIELD_ROLES } from '../auth/ProtectedRoute';
import { ComboChart } from '../components/bi/charts';
import { KpiCard, KpiRow, ReportGrid, Visual } from '../components/bi/Visual';
import { GuardDialog } from '../components/GuardDialog';
import { UnitCells } from '../components/RedundancyRail';
import { fmt, LoadState, MODE_LABELS, Mono, NOTIFICATION_LABELS, PageHeader, PriorityTag, WorkOrderStatusTag } from '../components/ui';
import { VerdictChip } from '../components/VerdictChip';
import { AssignDialog, CloseWorkOrderDialog, WorkOrderDrawer } from '../components/WorkOrderDialogs';
import { c } from '../tokens';
import { useWorkOrderEvents } from '../realtime/liveWorkOrders';
import { calendarPeriod, COLORS, comparable, monthRows, points, relative } from './dashboards/shared';

const PRIORITY_RANK: Record<Priority, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
const VERDICT_COLOR: Record<Verdict, string> = { VERT: c.ok, ORANGE: c.warn, ROUGE: c.crit };
const STATE_LABEL: Record<Verdict, string> = { VERT: 'Marge de secours', ORANGE: 'Sans marge', ROUGE: 'Capacité insuffisante' };

const isOpen = (o: WorkOrder) => o.status !== 'DONE' && o.status !== 'CANCELLED';
const isOverdue = (o: WorkOrder) =>
  (o.status === 'CREATED' || o.status === 'ASSIGNED') && o.plannedEnd != null && new Date(o.plannedEnd) < new Date();
const isBlocked = (o: WorkOrder) => o.guardVerdict === 'ROUGE' && (o.status === 'CREATED' || o.status === 'ASSIGNED');
const isUnassigned = (o: WorkOrder) => o.status === 'CREATED' && o.assigneeId == null;

type Reason = { key: string; label: string; color: string };
function reasons(o: WorkOrder): Reason[] {
  const r: Reason[] = [];
  if (isBlocked(o)) r.push({ key: 'blocked', label: 'Bloqué par la garde', color: c.crit });
  if (isOverdue(o)) r.push({ key: 'late', label: 'En retard', color: c.warn });
  if (isUnassigned(o)) r.push({ key: 'free', label: 'Sans technicien', color: c.maint });
  return r;
}

/** En cours d'abord, puis par priorité, puis par date planifiée. */
function byUrgency(a: WorkOrder, b: WorkOrder) {
  const running = Number(b.status === 'IN_PROGRESS') - Number(a.status === 'IN_PROGRESS');
  if (running) return running;
  const priority = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
  if (priority) return priority;
  return (a.plannedStart ?? a.createdAt).localeCompare(b.plannedStart ?? b.createdAt);
}

/** Bloqués, puis en retard, puis sans technicien ; à motif égal, par urgence. */
function byReason(a: WorkOrder, b: WorkOrder) {
  const rank = (o: WorkOrder) => (isBlocked(o) ? 0 : isOverdue(o) ? 1 : 2);
  return rank(a) - rank(b) || byUrgency(a, b);
}

export function HomePage() {
  const { user, hasAnyRole } = useAuth();
  const manager = hasAnyRole('MAINTENANCE_MANAGER', 'ADMIN');
  const technician = !manager && hasAnyRole('TECHNICIAN');
  const [today] = useState(() => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full' }).format(new Date()));

  return (
    <Stack spacing={2.5}>
      <PageHeader title={`Bonjour, ${user?.fullName ?? ''}`} subtitle={today.charAt(0).toUpperCase() + today.slice(1)} />
      <SiteStatus />
      {manager && <ManagerHome />}
      {technician && <TechnicianHome />}
      {!manager && !technician && <DirectionHome />}
    </Stack>
  );
}

/* ---------- État du site ---------- */

function SiteStatus() {
  const groups = useLoad((a) => a.redundancy.groups());
  const navigate = useNavigate();
  const { hasAnyRole } = useAuth();
  const canBrowse = hasAnyRole(...FIELD_ROLES);
  if (groups.error || !groups.data) return <LoadState loading={groups.loading} error={groups.error} />;
  const list = groups.data;
  const rouge = list.filter((g) => g.state === 'ROUGE');
  const orange = list.filter((g) => g.state === 'ORANGE');
  const worst: Verdict = rouge.length ? 'ROUGE' : orange.length ? 'ORANGE' : 'VERT';
  const Icon = worst === 'VERT' ? CircleCheck : worst === 'ORANGE' ? TriangleAlert : CircleAlert;
  const codes = (gs: GroupState[]) => gs.map((g) => g.code).join(', ');

  const sentence =
    worst === 'VERT'
      ? `Site en état nominal : les ${list.length} groupes de redondance disposent de leur marge de secours.`
      : [
          rouge.length ? `Capacité insuffisante sur ${codes(rouge)} : tout démarrage d'intervention y exige une dérogation.` : '',
          orange.length ? `Sans marge de secours sur ${codes(orange)} : la prochaine panne dégrade le service.` : '',
        ]
          .filter(Boolean)
          .join(' ');

  return (
    <Paper sx={{ overflow: 'hidden' }}>
      <Box
        sx={{
          display: 'flex',
          gap: 1.5,
          alignItems: 'flex-start',
          px: 2.5,
          py: 1.75,
          borderBottom: `1px solid ${c.lineSoft}`,
          bgcolor: worst === 'VERT' ? c.surface : `${VERDICT_COLOR[worst]}0D`,
        }}
      >
        <Box sx={{ color: VERDICT_COLOR[worst], mt: '1px', display: 'flex' }}>
          <Icon size={20} strokeWidth={2} aria-hidden />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="subtitle1" component="h2" sx={{ fontWeight: 650, lineHeight: 1.3 }}>
            {worst === 'VERT' ? 'État du site : nominal' : worst === 'ORANGE' ? 'État du site : vigilance' : 'État du site : capacité insuffisante'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {sentence}
          </Typography>
        </Box>
        {canBrowse && (
          <Button size="small" component={RouterLink} to="/patrimoine" sx={{ flexShrink: 0, display: { xs: 'none', sm: 'inline-flex' } }}>
            Voir le patrimoine
          </Button>
        )}
      </Box>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr 1fr', sm: 'repeat(auto-fill, minmax(200px, 1fr))' },
          gap: '1px',
          bgcolor: c.lineSoft,
          '& > :last-child:nth-of-type(odd)': { gridColumn: { xs: 'span 2', sm: 'auto' } },
        }}
      >
        {list.map((g) => (
          <Box
            key={g.id}
            component={canBrowse ? 'button' : 'div'}
            type={canBrowse ? 'button' : undefined}
            onClick={canBrowse ? () => navigate(`/patrimoine?group=${encodeURIComponent(g.code)}`) : undefined}
            aria-label={`${g.code}, ${STATE_LABEL[g.state]}, ${g.availableCount} sur ${g.totalCount} disponibles`}
            sx={{
              all: 'unset',
              cursor: canBrowse ? 'pointer' : 'default',
              bgcolor: c.surface,
              px: 2,
              py: 1.5,
              display: 'grid',
              gap: 0.75,
              '&:hover': canBrowse ? { bgcolor: c.hover } : undefined,
              '&:focus-visible': { outline: `2px solid ${c.petrol}`, outlineOffset: -2 },
            }}
          >
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 1, justifyContent: 'space-between' }}>
              <Typography sx={{ fontWeight: 700, fontSize: '0.875rem', whiteSpace: 'nowrap' }}>{g.code}</Typography>
              <Typography sx={{ fontSize: '0.72rem', fontWeight: 600, color: VERDICT_COLOR[g.state], whiteSpace: 'nowrap' }}>{STATE_LABEL[g.state]}</Typography>
            </Box>
            <Typography variant="caption" color="text.secondary" noWrap>
              {g.name}, {g.zoneName}
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
              <UnitCells members={g.members} height={18} />
              <Typography variant="caption" sx={{ color: c.muted }}>
                {g.availableCount}/{g.totalCount} dispo., {MODE_LABELS[g.mode] ?? g.mode}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Paper>
  );
}

/* ---------- Responsable et administrateur ---------- */

function ManagerHome() {
  const month = useMemo(() => calendarPeriod(1), []);
  const report = useLoad((a) => a.kpis.report(month.from, month.to), [month.from]);
  const orders = useLoad((a) => a.workOrders.list());
  const parts = useLoad((a) => a.stock.parts());
  const inbox = useLoad((a) => a.notifications.inbox());
  useWorkOrderEvents((n) => {
    orders.reload();
    inbox.reload();
    if (n.kind === 'WO_CLOSED') parts.reload();
  });

  const open = (orders.data ?? []).filter(isOpen);
  const queue = open.filter((o) => reasons(o).length > 0).sort(byReason);
  const lowStock = (parts.data ?? []).filter((p) => p.belowThreshold);

  return (
    <ReportGrid>
      {report.data && <MonthKpis k={report.data} queue={queue} />}
      <Visual
        title={`File de travail (${queue.length})`}
        subtitle="OT qui attendent une décision : bloqués par la garde, en retard ou sans technicien"
        actions={
          <Button size="small" component={RouterLink} to="/ordres">
            Tous les OT
          </Button>
        }
        flush
      >
        <LoadState loading={orders.loading && !orders.data} error={orders.error} />
        {orders.data && <WorkTable orders={queue} manage showReason onChanged={orders.reload} empty="Rien en attente : aucun OT bloqué, en retard ou sans technicien." />}
      </Visual>

      <Box sx={{ gridColumn: 'span 12', display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, alignItems: 'start' }}>
        <Alerts items={inbox.data?.items ?? []} />
        <LowStock parts={lowStock} />
      </Box>
    </ReportGrid>
  );
}

function MonthKpis({ k, queue }: { k: KpiReport; queue: WorkOrder[] }) {
  const s = k.summary;
  const cmp = comparable(k);
  return (
    <KpiRow count={5}>
      <KpiCard
        label="Disponibilité du mois"
        value={fmt.num(s.availabilityPct, ' %')}
        delta={cmp ? points(s, k.previous, 'availabilityPct', 'up') : null}
        target="Objectif 99,9 %"
        hint={`${s.failures} panne(s), ${fmt.num(s.downtimeHours, ' h')} d'arrêt`}
      />
      <KpiCard label="OT ouverts" value={String(k.now.openWorkOrders)} hint={`${k.now.inProgress} en cours d'intervention`} />
      <KpiCard
        label="Bloqués par la garde"
        value={String(queue.filter(isBlocked).length)}
        hint="Démarrage refusé, groupe en rouge"
        tone={queue.some(isBlocked) ? c.crit : undefined}
      />
      <KpiCard label="OT en retard" value={String(k.now.overdueWorkOrders)} hint="Fin planifiée dépassée" tone={k.now.overdueWorkOrders ? c.warn : undefined} />
      <KpiCard label="Coût du mois" value={fmt.mad(s.totalCost)} delta={cmp ? relative(s.totalCost, k.previous.totalCost, 'down') : null} hint="Main d'œuvre et pièces" />
    </KpiRow>
  );
}

/* ---------- Technicien ---------- */

function TechnicianHome() {
  const orders = useLoad((a) => a.workOrders.list(true));
  const inbox = useLoad((a) => a.notifications.inbox());
  useWorkOrderEvents(() => {
    orders.reload();
    inbox.reload();
  });
  const open = (orders.data ?? []).filter(isOpen).sort(byUrgency);
  const running = open.filter((o) => o.status === 'IN_PROGRESS').length;

  return (
    <ReportGrid>
      <Visual
        title={`Mes interventions (${open.length})`}
        subtitle={
          running
            ? `${running} en cours${open.length > running ? ', les autres par priorité et date prévue' : ''}`
            : 'Par priorité et date prévue'
        }
        actions={
          <Button size="small" component={RouterLink} to="/ordres">
            Tous mes OT
          </Button>
        }
        flush
      >
        <LoadState loading={orders.loading && !orders.data} error={orders.error} />
        {orders.data && <WorkTable orders={open} onChanged={orders.reload} empty="Aucun OT ouvert à votre nom." />}
      </Visual>
      <Box sx={{ gridColumn: 'span 12' }}>
        <Alerts items={inbox.data?.items ?? []} />
      </Box>
    </ReportGrid>
  );
}

/* ---------- Direction ---------- */

function DirectionHome() {
  const month = useMemo(() => calendarPeriod(1), []);
  const half = useMemo(() => calendarPeriod(6), []);
  const current = useLoad((a) => a.kpis.report(month.from, month.to), [month.from]);
  const trend = useLoad((a) => a.kpis.report(half.from, half.to), [half.from]);
  const k = current.data;

  return (
    <ReportGrid>
      <LoadState loading={current.loading && !k} error={current.error} />
      {k && (
        <KpiRow count={4}>
          <KpiCard
            label="Disponibilité du mois"
            value={fmt.num(k.summary.availabilityPct, ' %')}
            delta={comparable(k) ? points(k.summary, k.previous, 'availabilityPct', 'up') : null}
            target="Objectif 99,9 %"
          />
          <KpiCard label="Pannes du mois" value={String(k.summary.failures)} delta={comparable(k) ? relative(k.summary.failures, k.previous.failures, 'down') : null} />
          <KpiCard
            label="Redondance dégradée"
            value={fmt.num(k.summary.degradedHours, ' h')}
            hint={`${k.summary.overrideCount} dérogation(s) ce mois`}
            tone={k.summary.overrideCount ? c.warn : undefined}
          />
          <KpiCard label="Coût du mois" value={fmt.mad(k.summary.totalCost)} delta={comparable(k) ? relative(k.summary.totalCost, k.previous.totalCost, 'down') : null} />
        </KpiRow>
      )}
      <Visual
        title="Activité des six derniers mois"
        subtitle="Interventions préventives et correctives, heures d'arrêt sur panne"
        actions={
          <Button size="small" variant="contained" component={RouterLink} to="/dashboards">
            Ouvrir le rapport complet
          </Button>
        }
      >
        {trend.data ? (
          <ComboChart
            data={monthRows(trend.data)}
            bars={[
              { key: 'preventive', label: 'Préventif', color: COLORS.preventive },
              { key: 'corrective', label: 'Correctif', color: COLORS.corrective },
            ]}
            line={{ key: 'downtimeHours', label: "Heures d'arrêt", color: COLORS.downtime }}
            lineFormat={(v) => fmt.num(v, ' h')}
            height={260}
          />
        ) : (
          <LoadState loading={trend.loading} error={trend.error} />
        )}
      </Visual>
    </ReportGrid>
  );
}

/* ---------- Blocs partagés ---------- */

function WorkTable({
  orders,
  manage = false,
  showReason = false,
  onChanged,
  empty,
}: {
  orders: WorkOrder[];
  manage?: boolean;
  showReason?: boolean;
  onChanged: () => void;
  empty: string;
}) {
  const [detailId, setDetailId] = useState<number | null>(null);
  const [assigning, setAssigning] = useState<WorkOrder | null>(null);
  const [starting, setStarting] = useState<WorkOrder | null>(null);
  const [closing, setClosing] = useState<WorkOrder | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const done = (text: string) => {
    setFlash(text);
    onChanged();
  };
  const pending = (o: WorkOrder) => o.status === 'CREATED' || o.status === 'ASSIGNED';

  return (
    <>
      {flash && (
        <Alert severity="success" onClose={() => setFlash(null)} sx={{ m: 1.5 }}>
          {flash}
        </Alert>
      )}
      {orders.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ px: 2.5, py: 3 }}>
          {empty}
        </Typography>
      ) : (
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead>
              <TableRow>
                {showReason && <TableCell>Motif</TableCell>}
                <TableCell>OT</TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Équipement et objet</TableCell>
                <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>Priorité</TableCell>
                <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>{showReason ? 'Technicien' : 'Statut'}</TableCell>
                <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' } }}>Prévu</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {orders.map((o) => (
                <TableRow key={o.id} hover sx={{ cursor: 'pointer' }} onClick={() => setDetailId(o.id)}>
                  {showReason && (
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Stack spacing={0.4}>
                        {reasons(o).map((r) => (
                          <ReasonTag key={r.key} reason={r} />
                        ))}
                      </Stack>
                    </TableCell>
                  )}
                  <TableCell sx={{ whiteSpace: 'nowrap' }}>
                    <Mono strong>{o.reference}</Mono>
                    <Typography variant="caption" color="text.secondary" component="div" sx={{ display: { xs: 'block', sm: 'none' } }}>
                      {o.equipmentCode}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ minWidth: 200, display: { xs: 'none', sm: 'table-cell' } }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {o.equipmentCode}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 1, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {o.title}
                    </Typography>
                    {o.assignedByName && (
                      <Typography variant="caption" sx={{ display: 'block', color: c.ink, fontWeight: 600 }}>
                        Affecté par {o.assignedByName}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell sx={{ display: { xs: 'none', md: 'table-cell' } }}>
                    <PriorityTag priority={o.priority} />
                  </TableCell>
                  <TableCell sx={{ display: { xs: 'none', md: 'table-cell' }, whiteSpace: 'nowrap' }}>
                    {showReason ? (
                      <Box>
                        {o.assigneeName ?? <Typography variant="body2" color="text.secondary">Non affecté</Typography>}
                        {o.assignedByName && (
                          <Typography variant="caption" sx={{ display: 'block', fontWeight: 600 }}>
                            Affecté par {o.assignedByName}
                          </Typography>
                        )}
                      </Box>
                    ) : (
                      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                        <WorkOrderStatusTag status={o.status} />
                        {o.guardVerdict && <VerdictChip verdict={o.guardVerdict} />}
                      </Stack>
                    )}
                  </TableCell>
                  <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' }, whiteSpace: 'nowrap' }}>
                    <Typography variant="body2" color={isOverdue(o) ? 'error' : undefined}>
                      {o.plannedStart ? fmt.dateTime(o.plannedStart) : '—'}
                    </Typography>
                  </TableCell>
                  <TableCell align="right" onClick={(e) => e.stopPropagation()} sx={{ whiteSpace: 'nowrap' }}>
                    {manage && pending(o) && (
                      <Button size="small" onClick={() => setAssigning(o)}>
                        {o.assigneeId == null ? 'Assigner' : 'Réassigner'}
                      </Button>
                    )}
                    {pending(o) && (
                      <Button size="small" variant={isBlocked(o) ? 'outlined' : 'contained'} onClick={() => setStarting(o)} sx={{ ml: 0.5 }}>
                        {isBlocked(o) && manage ? 'Dérogation' : 'Démarrer'}
                      </Button>
                    )}
                    {o.status === 'IN_PROGRESS' && (
                      <Button size="small" variant="contained" color="success" onClick={() => setClosing(o)}>
                        Clôturer
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      )}

      <GuardDialog
        workOrder={starting}
        onClose={() => setStarting(null)}
        onStarted={(_, message) => {
          setStarting(null);
          done(message);
        }}
      />
      <AssignDialog
        workOrder={assigning}
        onClose={() => setAssigning(null)}
        onDone={(wo) => {
          setAssigning(null);
          done(`${wo.reference} assigné à ${wo.assigneeName}.`);
        }}
      />
      <CloseWorkOrderDialog
        workOrder={closing}
        onClose={() => setClosing(null)}
        onDone={(d) => {
          setClosing(null);
          done(`${d.workOrder.reference} clôturé, coût ${fmt.mad((d.intervention?.laborCost ?? 0) + (d.intervention?.partsCost ?? 0))}.`);
        }}
      />
      <WorkOrderDrawer workOrderId={detailId} onClose={() => setDetailId(null)} />
    </>
  );
}

function ReasonTag({ reason }: { reason: Reason }) {
  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.75, fontSize: '0.75rem', fontWeight: 600, color: reason.color }}>
      <Box component="span" sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: reason.color, flexShrink: 0 }} />
      {reason.label}
    </Box>
  );
}

function SidePanel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <Paper sx={{ overflow: 'hidden' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 2, py: 1.25, borderBottom: `1px solid ${c.lineSoft}` }}>
        <Typography variant="subtitle2" component="h2" sx={{ flex: 1, fontWeight: 650 }}>
          {title}
        </Typography>
        {action}
      </Box>
      {children}
    </Paper>
  );
}

function Alerts({ items }: { items: { id: number; kind: string; message: string; link: string | null; read: boolean; createdAt: string }[] }) {
  const latest = items.slice(0, 5);
  return (
    <SidePanel title="Dernières alertes">
      {latest.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 2 }}>
          Aucune alerte récente.
        </Typography>
      ) : (
        latest.map((n) => (
          <Box
            key={n.id}
            component={n.link ? RouterLink : 'div'}
            to={n.link ?? undefined}
            sx={{
              display: 'block',
              px: 2,
              py: 1.1,
              color: 'inherit',
              textDecoration: 'none',
              '& + &': { borderTop: `1px solid ${c.lineSoft}` },
              '&:hover': n.link ? { bgcolor: c.hover } : undefined,
            }}
          >
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'baseline' }}>
              <Typography variant="caption" sx={{ fontWeight: 600, color: n.kind.includes('ROUGE') ? c.crit : n.kind.startsWith('REDUNDANCY') ? c.warn : c.muted, flex: 1 }}>
                {NOTIFICATION_LABELS[n.kind] ?? n.kind}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                {fmt.relative(n.createdAt)}
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ fontWeight: n.read ? 400 : 600, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
              {n.message}
            </Typography>
          </Box>
        ))
      )}
    </SidePanel>
  );
}

function LowStock({ parts }: { parts: { id: number; reference: string; name: string; quantityOnHand: number; minQuantity: number }[] }) {
  return (
    <SidePanel
      title={`Pièces sous le seuil (${parts.length})`}
      action={
        <Button size="small" component={RouterLink} to="/stock">
          Stock
        </Button>
      }
    >
      {parts.length === 0 ? (
        <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 2 }}>
          Aucune pièce sous son seuil minimal.
        </Typography>
      ) : (
        parts.slice(0, 6).map((p) => (
          <Box
            key={p.id}
            component={RouterLink}
            to={`/stock?part=${p.id}`}
            sx={{
              display: 'flex',
              gap: 1.5,
              alignItems: 'center',
              px: 2,
              py: 1,
              color: 'inherit',
              textDecoration: 'none',
              '& + &': { borderTop: `1px solid ${c.lineSoft}` },
              '&:hover': { bgcolor: c.hover },
            }}
          >
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Mono strong>{p.reference}</Mono>
              <Typography variant="caption" color="text.secondary" component="div" noWrap>
                {p.name}
              </Typography>
            </Box>
            <Typography variant="body2" sx={{ whiteSpace: 'nowrap', color: p.quantityOnHand === 0 ? c.crit : c.warn, fontWeight: 600 }}>
              {p.quantityOnHand} / {p.minQuantity}
            </Typography>
          </Box>
        ))
      )}
    </SidePanel>
  );
}

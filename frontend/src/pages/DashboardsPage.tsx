import {
  Box,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import { useMemo, useState, type ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { useLoad } from '../api/hooks';
import type { KpiReport, KpiSummary } from '../api/types';
import { HorizontalBars, StackedColumns } from '../components/charts';
import { CATEGORY_LABELS, fmt, label, LoadState, Mono, PageHeader, Section } from '../components/ui';

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const COLORS = { preventive: '#1E8E5A', corrective: '#C77700', rouge: '#C62E2E', blue: '#27348B', labor: '#5B7A99' };

const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** `months` mois civils se terminant par le mois en cours (aujourd'hui inclus). */
function calendarPeriod(months: number) {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth() - (months - 1), 1);
  return { from: isoDay(start), to: isoDay(today) };
}

const dayLabel = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(y, m - 1, d));
};

const monthLabel = (ym: string, withYear: boolean) => {
  const name = MONTHS[Number(ym.slice(5, 7)) - 1] ?? ym;
  return withYear ? `${name} ${ym.slice(2, 4)}` : name;
};

export function DashboardsPage() {
  const [months, setMonths] = useState(6);
  const period = useMemo(() => calendarPeriod(months), [months]);
  const report = useLoad((a) => a.kpis.report(period.from, period.to), [period.from, period.to]);
  const k = report.data;

  return (
    <Stack spacing={3}>
      <PageHeader
        title="Tableaux de bord"
        subtitle={
          k ? (
            <>
              Du {dayLabel(k.period.from)} au {dayLabel(k.period.to)} (aujourd'hui), comparé au {dayLabel(k.previousPeriod.from)} –{' '}
              {dayLabel(k.previousPeriod.to)}. Calculé sur les vues BI, mêmes chiffres que Power BI.
            </>
          ) : (
            'Indicateurs calculés sur les vues BI (mêmes chiffres que Power BI).'
          )
        }
        actions={
          <ToggleButtonGroup size="small" exclusive value={months} onChange={(_, v) => v && setMonths(v)} aria-label="Période">
            <ToggleButton value={1}>Mois en cours</ToggleButton>
            <ToggleButton value={3}>3 mois</ToggleButton>
            <ToggleButton value={6}>6 mois</ToggleButton>
            <ToggleButton value={12}>12 mois</ToggleButton>
          </ToggleButtonGroup>
        }
      />
      <LoadState loading={report.loading && !k} error={report.error} />
      {k && <Dashboard k={k} />}
    </Stack>
  );
}

function Dashboard({ k }: { k: KpiReport }) {
  const s = k.summary;
  const p = k.previous;
  const comparable = p.failures + p.preventiveCount + p.correctiveCount > 0 || p.totalCost > 0;
  const multiYear = new Set(k.monthly.map((m) => m.month.slice(0, 4))).size > 1;
  const months = k.monthly.map((m) => ({ ...m, label: monthLabel(m.month, multiYear) }));

  const read = quickRead(k);

  return (
    <>
      <Paper sx={{ p: 2.5, borderLeft: '3px solid #169BC4' }}>
        <Typography className="display" sx={{ fontWeight: 600, mb: 1 }}>
          Lecture rapide
        </Typography>
        {read.map((line) => (
          <Typography key={line} variant="body2" sx={{ mb: 0.5 }}>
            {line}
          </Typography>
        ))}
      </Paper>

      <Block title="Que se passe-t-il en ce moment ?" caption="État à l'instant de la consultation, indépendant de la période choisie">
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' } }}>
          <Snapshot label="OT ouverts" value={k.now.openWorkOrders} hint="Créés, assignés ou en cours" to="/ordres" />
          <Snapshot label="OT en cours" value={k.now.inProgress} hint="Intervention démarrée" to="/ordres" />
          <Snapshot
            label="OT en retard"
            value={k.now.overdueWorkOrders}
            hint="Fin planifiée dépassée, non démarrés"
            to="/ordres"
            accent={k.now.overdueWorkOrders > 0 ? COLORS.rouge : undefined}
          />
        </Box>
      </Block>

      <Block
        title="Le parc est-il disponible ?"
        caption={comparable ? 'Évolution par rapport à la période précédente de même durée' : 'Pas de données sur la période précédente : pas de comparaison'}
      >
        <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' } }}>
          <Kpi
            label="Disponibilité du parc"
            value={fmt.num(s.availabilityPct, ' %')}
            hint={`${s.equipmentCount} équipements · ${fmt.num(s.downtimeHours, ' h')} d'arrêt`}
            target="Objectif interne 99,9 %"
            spark={months.map((m) => m.downtimeHours)}
            delta={comparable ? points(s, p, 'availabilityPct', 'up') : null}
            help="1 − (heures d'arrêt sur panne ÷ heures-équipement de la période)"
          />
          <Kpi
            label="MTBF"
            value={fmt.num(s.mtbfHours, ' h')}
            hint="Temps moyen entre pannes"
            delta={comparable ? relative(s.mtbfHours, p.mtbfHours, 'up') : null}
            help="(heures-équipement − heures d'arrêt) ÷ nombre de pannes"
          />
          <Kpi
            label="MTTR"
            value={fmt.num(s.mttrHours, ' h')}
            hint="Temps moyen de réparation"
            delta={comparable ? relative(s.mttrHours, p.mttrHours, 'down') : null}
            help="Heures d'arrêt sur panne ÷ nombre de pannes"
          />
          <Kpi
            label="Pannes"
            value={String(s.failures)}
            hint={`${s.correctiveCount} interventions correctives`}
            spark={months.map((m) => m.failures)}
            delta={comparable ? relative(s.failures, p.failures, 'down') : null}
          />
          <Kpi
            label="Part du préventif"
            value={fmt.num(s.preventiveRatioPct, ' %')}
            hint={`${s.preventiveCount} préventives · ${s.correctiveCount} correctives`}
            target="Repère 60 %"
            spark={months.map((m) => (m.preventive + m.corrective === 0 ? 0 : (m.preventive / (m.preventive + m.corrective)) * 100))}
            delta={comparable ? points(s, p, 'preventiveRatioPct', 'up') : null}
            help="Interventions préventives ÷ (préventives + correctives)"
          />
          <Kpi
            label="Coût de maintenance"
            value={fmt.mad(s.totalCost)}
            hint={`Main d'œuvre ${fmt.mad(s.laborCost)} · pièces ${fmt.mad(s.partsCost)}`}
            spark={months.map((m) => m.cost)}
            delta={comparable ? relative(s.totalCost, p.totalCost, 'down') : null}
          />
          <Kpi
            label="Redondance dégradée"
            value={fmt.num(s.degradedHours, ' h')}
            hint="Heures ORANGE + ROUGE cumulées"
            delta={comparable ? relative(s.degradedHours, p.degradedHours, 'down') : null}
            accent={s.degradedHours > 0 ? COLORS.corrective : undefined}
          />
          <Kpi
            label="Dérogations"
            value={String(s.overrideCount)}
            hint="Démarrages en ROUGE accordés"
            delta={comparable ? relative(s.overrideCount, p.overrideCount, 'down') : null}
            accent={s.overrideCount > 0 ? COLORS.rouge : undefined}
          />
        </Box>
      </Block>

      <Block title="Qu'est-ce qui tombe en panne ?" caption="Pannes, arrêts et équipements les plus touchés">
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
          <Section title="Interventions par mois" padded>
            <StackedColumns
              columns={months.map((m) => ({ label: m.label, values: { preventive: m.preventive, corrective: m.corrective } }))}
              series={[
                { key: 'preventive', label: 'Préventif', color: COLORS.preventive },
                { key: 'corrective', label: 'Correctif', color: COLORS.corrective },
              ]}
              unit="Nombre d'interventions démarrées"
            />
          </Section>
          <Section title="Arrêt sur panne par mois" padded>
            <StackedColumns
              columns={months.map((m) => ({
                label: m.label,
                values: { downtime: m.downtimeHours },
                tooltip: `${m.label} : ${m.failures} panne(s), ${fmt.num(m.downtimeHours, ' h')} d'arrêt`,
              }))}
              series={[{ key: 'downtime', label: "Heures d'arrêt", color: COLORS.rouge }]}
              format={(v) => fmt.num(v)}
              unit="Heures d'arrêt (date de la panne)"
            />
          </Section>
        </Box>
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '2fr 3fr' }, mt: 2 }}>
          <Section title="Codes panne les plus fréquents" padded>
            <HorizontalBars
              rows={k.topFailures.map((f) => ({
                key: f.code,
                label: f.label,
                sub: f.code,
                segments: [{ value: f.count, color: COLORS.blue, label: 'Pannes' }],
              }))}
              empty="Aucune panne sur la période."
            />
          </Section>
          <Section title="Équipements les moins fiables (top 10)">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Équipement</TableCell>
                  <TableCell>Famille</TableCell>
                  <TableCell align="right">Pannes</TableCell>
                  <TableCell align="right">Arrêt</TableCell>
                  <TableCell align="right">MTTR</TableCell>
                  <TableCell align="right">Dispo.</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {k.reliability
                  .filter((r) => r.failures > 0)
                  .slice(0, 10)
                  .map((r) => (
                    <TableRow key={r.code} hover>
                      <TableCell>
                        <Tooltip title={r.name}>
                          <Box component="span">
                            <Mono strong>{r.code}</Mono>
                          </Box>
                        </Tooltip>
                      </TableCell>
                      <TableCell>{label(CATEGORY_LABELS, r.category)}</TableCell>
                      <TableCell align="right">
                        <Mono>{r.failures}</Mono>
                      </TableCell>
                      <TableCell align="right">
                        <Mono>{fmt.num(r.downtimeHours, ' h')}</Mono>
                      </TableCell>
                      <TableCell align="right">
                        <Mono>{fmt.num(r.mttrHours, ' h')}</Mono>
                      </TableCell>
                      <TableCell align="right">
                        <Mono strong>{fmt.num(r.availabilityPct, ' %')}</Mono>
                      </TableCell>
                    </TableRow>
                  ))}
                {k.reliability.every((r) => r.failures === 0) && <EmptyRow cols={6}>Aucune panne sur la période.</EmptyRow>}
              </TableBody>
            </Table>
          </Section>
        </Box>
      </Block>

      <Block title="La continuité est-elle assurée ?" caption="Temps passé sous le niveau de redondance nominal et dérogations accordées">
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '2fr 3fr' } }}>
          <Section title="Redondance dégradée par groupe" padded>
            <HorizontalBars
              rows={k.degradedByGroup.map((g) => ({
                key: g.code,
                label: <Mono strong>{g.code}</Mono>,
                sub: g.zone ?? g.name,
                segments: [
                  { value: g.orangeHours, color: COLORS.corrective, label: 'ORANGE' },
                  { value: g.rougeHours, color: COLORS.rouge, label: 'ROUGE' },
                ],
              }))}
              format={(v) => fmt.num(v, ' h')}
              empty="Aucun groupe dégradé sur la période : redondance nominale partout."
            />
            {k.degradedByGroup.some((g) => g.orangeHours + g.rougeHours > 0) && (
              <Box sx={{ display: 'flex', gap: 2, mt: 1.5 }}>
                <LegendDot color={COLORS.corrective} label="ORANGE : redondance réduite à N" />
                <LegendDot color={COLORS.rouge} label="ROUGE : sous N" />
              </Box>
            )}
          </Section>
          <Section title={`Dérogations de redondance (${k.overrides.length})`}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>OT</TableCell>
                  <TableCell>Équipement</TableCell>
                  <TableCell>Justification</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {k.overrides.map((o) => (
                  <TableRow key={o.reference}>
                    <TableCell>
                      <Mono>{fmt.day(o.at)}</Mono>
                    </TableCell>
                    <TableCell>
                      <Mono strong>{o.reference}</Mono>
                    </TableCell>
                    <TableCell>
                      <Mono>{o.equipment}</Mono>
                      <Typography variant="caption" color="text.secondary" component="div">
                        {o.group} · {o.manager}
                      </Typography>
                    </TableCell>
                    <TableCell sx={{ maxWidth: 360 }}>
                      <Typography variant="body2">{o.justification}</Typography>
                    </TableCell>
                  </TableRow>
                ))}
                {k.overrides.length === 0 && <EmptyRow cols={4}>Aucune dérogation sur la période.</EmptyRow>}
              </TableBody>
            </Table>
          </Section>
        </Box>
      </Block>

      <Block title="Combien ça coûte ?" caption="Main d'œuvre et pièces des interventions démarrées sur la période">
        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
          <Section title="Coût par mois" padded>
            <StackedColumns
              columns={months.map((m) => ({ label: m.label, values: { cost: m.cost } }))}
              series={[{ key: 'cost', label: 'Coût', color: COLORS.blue }]}
              format={(v) => fmt.mad(v)}
              axisFormat={(v) => (v >= 1000 ? `${fmt.num(v / 1000)} k` : fmt.num(v))}
              unit="MAD"
            />
          </Section>
          <Section title="Coût par équipement (top 10)">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Équipement</TableCell>
                  <TableCell align="right">Main d'œuvre</TableCell>
                  <TableCell align="right">Pièces</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell align="right">Part</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {k.costByEquipment.map((c) => (
                  <TableRow key={c.code} hover>
                    <TableCell>
                      <Tooltip title={c.name}>
                        <Box component="span">
                          <Mono strong>{c.code}</Mono>
                        </Box>
                      </Tooltip>
                    </TableCell>
                    <TableCell align="right">
                      <Mono>{fmt.mad(c.laborCost)}</Mono>
                    </TableCell>
                    <TableCell align="right">
                      <Mono>{fmt.mad(c.partsCost)}</Mono>
                    </TableCell>
                    <TableCell align="right">
                      <Mono strong>{fmt.mad(c.total)}</Mono>
                    </TableCell>
                    <TableCell align="right">
                      <Mono>{s.totalCost > 0 ? fmt.num((c.total / s.totalCost) * 100, ' %') : '—'}</Mono>
                    </TableCell>
                  </TableRow>
                ))}
                {k.costByEquipment.length === 0 && <EmptyRow cols={5}>Aucun coût sur la période.</EmptyRow>}
              </TableBody>
            </Table>
          </Section>
        </Box>
      </Block>
    </>
  );
}

type Delta = { text: string; good: boolean | null };

/** Écart en points pour les pourcentages. */
function points(s: KpiSummary, p: KpiSummary, key: 'availabilityPct' | 'preventiveRatioPct', better: 'up' | 'down'): Delta {
  const d = s[key] - p[key];
  if (Math.abs(d) < 0.05) return { text: 'stable', good: null };
  return { text: `${d > 0 ? '▲' : '▼'} ${fmt.num(Math.abs(d))} pt`, good: better === 'up' ? d > 0 : d < 0 };
}

/** Écart relatif ; sans base de comparaison, on ne calcule pas de pourcentage. */
function relative(current: number | null, previous: number | null, better: 'up' | 'down'): Delta | null {
  if (current == null || previous == null) return null;
  if (previous === 0) return current === 0 ? { text: 'stable', good: null } : { text: `▲ ${fmt.num(current)} (0 avant)`, good: better === 'up' };
  const pct = ((current - previous) / previous) * 100;
  if (Math.abs(pct) < 0.5) return { text: 'stable', good: null };
  return { text: `${pct > 0 ? '▲' : '▼'} ${fmt.num(Math.abs(pct))} %`, good: better === 'up' ? pct > 0 : pct < 0 };
}

function Block({ title, caption, children }: { title: string; caption: string; children: ReactNode }) {
  return (
    <Box component="section">
      <Box sx={{ mb: 1.25 }}>
        <Typography variant="h6" sx={{ fontWeight: 650 }}>
          {title}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {caption}
        </Typography>
      </Box>
      {children}
    </Box>
  );
}

function Snapshot({ label, value, hint, to, accent }: { label: string; value: number; hint: string; to: string; accent?: string }) {
  return (
    <Paper
      component={RouterLink}
      to={to}
      sx={{
        p: 2,
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        textDecoration: 'none',
        color: 'inherit',
        borderLeft: `3px solid ${accent ?? '#27348B'}`,
        '&:hover': { bgcolor: '#F7FAFC' },
      }}
    >
      <Typography className="mono" sx={{ fontSize: '1.8rem', fontWeight: 700, color: accent, minWidth: 48 }}>
        {value}
      </Typography>
      <Box>
        <Typography sx={{ fontWeight: 600, fontSize: '0.92rem' }}>{label}</Typography>
        <Typography variant="caption" color="text.secondary">
          {hint}
        </Typography>
      </Box>
    </Paper>
  );
}

function Kpi({
  label,
  value,
  hint,
  delta,
  accent,
  help,
  spark,
  target,
}: {
  label: string;
  value: string;
  hint: string;
  delta: Delta | null;
  accent?: string;
  help?: string;
  spark?: number[];
  target?: string;
}) {
  const deltaColor = delta?.good == null ? 'text.secondary' : delta.good ? '#1E8E5A' : '#C62E2E';
  return (
    <Paper sx={{ p: 2, borderTop: `3px solid ${accent ?? 'transparent'}` }}>
      <Tooltip title={help ?? ''} placement="top-start">
        <Typography color="text.secondary" sx={{ fontSize: '0.82rem', mb: 0.5, cursor: help ? 'help' : 'default' }}>
          {label}
        </Typography>
      </Tooltip>
      <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap' }}>
        <Typography className="display" sx={{ fontSize: '1.7rem', fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.15, color: accent }}>
          {value}
        </Typography>
        {delta && (
          <Typography className="mono" sx={{ fontSize: '0.75rem', fontWeight: 600, color: deltaColor }}>
            {delta.text}
          </Typography>
        )}
      </Box>
      {spark && spark.length > 1 && <Sparkline values={spark} />}
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
        {hint}
      </Typography>
      {target && (
        <Typography variant="caption" sx={{ color: '#169BC4' }}>
          {target}
        </Typography>
      )}
    </Paper>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  const w = 120;
  const h = 28;
  const step = w / (values.length - 1);
  const d = values.map((v, i) => `${i === 0 ? 'M' : 'L'} ${i * step} ${h - (v / max) * (h - 2) - 1}`).join(' ');
  return (
    <Box component="svg" viewBox={`0 0 ${w} ${h}`} sx={{ width: 120, height: 28, display: 'block', mt: 0.75 }} aria-hidden>
      <path d={d} fill="none" stroke="#169BC4" strokeWidth="1.5" />
    </Box>
  );
}

function quickRead(k: KpiReport) {
  const s = k.summary;
  const gap = s.availabilityPct - k.previous.availabilityPct;
  const trend = Math.abs(gap) < 0.05 ? 'stable par rapport à la période précédente' : `${gap > 0 ? 'en hausse' : 'en baisse'} de ${fmt.num(Math.abs(gap))} point`;
  const worst = [...k.reliability].filter((r) => r.failures > 0).sort((a, b) => b.failures - a.failures || b.downtimeHours - a.downtimeHours)[0];
  return [
    `Disponibilité ${fmt.num(s.availabilityPct, ' %')}, ${trend}.`,
    worst
      ? `Équipement le plus touché : ${worst.code}, ${worst.failures} panne(s), ${fmt.num(worst.downtimeHours, ' h')} d'arrêt.`
      : 'Aucune panne enregistrée sur la période.',
    s.degradedHours > 0
      ? `Redondance dégradée ${fmt.num(s.degradedHours, ' h')}, ${s.overrideCount} dérogation(s).`
      : 'Aucun temps de redondance dégradée sur la période.',
    `Coût ${fmt.mad(s.totalCost)}. ${fmt.num(s.preventiveRatioPct, ' %')} des interventions sont préventives.`,
  ];
}

function EmptyRow({ cols, children }: { cols: number; children: ReactNode }) {
  return (
    <TableRow>
      <TableCell colSpan={cols}>
        <Typography variant="body2" color="text.secondary">
          {children}
        </Typography>
      </TableCell>
    </TableRow>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <Box sx={{ width: 10, height: 10, bgcolor: color, borderRadius: '2px' }} />
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}

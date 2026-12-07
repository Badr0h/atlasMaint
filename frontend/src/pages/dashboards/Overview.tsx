import { Box, Typography } from '@mui/material';
import { ChevronRight } from 'lucide-react';
import { Link as RouterLink } from 'react-router-dom';
import type { KpiReport } from '../../api/types';
import { ComboChart, Donut, Gauge } from '../../components/bi/charts';
import { KpiCard, KpiRow, ReportGrid, Visual } from '../../components/bi/Visual';
import { fmt } from '../../components/ui';
import { c } from '../../tokens';
import { COLORS, comparable, kMad, monthRows, points, quickRead, relative } from './shared';

export function Overview({ k }: { k: KpiReport }) {
  const s = k.summary;
  const p = k.previous;
  const cmp = comparable(k);
  const months = monthRows(k);
  const gaugeMin = s.availabilityPct < 99 ? Math.max(0, Math.floor(s.availabilityPct) - 1) : 99;

  return (
    <ReportGrid>
      <KpiRow count={6}>
        <KpiCard
          label="Disponibilité du parc"
          value={fmt.num(s.availabilityPct, ' %')}
          delta={cmp ? points(s, p, 'availabilityPct', 'up') : null}
          hint={`${s.equipmentCount} équipements suivis`}
          target="Objectif 99,9 %"
          help="1 − (heures d'arrêt sur panne ÷ heures-équipement de la période)"
        />
        <KpiCard
          label="MTBF"
          value={fmt.num(s.mtbfHours, ' h')}
          delta={cmp ? relative(s.mtbfHours, p.mtbfHours, 'up') : null}
          hint="Temps moyen entre deux pannes"
          help="(heures-équipement − heures d'arrêt) ÷ nombre de pannes"
        />
        <KpiCard
          label="MTTR"
          value={fmt.num(s.mttrHours, ' h')}
          delta={cmp ? relative(s.mttrHours, p.mttrHours, 'down') : null}
          hint="Temps moyen de réparation"
          help="Heures d'arrêt sur panne ÷ nombre de pannes"
        />
        <KpiCard
          label="Pannes"
          value={String(s.failures)}
          delta={cmp ? relative(s.failures, p.failures, 'down') : null}
          hint={`${fmt.num(s.downtimeHours, ' h')} d'arrêt cumulé`}
          spark={months.map((m) => m.failures)}
        />
        <KpiCard
          label="Part du préventif"
          value={fmt.num(s.preventiveRatioPct, ' %')}
          delta={cmp ? points(s, p, 'preventiveRatioPct', 'up') : null}
          hint={`${s.preventiveCount} préventives, ${s.correctiveCount} correctives`}
          target="Repère 60 %"
          help="Interventions préventives ÷ (préventives + correctives)"
        />
        <KpiCard
          label="Coût de maintenance"
          value={fmt.mad(s.totalCost)}
          delta={cmp ? relative(s.totalCost, p.totalCost, 'down') : null}
          hint="Main d'œuvre et pièces"
          spark={months.map((m) => m.cost)}
        />
      </KpiRow>

      <Visual
        cols={8}
        title="Interventions et arrêts par mois"
        subtitle="Interventions démarrées dans le mois, heures d'arrêt rattachées à la date de la panne"
      >
        <ComboChart
          data={months}
          bars={[
            { key: 'preventive', label: 'Préventif', color: COLORS.preventive },
            { key: 'corrective', label: 'Correctif', color: COLORS.corrective },
          ]}
          line={{ key: 'downtimeHours', label: "Heures d'arrêt", color: COLORS.downtime }}
          lineFormat={(v) => fmt.num(v, ' h')}
        />
      </Visual>

      <Visual cols={4} mdCols={6} title="Disponibilité contre l'objectif" info="Le repère noir marque l'objectif interne de 99,9 %.">
        <Box sx={{ display: 'grid', placeItems: 'center', height: '100%', minHeight: 240 }}>
          <Gauge
            value={s.availabilityPct}
            min={gaugeMin}
            max={100}
            target={99.9}
            format={(v) => fmt.num(v, ' %')}
            caption={
              s.availabilityPct >= 99.9
                ? 'Objectif atteint sur la période.'
                : `Écart à l'objectif : ${fmt.num(99.9 - s.availabilityPct)} point, soit ${fmt.num(s.downtimeHours, ' h')} d'arrêt sur panne.`
            }
          />
        </Box>
      </Visual>

      <Visual cols={4} mdCols={6} title="Préventif et correctif" subtitle="Répartition des interventions démarrées">
        <Donut
          centerLabel="interventions"
          slices={[
            { key: 'p', label: 'Préventif', value: s.preventiveCount, color: COLORS.preventive },
            { key: 'c', label: 'Correctif', value: s.correctiveCount, color: COLORS.corrective },
          ]}
          format={(v) => fmt.num(v)}
        />
      </Visual>

      <Visual cols={4} mdCols={6} title="Situation actuelle" subtitle="À l'instant, indépendant de la période" flush>
        <NowRow label="OT ouverts" hint="Créés, assignés ou en cours" value={k.now.openWorkOrders} />
        <NowRow label="OT en cours" hint="Intervention démarrée" value={k.now.inProgress} />
        <NowRow label="OT en retard" hint="Fin planifiée dépassée, non démarrés" value={k.now.overdueWorkOrders} tone={k.now.overdueWorkOrders > 0 ? c.crit : undefined} />
      </Visual>

      <Visual cols={4} mdCols={12} title="Synthèse de la période">
        <Box component="ul" sx={{ m: 0, pl: 2.25, display: 'grid', gap: 1 }}>
          {quickRead(k).map((line) => (
            <Typography key={line} component="li" variant="body2" sx={{ '&::marker': { color: c.petrol } }}>
              {line}
            </Typography>
          ))}
        </Box>
        <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 2, mb: 0 }}>
          Coût moyen par intervention : {fmt.mad(s.preventiveCount + s.correctiveCount ? s.totalCost / (s.preventiveCount + s.correctiveCount) : null)}. Coût
          mensuel moyen : {kMad(months.length ? s.totalCost / months.length : 0)}&nbsp;MAD.
        </Typography>
      </Visual>
    </ReportGrid>
  );
}

function NowRow({ label, hint, value, tone }: { label: string; hint: string; value: number; tone?: string }) {
  return (
    <Box
      component={RouterLink}
      to="/ordres"
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        px: 2.5,
        py: 1.5,
        color: 'inherit',
        textDecoration: 'none',
        '& + &': { borderTop: `1px solid ${c.lineSoft}` },
        '&:hover': { bgcolor: c.hover },
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {label}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {hint}
        </Typography>
      </Box>
      <Typography sx={{ fontSize: '1.5rem', fontWeight: 600, fontStretch: '88%', color: tone ?? c.ink, minWidth: 36, textAlign: 'right' }}>{value}</Typography>
      <ChevronRight size={16} color={c.faint} aria-hidden />
    </Box>
  );
}

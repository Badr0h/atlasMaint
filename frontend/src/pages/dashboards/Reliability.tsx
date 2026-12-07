import { Typography } from '@mui/material';
import type { KpiReport } from '../../api/types';
import { BarChartH, Pareto } from '../../components/bi/charts';
import { MatrixTable, type MatrixColumn } from '../../components/bi/MatrixTable';
import { EmptyVisual, KpiCard, KpiRow, ReportGrid, Visual } from '../../components/bi/Visual';
import { CATEGORY_LABELS, fmt, Mono } from '../../components/ui';
import { c } from '../../tokens';
import { availabilityTone, comparable, relative } from './shared';

type Rel = KpiReport['reliability'][number];

const COLUMNS: MatrixColumn<Rel>[] = [
  {
    key: 'equipment',
    label: 'Équipement',
    render: (r) => (
      <>
        <Mono>{r.code}</Mono>
        <Typography variant="caption" color="text.secondary" component="div" noWrap title={r.name} sx={{ maxWidth: 220 }}>
          {r.name}
        </Typography>
      </>
    ),
    total: () => 'Total',
  },
  { key: 'category', label: 'Famille', render: (r) => CATEGORY_LABELS[r.category] ?? r.category },
  { key: 'failures', label: 'Pannes', align: 'right', value: (r) => r.failures, bar: c.graphite, total: 'sum' },
  { key: 'downtime', label: "Heures d'arrêt", align: 'right', value: (r) => r.downtimeHours, format: (v) => fmt.num(v, ' h'), bar: c.crit, total: 'sum' },
  { key: 'mttr', label: 'MTTR', align: 'right', value: (r) => r.mttrHours, format: (v) => fmt.num(v, ' h') },
  { key: 'mtbf', label: 'MTBF', align: 'right', value: (r) => r.mtbfHours, format: (v) => fmt.num(v, ' h') },
  { key: 'availability', label: 'Disponibilité', align: 'right', value: (r) => r.availabilityPct, format: (v) => fmt.num(v, ' %'), tone: availabilityTone },
];

export function Reliability({ k }: { k: KpiReport }) {
  const s = k.summary;
  const p = k.previous;
  const cmp = comparable(k);
  const affected = k.reliability.filter((r) => r.failures > 0);
  const shown = k.topFailures.reduce((a, f) => a + f.count, 0);

  const families = Object.values(
    affected.reduce<Record<string, { label: string; failures: number; downtime: number }>>((acc, r) => {
      const f = (acc[r.category] ??= { label: CATEGORY_LABELS[r.category] ?? r.category, failures: 0, downtime: 0 });
      f.failures += r.failures;
      f.downtime += r.downtimeHours;
      return acc;
    }, {}),
  )
    .map((f) => ({ label: f.label, mttr: Math.round((f.downtime / f.failures) * 10) / 10, failures: f.failures }))
    .sort((a, b) => b.mttr - a.mttr);

  return (
    <ReportGrid>
      <KpiRow count={4}>
        <KpiCard label="Pannes" value={String(s.failures)} delta={cmp ? relative(s.failures, p.failures, 'down') : null} hint="Défaillances enregistrées sur la période" />
        <KpiCard
          label="Équipements touchés"
          value={`${affected.length} / ${s.equipmentCount}`}
          hint={`${fmt.num(s.equipmentCount ? (affected.length / s.equipmentCount) * 100 : 0, ' %')} du parc suivi`}
        />
        <KpiCard
          label="MTBF"
          value={fmt.num(s.mtbfHours, ' h')}
          delta={cmp ? relative(s.mtbfHours, p.mtbfHours, 'up') : null}
          hint="Plus il est élevé, mieux c'est"
          help="(heures-équipement − heures d'arrêt) ÷ nombre de pannes"
        />
        <KpiCard
          label="MTTR"
          value={fmt.num(s.mttrHours, ' h')}
          delta={cmp ? relative(s.mttrHours, p.mttrHours, 'down') : null}
          hint="Plus il est bas, mieux c'est"
          help="Heures d'arrêt sur panne ÷ nombre de pannes"
        />
      </KpiRow>

      <Visual
        cols={7}
        title="Codes panne les plus fréquents"
        subtitle={`Pareto des ${k.topFailures.length} codes principaux : ${shown} des ${s.failures} pannes de la période, part cumulée rapportée au total`}
        info="Les codes à gauche du repère 80 % concentrent l'essentiel des pannes : ce sont les priorités du plan préventif."
      >
        {k.topFailures.length ? (
          <Pareto rows={k.topFailures.map((f) => ({ key: f.code, label: f.label, value: f.count }))} total={s.failures} />
        ) : (
          <EmptyVisual>Aucune panne enregistrée sur la période.</EmptyVisual>
        )}
      </Visual>

      <Visual cols={5} title="MTTR par famille d'équipement" subtitle="Durée moyenne d'arrêt par panne, en heures">
        {families.length ? (
          <BarChartH
            data={families}
            series={[{ key: 'mttr', label: 'MTTR', color: c.petrol }]}
            format={(v) => fmt.num(v, ' h')}
            labelWidth={150}
          />
        ) : (
          <EmptyVisual>Pas de panne, donc pas de temps de réparation à mesurer.</EmptyVisual>
        )}
        {families.length > 0 && (
          <Typography variant="caption" color="text.secondary" component="p" sx={{ mt: 1, mb: 0 }}>
            {families.map((f) => `${f.label} : ${f.failures} panne(s)`).join(', ')}.
          </Typography>
        )}
      </Visual>

      <Visual
        title="Équipements les moins fiables"
        subtitle={`${affected.length} équipement(s) avec au moins une panne, ${s.equipmentCount - affected.length} sans panne masqué(s). Cliquez un en-tête pour trier.`}
        info="Disponibilité en vert à l'objectif de 99,9 %, en ocre entre 99 et 99,5 %, en rouge sous 99 %."
        flush
      >
        <MatrixTable rows={affected} columns={COLUMNS} rowKey={(r) => r.code} defaultSort={{ key: 'failures', dir: 'desc' }} empty="Aucune panne sur la période." />
      </Visual>
    </ReportGrid>
  );
}

import { Typography } from '@mui/material';
import type { KpiReport } from '../../api/types';
import { BarChartH, ColumnChart, Donut } from '../../components/bi/charts';
import { MatrixTable, type MatrixColumn } from '../../components/bi/MatrixTable';
import { EmptyVisual, KpiCard, KpiRow, ReportGrid, Visual } from '../../components/bi/Visual';
import { fmt, Mono } from '../../components/ui';
import { COLORS, comparable, kMad, monthRows, relative } from './shared';

type Cost = KpiReport['costByEquipment'][number];

export function Costs({ k }: { k: KpiReport }) {
  const s = k.summary;
  const p = k.previous;
  const cmp = comparable(k);
  const months = monthRows(k);
  const interventions = s.preventiveCount + s.correctiveCount;
  const prevInterventions = p.preventiveCount + p.correctiveCount;
  const avg = interventions ? s.totalCost / interventions : null;
  const prevAvg = prevInterventions ? p.totalCost / prevInterventions : null;
  const top = k.costByEquipment;
  const topTotal = top.reduce((a, r) => a + r.total, 0);

  const columns: MatrixColumn<Cost>[] = [
    {
      key: 'equipment',
      label: 'Équipement',
      render: (r) => (
        <>
          <Mono>{r.code}</Mono>
          <Typography variant="caption" color="text.secondary" component="div" noWrap title={r.name} sx={{ maxWidth: 200 }}>
            {r.name}
          </Typography>
        </>
      ),
      total: () => `Total des ${top.length} premiers`,
    },
    { key: 'labor', label: "Main d'œuvre", align: 'right', value: (r) => r.laborCost, format: fmt.mad, total: 'sum' },
    { key: 'parts', label: 'Pièces', align: 'right', value: (r) => r.partsCost, format: fmt.mad, total: 'sum' },
    { key: 'total', label: 'Total', align: 'right', value: (r) => r.total, format: fmt.mad, bar: COLORS.cost, total: 'sum' },
    {
      key: 'share',
      label: 'Part du coût total',
      align: 'right',
      value: (r) => (s.totalCost ? (r.total / s.totalCost) * 100 : 0),
      format: (v) => fmt.num(v, ' %'),
      total: (rows) => fmt.num(s.totalCost ? (rows.reduce((a, r) => a + r.total, 0) / s.totalCost) * 100 : 0, ' %'),
    },
  ];

  return (
    <ReportGrid>
      <KpiRow count={4}>
        <KpiCard
          label="Coût total"
          value={fmt.mad(s.totalCost)}
          delta={cmp ? relative(s.totalCost, p.totalCost, 'down') : null}
          hint="Interventions démarrées sur la période"
          spark={months.map((m) => m.cost)}
        />
        <KpiCard label="Main d'œuvre" value={fmt.mad(s.laborCost)} delta={cmp ? relative(s.laborCost, p.laborCost, 'down') : null} hint="Heures pointées × taux horaire" />
        <KpiCard label="Pièces" value={fmt.mad(s.partsCost)} delta={cmp ? relative(s.partsCost, p.partsCost, 'down') : null} hint="Sorties de stock valorisées" />
        <KpiCard
          label="Coût moyen par intervention"
          value={fmt.mad(avg == null ? null : Math.round(avg))}
          delta={cmp ? relative(avg, prevAvg, 'down') : null}
          hint={`${interventions} interventions`}
        />
      </KpiRow>

      <Visual cols={8} title="Coût mensuel" subtitle="Main d'œuvre et pièces, en milliers de MAD">
        <ColumnChart
          data={months.map((m) => ({ label: m.label, cost: m.cost }))}
          series={[{ key: 'cost', label: 'Coût', color: COLORS.cost }]}
          format={kMad}
          legend={false}
        />
      </Visual>

      <Visual cols={4} mdCols={12} title="Répartition du coût" subtitle="Main d'œuvre et pièces">
        <Donut
          centerLabel="MAD"
          slices={[
            { key: 'labor', label: "Main d'œuvre", value: s.laborCost, color: COLORS.labor },
            { key: 'parts', label: 'Pièces', value: s.partsCost, color: COLORS.parts },
          ]}
          format={kMad}
        />
      </Visual>

      <Visual
        cols={5}
        title="Coût par équipement"
        subtitle={`Les ${top.length} équipements les plus coûteux, ${fmt.num(s.totalCost ? (topTotal / s.totalCost) * 100 : 0, ' %')} du coût total`}
      >
        {top.length ? (
          <BarChartH
            data={top.map((r) => ({ label: r.code, labor: r.laborCost, parts: r.partsCost }))}
            series={[
              { key: 'labor', label: "Main d'œuvre", color: COLORS.labor },
              { key: 'parts', label: 'Pièces', color: COLORS.parts },
            ]}
            format={kMad}
            labelWidth={96}
          />
        ) : (
          <EmptyVisual>Aucune intervention chiffrée sur la période.</EmptyVisual>
        )}
      </Visual>

      <Visual cols={7} title="Détail des coûts par équipement" subtitle="Montants en MAD, cliquez un en-tête pour trier" flush>
        <MatrixTable rows={top} columns={columns} rowKey={(r) => r.code} defaultSort={{ key: 'total', dir: 'desc' }} empty="Aucune intervention chiffrée sur la période." />
      </Visual>
    </ReportGrid>
  );
}

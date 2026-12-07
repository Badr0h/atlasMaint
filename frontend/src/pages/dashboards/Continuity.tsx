import { Box, Typography } from '@mui/material';
import { ShieldCheck } from 'lucide-react';
import type { KpiReport } from '../../api/types';
import { BarChartH } from '../../components/bi/charts';
import { MatrixTable, type MatrixColumn } from '../../components/bi/MatrixTable';
import { EmptyVisual, KpiCard, KpiRow, ReportGrid, Visual } from '../../components/bi/Visual';
import { fmt, Mono } from '../../components/ui';
import { c } from '../../tokens';
import { COLORS, comparable, relative } from './shared';

type Group = KpiReport['degradedByGroup'][number];
type Override = KpiReport['overrides'][number];

const OVERRIDE_COLUMNS: MatrixColumn<Override>[] = [
  { key: 'at', label: 'Date', value: (o) => new Date(o.at).getTime(), render: (o) => fmt.dateTime(o.at), width: 170 },
  { key: 'reference', label: 'OT', render: (o) => <Mono>{o.reference}</Mono> },
  { key: 'equipment', label: 'Équipement', render: (o) => <Mono>{o.equipment}</Mono> },
  { key: 'group', label: 'Groupe', render: (o) => o.group },
  { key: 'manager', label: 'Responsable', render: (o) => o.manager },
];

export function Continuity({ k }: { k: KpiReport }) {
  const s = k.summary;
  const p = k.previous;
  const cmp = comparable(k);
  const hours = k.period.hours;
  const groups = k.degradedByGroup.filter((g) => g.orangeHours + g.rougeHours > 0);
  const rougeTotal = groups.reduce((a, g) => a + g.rougeHours, 0);

  const columns: MatrixColumn<Group>[] = [
    {
      key: 'group',
      label: 'Groupe',
      render: (g) => (
        <>
          <Mono>{g.code}</Mono>
          <Typography variant="caption" color="text.secondary" component="div" noWrap title={g.zone ?? undefined} sx={{ maxWidth: 220 }}>
            {g.name}
          </Typography>
        </>
      ),
      total: () => 'Total',
    },
    { key: 'orange', label: 'Orange', align: 'right', value: (g) => g.orangeHours, format: (v) => fmt.num(v, ' h'), total: 'sum' },
    { key: 'rouge', label: 'Rouge', align: 'right', value: (g) => g.rougeHours, format: (v) => fmt.num(v, ' h'), tone: (v) => (v > 0 ? c.crit : undefined), total: 'sum' },
    { key: 'total', label: 'Total dégradé', align: 'right', value: (g) => g.orangeHours + g.rougeHours, format: (v) => fmt.num(v, ' h'), bar: c.warn, total: 'sum' },
    {
      key: 'share',
      label: '% période',
      align: 'right',
      value: (g) => (hours ? ((g.orangeHours + g.rougeHours) / hours) * 100 : 0),
      format: (v) => fmt.num(v, ' %'),
    },
  ];

  return (
    <ReportGrid>
      <KpiRow count={4}>
        <KpiCard
          label="Heures de redondance dégradée"
          value={fmt.num(s.degradedHours, ' h')}
          delta={cmp ? relative(s.degradedHours, p.degradedHours, 'down') : null}
          hint="Tous groupes confondus, orange et rouge"
        />
        <KpiCard label="Dont en rouge" value={fmt.num(rougeTotal, ' h')} hint="Plus aucune unité de secours" tone={rougeTotal > 0 ? c.crit : undefined} />
        <KpiCard
          label="Groupes touchés"
          value={`${groups.length} / ${k.degradedByGroup.length}`}
          hint="Au moins une heure hors état vert"
        />
        <KpiCard
          label="Dérogations accordées"
          value={String(s.overrideCount)}
          delta={cmp ? relative(s.overrideCount, p.overrideCount, 'down') : null}
          hint="Démarrages autorisés malgré un groupe rouge"
          tone={s.overrideCount > 0 ? c.warn : undefined}
        />
      </KpiRow>

      <Visual
        cols={5}
        title="Redondance dégradée par groupe"
        subtitle="Heures passées en orange et en rouge"
        info="Orange : le groupe tourne sans marge de secours complète. Rouge : la prochaine panne coupe le service."
      >
        {groups.length ? (
          <BarChartH
            data={groups.map((g) => ({ label: g.code, orange: g.orangeHours, rouge: g.rougeHours }))}
            series={[
              { key: 'orange', label: 'Orange', color: COLORS.orange },
              { key: 'rouge', label: 'Rouge', color: COLORS.rouge },
            ]}
            format={(v) => fmt.num(v, ' h')}
            labelWidth={96}
          />
        ) : (
          <EmptyVisual>Tous les groupes sont restés en vert sur la période.</EmptyVisual>
        )}
      </Visual>

      <Visual cols={7} title="Détail par groupe" subtitle={`Orange : secours réduit. Rouge : plus de secours. Rapporté aux ${fmt.num(hours, ' h')} de la période.`} flush>
        <MatrixTable rows={groups} columns={columns} rowKey={(g) => g.code} defaultSort={{ key: 'total', dir: 'desc' }} empty="Aucune dégradation sur la période." />
      </Visual>

      <Visual
        title={`Dérogations de redondance (${k.overrides.length})`}
        subtitle="Interventions démarrées alors que leur groupe était en rouge. Cliquez une ligne pour lire la justification."
        flush
      >
        {k.overrides.length ? (
          <MatrixTable
            rows={k.overrides}
            columns={OVERRIDE_COLUMNS}
            rowKey={(o) => `${o.reference}-${o.at}`}
            defaultSort={{ key: 'at', dir: 'desc' }}
            expand={(o) => (
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Justification de {o.manager}
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.25, whiteSpace: 'pre-wrap', maxWidth: 820 }}>
                  {o.justification}
                </Typography>
              </Box>
            )}
          />
        ) : (
          <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start', px: 2.5, py: 2.5, color: c.muted }}>
            <ShieldCheck size={18} color={c.ok} aria-hidden />
            <Typography variant="body2">
              Aucune dérogation sur la période : aucune intervention n'a été lancée sur un groupe en rouge sans attendre le retour d'une unité de secours.
            </Typography>
          </Box>
        )}
      </Visual>
    </ReportGrid>
  );
}

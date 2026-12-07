import { Box, Paper, Stack, Tab, Tabs, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { CalendarRange } from 'lucide-react';
import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLoad } from '../api/hooks';
import { LoadState, PageHeader } from '../components/ui';
import { c } from '../tokens';
import { Continuity } from './dashboards/Continuity';
import { Costs } from './dashboards/Costs';
import { Overview } from './dashboards/Overview';
import { Reliability } from './dashboards/Reliability';
import { calendarPeriod, dayLabel } from './dashboards/shared';

const PAGES = [
  { key: 'synthese', label: "Vue d'ensemble" },
  { key: 'fiabilite', label: 'Fiabilité' },
  { key: 'continuite', label: 'Continuité de service' },
  { key: 'couts', label: 'Coûts' },
] as const;
type PageKey = (typeof PAGES)[number]['key'];

const PERIODS = [
  { months: 1, label: 'Mois en cours' },
  { months: 3, label: '3 mois' },
  { months: 6, label: '6 mois' },
  { months: 12, label: '12 mois' },
];

export function DashboardsPage() {
  const [params, setParams] = useSearchParams();
  const page: PageKey = PAGES.some((p) => p.key === params.get('page')) ? (params.get('page') as PageKey) : 'synthese';
  const months = PERIODS.some((p) => String(p.months) === params.get('mois')) ? Number(params.get('mois')) : 6;
  const period = useMemo(() => calendarPeriod(months), [months]);
  const report = useLoad((a) => a.kpis.report(period.from, period.to), [period.from, period.to]);
  const k = report.data;

  const update = (key: string, value: string) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p);
        next.set(key, value);
        return next;
      },
      { replace: true },
    );

  return (
    <Stack spacing={2.5}>
      <PageHeader title="Tableaux de bord" subtitle="Indicateurs de maintenance calculés sur les vues BI, mêmes chiffres que le rapport Power BI." />

      <Paper sx={{ position: { xs: 'static', md: 'sticky' }, top: 56, zIndex: 5, boxShadow: `0 -12px 0 ${c.canvas}, 0 6px 12px -10px rgba(30, 38, 40, 0.35)`, display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 1.5, px: 1.5, py: 0.75 }}>
        <Tabs
          value={page}
          onChange={(_, v: PageKey) => update('page', v)}
          variant="scrollable"
          scrollButtons="auto"
          aria-label="Pages du rapport"
          sx={{ flex: '1 1 auto', minWidth: 0, '& .MuiTab-root': { px: 1.75, color: c.muted }, '& .Mui-selected': { color: c.ink } }}
        >
          {PAGES.map((p) => (
            <Tab key={p.key} value={p.key} label={p.label} />
          ))}
        </Tabs>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
          <ToggleButtonGroup size="small" exclusive value={months} onChange={(_, v) => v && update('mois', String(v))} aria-label="Période">
            {PERIODS.map((p) => (
              <ToggleButton key={p.months} value={p.months}>
                {p.label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Box>
      </Paper>

      {k && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, color: c.muted, flexWrap: 'wrap' }}>
          <CalendarRange size={15} strokeWidth={1.75} aria-hidden />
          <Typography variant="body2">
            Du {dayLabel(k.period.from)} au {dayLabel(k.period.to)}, comparé au {dayLabel(k.previousPeriod.from)} au {dayLabel(k.previousPeriod.to)}.
          </Typography>
        </Box>
      )}

      <LoadState loading={report.loading && !k} error={report.error} />
      {k && (
        <Box role="tabpanel" aria-label={PAGES.find((p) => p.key === page)?.label} sx={{ opacity: report.loading ? 0.6 : 1, transition: 'opacity 120ms' }}>
          {page === 'synthese' && <Overview k={k} />}
          {page === 'fiabilite' && <Reliability k={k} />}
          {page === 'continuite' && <Continuity k={k} />}
          {page === 'couts' && <Costs k={k} />}
        </Box>
      )}
    </Stack>
  );
}

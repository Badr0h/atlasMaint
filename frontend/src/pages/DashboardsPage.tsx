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
import { useMemo, useState } from 'react';
import { useLoad } from '../api/hooks';
import type { KpiReport } from '../api/types';
import { CATEGORY_LABELS, fmt, label, LoadState, Mono, PageHeader, Section } from '../components/ui';

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const monthLabel = (ym: string) => MONTHS[Number(ym.slice(5, 7)) - 1] ?? ym;

function isoMonthsAgo(months: number) {
  const d = new Date();
  d.setMonth(d.getMonth() - months);
  return d.toISOString().slice(0, 10);
}

export function DashboardsPage() {
  const [months, setMonths] = useState(6);
  const from = useMemo(() => isoMonthsAgo(months), [months]);
  const report = useLoad((a) => a.kpis.report(from), [from]);
  const k = report.data;

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Tableaux de bord"
        subtitle="Indicateurs calculés sur les vues BI (mêmes chiffres que Power BI). Les heures de redondance dégradée sont l'indicateur de continuité propre à AtlasMaint."
        actions={
          <ToggleButtonGroup size="small" exclusive value={months} onChange={(_, v) => v && setMonths(v)}>
            <ToggleButton value={1}>1 mois</ToggleButton>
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
  return (
    <>
      <Box sx={{ display: 'grid', gap: 1.5, gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' } }}>
        <Kpi label="Disponibilité du parc" value={fmt.num(s.availabilityPct, ' %')} hint={`${s.equipmentCount} équipements suivis`} />
        <Kpi label="MTBF" value={fmt.num(s.mtbfHours, ' h')} hint={`${s.failures} pannes sur la période`} mono />
        <Kpi label="MTTR" value={fmt.num(s.mttrHours, ' h')} hint="Panne → clôture de l'OT" mono />
        <Kpi
          label="Préventif / correctif"
          value={fmt.num(s.preventiveRatioPct, ' %')}
          hint={`${s.preventiveCount} préventifs · ${s.correctiveCount} correctifs`}
        />
        <Kpi label="Coût maintenance" value={fmt.mad(s.totalCost)} hint={`Pièces ${fmt.mad(s.partsCost)}`} />
        <Kpi
          label="Redondance dégradée"
          value={fmt.num(s.degradedHours, ' h')}
          hint="Heures ORANGE + ROUGE cumulées"
          accent="#B86E00"
          mono
        />
        <Kpi label="Dérogations" value={String(s.overrideCount)} hint="Démarrages ROUGE accordés" accent="#B42318" />
        <Kpi label="OT ouverts" value={String(s.openWorkOrders)} hint="Créés, assignés ou en cours" />
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '3fr 2fr' } }}>
        <Section title="Activité mensuelle" padded>
          <MonthlyChart data={k.monthly} />
        </Section>
        <Section title="Top codes panne" padded>
          <HBars rows={k.topFailures.map((f) => ({ label: f.label, sub: f.code, value: f.count }))} color="#1565A8" />
        </Section>
      </Box>

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
        <Section title="Redondance dégradée par groupe (heures)" padded>
          <DegradedChart rows={k.degradedByGroup} />
        </Section>
        <Section title="Coût par équipement (top 10)">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Équipement</TableCell>
                <TableCell align="right">Main d'œuvre</TableCell>
                <TableCell align="right">Pièces</TableCell>
                <TableCell align="right">Total</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {k.costByEquipment.map((c) => (
                <TableRow key={c.code}>
                  <TableCell>
                    <Mono strong>{c.code}</Mono>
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
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Section>
      </Box>

      <Section title="Fiabilité par équipement">
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Équipement</TableCell>
              <TableCell>Famille</TableCell>
              <TableCell align="right">Pannes</TableCell>
              <TableCell align="right">MTBF</TableCell>
              <TableCell align="right">MTTR</TableCell>
              <TableCell align="right">Disponibilité</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {k.reliability.slice(0, 10).map((r) => (
              <TableRow key={r.code}>
                <TableCell>
                  <Mono strong>{r.code}</Mono>
                  <Typography variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                    {r.name}
                  </Typography>
                </TableCell>
                <TableCell>{label(CATEGORY_LABELS, r.category)}</TableCell>
                <TableCell align="right">
                  <Mono>{r.failures}</Mono>
                </TableCell>
                <TableCell align="right">
                  <Mono>{fmt.num(r.mtbfHours, ' h')}</Mono>
                </TableCell>
                <TableCell align="right">
                  <Mono>{fmt.num(r.mttrHours, ' h')}</Mono>
                </TableCell>
                <TableCell align="right">
                  <Mono>{fmt.num(r.availabilityPct, ' %')}</Mono>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Section>

      <Section title={`Dérogations de redondance (${k.overrides.length})`}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Date</TableCell>
              <TableCell>OT</TableCell>
              <TableCell>Équipement</TableCell>
              <TableCell>Responsable</TableCell>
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
                  <Mono>
                    {o.equipment} · {o.group}
                  </Mono>
                </TableCell>
                <TableCell>{o.manager}</TableCell>
                <TableCell sx={{ maxWidth: 420 }}>
                  <Typography variant="body2">{o.justification}</Typography>
                </TableCell>
              </TableRow>
            ))}
            {k.overrides.length === 0 && (
              <TableRow>
                <TableCell colSpan={5}>
                  <Typography variant="body2" color="text.secondary">
                    Aucune dérogation sur la période.
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Section>
    </>
  );
}

function Kpi({ label, value, hint, accent, mono }: { label: string; value: string; hint: string; accent?: string; mono?: boolean }) {
  return (
    <Paper sx={{ p: 2, borderTop: accent ? `3px solid ${accent}` : undefined }}>
      <Typography color="text.secondary" sx={{ fontSize: '0.82rem', mb: 0.5 }}>
        {label}
      </Typography>
      <Typography
        className={mono ? 'mono' : undefined}
        sx={{ fontSize: '1.6rem', fontWeight: 700, letterSpacing: '-0.03em', lineHeight: 1.15, color: accent }}
      >
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {hint}
      </Typography>
    </Paper>
  );
}

function MonthlyChart({ data }: { data: KpiReport['monthly'] }) {
  const max = Math.max(1, ...data.map((d) => d.preventive + d.corrective));
  const H = 180;
  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1.5, height: H, borderBottom: '1px solid #D7E0EA' }}>
        {data.map((d) => (
          <Tooltip
            key={d.month}
            title={`${d.preventive} préventifs · ${d.corrective} correctifs · ${fmt.mad(d.cost)} · arrêt ${fmt.num(d.downtimeHours, ' h')}`}
          >
            <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
              <Typography className="mono" sx={{ fontSize: '0.7rem', textAlign: 'center', color: 'text.secondary' }}>
                {d.preventive + d.corrective}
              </Typography>
              <Box sx={{ height: (d.corrective / max) * (H - 20), bgcolor: '#B86E00', borderRadius: '3px 3px 0 0' }} />
              <Box sx={{ height: (d.preventive / max) * (H - 20), bgcolor: '#1F7A4C' }} />
            </Box>
          </Tooltip>
        ))}
      </Box>
      <Box sx={{ display: 'flex', gap: 1.5, mt: 0.5 }}>
        {data.map((d) => (
          <Typography key={d.month} className="mono" sx={{ flex: 1, textAlign: 'center', fontSize: '0.72rem', color: 'text.secondary' }}>
            {monthLabel(d.month)}
          </Typography>
        ))}
      </Box>
      <Box sx={{ display: 'flex', gap: 2, mt: 1.5 }}>
        <Legend color="#1F7A4C" label="Préventif" />
        <Legend color="#B86E00" label="Correctif" />
      </Box>
    </Box>
  );
}

function HBars({ rows, color }: { rows: { label: string; sub: string; value: number }[]; color: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.1 }}>
      {rows.map((r) => (
        <Box key={r.sub}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
            <Typography variant="body2" noWrap title={r.label}>
              {r.label}
            </Typography>
            <Mono strong>{r.value}</Mono>
          </Box>
          <Box sx={{ height: 6, bgcolor: '#E6EDF4', borderRadius: 1, mt: 0.4 }}>
            <Box sx={{ height: 6, width: `${(r.value / max) * 100}%`, bgcolor: color, borderRadius: 1 }} />
          </Box>
        </Box>
      ))}
    </Box>
  );
}

function DegradedChart({ rows }: { rows: KpiReport['degradedByGroup'] }) {
  const max = Math.max(1, ...rows.map((r) => r.orangeHours + r.rougeHours));
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.4 }}>
      {rows.map((r) => (
        <Box key={r.code}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
            <Typography variant="body2">
              <Mono strong>{r.code}</Mono>
              <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                {r.zone}
              </Typography>
            </Typography>
            <Mono>
              {fmt.num(r.orangeHours)} h / <span style={{ color: '#B42318' }}>{fmt.num(r.rougeHours)} h</span>
            </Mono>
          </Box>
          <Box sx={{ display: 'flex', height: 8, bgcolor: '#E6EDF4', borderRadius: 1, mt: 0.4, overflow: 'hidden' }}>
            <Box sx={{ width: `${(r.orangeHours / max) * 100}%`, bgcolor: '#B86E00' }} />
            <Box sx={{ width: `${(r.rougeHours / max) * 100}%`, bgcolor: '#B42318' }} />
          </Box>
        </Box>
      ))}
      <Box sx={{ display: 'flex', gap: 2, mt: 0.5 }}>
        <Legend color="#B86E00" label="ORANGE (N exact)" />
        <Legend color="#B42318" label="ROUGE (sous N)" />
      </Box>
    </Box>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
      <Box sx={{ width: 10, height: 10, bgcolor: color, borderRadius: '2px' }} />
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}

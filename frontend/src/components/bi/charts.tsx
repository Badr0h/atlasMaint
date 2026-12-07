import { Box, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  type LabelProps,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { c } from '../../tokens';
import { LegendItem } from './Visual';

export type Series = { key: string; label: string; color: string };
type Row = Record<string, string | number | null | undefined>;
type Fmt = (v: number) => string;

const AXIS = { fontSize: 11, fill: c.muted };
const LABEL = { fontSize: 11, fill: c.ink, fontWeight: 600 };
const INSIDE = { fontSize: 10.5, fill: '#fff', fontWeight: 600 };
const plain: Fmt = (v) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(v).replace(/\u202f/g, '\u00a0');

type TipItem = { name?: unknown; value?: unknown; color?: string; dataKey?: unknown };
type TipProps = { active?: boolean; payload?: ReadonlyArray<TipItem>; label?: unknown };

/** Info-bulle commune : titre, une ligne par série, total si plusieurs séries. */
function ChartTip({
  active,
  payload,
  label,
  format,
  formats,
  total = true,
  title,
}: TipProps & { format: Fmt; formats?: Record<string, Fmt>; total?: boolean; title?: (label: unknown) => ReactNode }) {
  if (!active || !payload?.length) return null;
  const items = payload.filter((p) => p.dataKey !== '__total');
  const sum = items.reduce((s, p) => s + (Number(p.value) || 0), 0);
  return (
    <Box sx={{ bgcolor: c.graphite, color: '#fff', px: 1.5, py: 1, borderRadius: 1, fontSize: '0.78rem', minWidth: 160, boxShadow: '0 4px 14px rgba(0,0,0,0.18)' }}>
      <Box sx={{ fontWeight: 600, mb: 0.5 }}>{title ? title(label) : String(label ?? '')}</Box>
      {items.map((p) => (
        <Box key={String(p.dataKey)} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Box sx={{ width: 8, height: 8, borderRadius: '2px', bgcolor: p.color }} />
          <Box sx={{ flex: 1, color: c.onDark }}>{String(p.name)}</Box>
          <Box sx={{ fontWeight: 600 }}>{typeof p.value === 'number' ? (formats?.[String(p.dataKey)] ?? format)(p.value) : String(p.value)}</Box>
        </Box>
      ))}
      {total && items.length > 1 && (
        <Box sx={{ display: 'flex', mt: 0.5, pt: 0.5, borderTop: '1px solid rgba(255,255,255,0.15)' }}>
          <Box sx={{ flex: 1, color: c.onDark }}>Total</Box>
          <Box sx={{ fontWeight: 600 }}>{format(sum)}</Box>
        </Box>
      )}
    </Box>
  );
}

function withTotals(data: Row[], series: Series[]) {
  return data.map((d) => ({ ...d, __total: series.reduce((s, x) => s + (Number(d[x.key]) || 0), 0) }));
}

/** Étiquette de segment masquée quand le segment est trop petit pour la porter. */
const segmentLabel = (format: Fmt, min: number) => (v: unknown) => {
  const n = Number(v);
  return n > 0 && n >= min ? format(n) : '';
};

/**
 * Total d'une pile, porté par le dernier segment non nul de la ligne :
 * Recharts ne dessine pas d'étiquette sur un segment de taille nulle.
 */
const stackTotal =
  (rows: (Row & { __total: number })[], series: Series[], key: string, side: 'top' | 'right', format: Fmt) =>
  (p: LabelProps) => {
    const row = rows[Number(p.index)];
    if (!row || row.__total <= 0) return null;
    const last = [...series].reverse().find((s) => Number(row[s.key]) > 0);
    if (last?.key !== key) return null;
    const x = Number(p.x);
    const y = Number(p.y);
    const w = Number(p.width);
    const h = Number(p.height);
    return side === 'right' ? (
      <text x={x + w + 6} y={y + h / 2} dy="0.35em" style={LABEL}>
        {format(row.__total)}
      </text>
    ) : (
      <text x={x + w / 2} y={y - 6} textAnchor="middle" style={LABEL}>
        {format(row.__total)}
      </text>
    );
  };

export function SeriesLegend({ series }: { series: Series[] }) {
  return (
    <Box sx={{ display: 'flex', gap: 2.5, flexWrap: 'wrap' }}>
      {series.map((s) => (
        <Box key={s.key} sx={{ minWidth: 0 }}>
          <LegendItem color={s.color} label={s.label} />
        </Box>
      ))}
    </Box>
  );
}

/** Colonnes (empilées si plusieurs séries) avec total au-dessus et valeurs dans les segments. */
export function ColumnChart({
  data,
  series,
  xKey = 'label',
  format = plain,
  axisFormat = format,
  height = 260,
  legend = series.length > 1,
}: {
  data: Row[];
  series: Series[];
  xKey?: string;
  format?: Fmt;
  axisFormat?: Fmt;
  height?: number;
  legend?: boolean;
}) {
  const rows = withTotals(data, series);
  const max = Math.max(...rows.map((r) => r.__total), 0);
  return (
    <Box>
      {legend && (
        <Box sx={{ mb: 1 }}>
          <SeriesLegend series={series} />
        </Box>
      )}
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={rows} margin={{ top: 22, right: 4, left: 0, bottom: 0 }} barCategoryGap="24%">
          <CartesianGrid vertical={false} stroke={c.lineSoft} />
          <XAxis dataKey={xKey} tick={AXIS} tickLine={false} axisLine={{ stroke: c.line }} interval={0} />
          <YAxis tick={AXIS} tickLine={false} axisLine={false} width={46} tickFormatter={(v: number) => axisFormat(v)} />
          <Tooltip cursor={{ fill: c.hover }} content={(p) => <ChartTip active={p.active} payload={p.payload} label={p.label} format={format} />} />
          {series.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} name={s.label} stackId="a" fill={s.color} radius={i === series.length - 1 ? [2, 2, 0, 0] : 0} isAnimationActive={false}>
              {series.length > 1 && <LabelList dataKey={s.key} position="center" style={INSIDE} formatter={segmentLabel(format, max * 0.09)} />}
              <LabelList dataKey={s.key} content={stackTotal(rows, series, s.key, 'top', format)} />
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </Box>
  );
}

/** Barres horizontales triées, valeur au bout de chaque barre. */
export function BarChartH({
  data,
  series,
  yKey = 'label',
  format = plain,
  labelWidth = 120,
  legend = series.length > 1,
  tipTitle,
}: {
  data: Row[];
  series: Series[];
  yKey?: string;
  format?: Fmt;
  labelWidth?: number;
  legend?: boolean;
  tipTitle?: (label: unknown) => ReactNode;
}) {
  const rows = withTotals(data, series);
  const max = Math.max(...rows.map((r) => r.__total), 0);
  const height = Math.max(120, rows.length * 34 + 16);
  return (
    <Box>
      {legend && (
        <Box sx={{ mb: 1 }}>
          <SeriesLegend series={series} />
        </Box>
      )}
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 64, left: 0, bottom: 4 }} barCategoryGap="26%">
          <CartesianGrid horizontal={false} stroke={c.lineSoft} />
          <XAxis type="number" hide domain={[0, 'dataMax']} />
          <YAxis type="category" dataKey={yKey} width={labelWidth} tick={{ fontSize: 12, fill: c.ink }} tickLine={false} axisLine={{ stroke: c.line }} interval={0} />
          <Tooltip
            cursor={{ fill: c.hover }}
            content={(p) => <ChartTip active={p.active} payload={p.payload} label={p.label} format={format} title={tipTitle} />}
          />
          {series.map((s, i) => (
            <Bar key={s.key} dataKey={s.key} name={s.label} stackId="a" fill={s.color} radius={i === series.length - 1 ? [0, 2, 2, 0] : 0} isAnimationActive={false}>
              {series.length > 1 && <LabelList dataKey={s.key} position="center" style={INSIDE} formatter={segmentLabel(format, max * 0.14)} />}
              <LabelList dataKey={s.key} content={stackTotal(rows, series, s.key, 'right', format)} />
            </Bar>
          ))}
        </BarChart>
      </ResponsiveContainer>
    </Box>
  );
}

/** Colonnes empilées (axe de gauche) et courbe (axe de droite). */
export function ComboChart({
  data,
  bars,
  line,
  xKey = 'label',
  barFormat = plain,
  lineFormat = plain,
  height = 280,
}: {
  data: Row[];
  bars: Series[];
  line: Series;
  xKey?: string;
  barFormat?: Fmt;
  lineFormat?: Fmt;
  height?: number;
}) {
  const rows = withTotals(data, bars);
  const max = Math.max(...rows.map((r) => r.__total), 0);
  return (
    <Box>
      <Box sx={{ mb: 1, display: 'flex', gap: 2.5, flexWrap: 'wrap' }}>
        {bars.map((s) => (
          <LegendItem key={s.key} color={s.color} label={s.label} />
        ))}
        <LegendItem color={line.color} label={`${line.label} (axe de droite)`} outline />
      </Box>
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={rows} margin={{ top: 22, right: 4, left: 0, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke={c.lineSoft} />
          <XAxis dataKey={xKey} tick={AXIS} tickLine={false} axisLine={{ stroke: c.line }} interval={0} />
          <YAxis yAxisId="left" tick={AXIS} tickLine={false} axisLine={false} width={40} tickFormatter={(v: number) => barFormat(v)} />
          <YAxis yAxisId="right" orientation="right" tick={AXIS} tickLine={false} axisLine={false} width={44} tickFormatter={(v: number) => lineFormat(v)} />
          <Tooltip
            cursor={{ fill: c.hover }}
            content={(p) => (
              <ChartTip
                active={p.active}
                payload={p.payload}
                label={p.label}
                total={false}
                format={barFormat}
                formats={{ [line.key]: lineFormat }}
                title={(l) => String(l)}
              />
            )}
          />
          {bars.map((s, i) => (
            <Bar
              key={s.key}
              yAxisId="left"
              dataKey={s.key}
              name={s.label}
              stackId="a"
              fill={s.color}
              radius={i === bars.length - 1 ? [2, 2, 0, 0] : 0}
              isAnimationActive={false}
            >
              {bars.length > 1 && <LabelList dataKey={s.key} position="center" style={INSIDE} formatter={segmentLabel(barFormat, max * 0.12)} />}
              <LabelList dataKey={s.key} content={stackTotal(rows, bars, s.key, 'top', barFormat)} />
            </Bar>
          ))}
          <Line
            yAxisId="right"
            type="monotone"
            dataKey={line.key}
            name={line.label}
            stroke={line.color}
            strokeWidth={2}
            dot={{ r: 3, fill: '#fff', stroke: line.color, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </Box>
  );
}

export type Slice = { key: string; label: string; value: number; color: string };

/** Anneau avec total au centre et légende chiffrée (valeur et part). */
export function Donut({ slices, format = plain, centerLabel, size = 168 }: { slices: Slice[]; format?: Fmt; centerLabel: string; size?: number }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 3, flexWrap: 'wrap' }}>
      <Box sx={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <PieChart width={size} height={size}>
          <Pie
            data={total > 0 ? slices : [{ key: 'empty', label: '', value: 1, color: c.lineSoft }]}
            dataKey="value"
            nameKey="label"
            innerRadius={size * 0.34}
            outerRadius={size * 0.48}
            startAngle={90}
            endAngle={-270}
            stroke="#fff"
            strokeWidth={2}
            isAnimationActive={false}
          >
            {(total > 0 ? slices : [{ key: 'empty', color: c.lineSoft }]).map((s) => (
              <Cell key={s.key} fill={s.color} />
            ))}
          </Pie>
        </PieChart>
        <Box sx={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center', pointerEvents: 'none' }}>
          <Box>
            <Typography sx={{ fontSize: '1.25rem', fontWeight: 600, fontStretch: '88%', lineHeight: 1.1 }}>{format(total)}</Typography>
            <Typography variant="caption" color="text.secondary">
              {centerLabel}
            </Typography>
          </Box>
        </Box>
      </Box>
      <Box sx={{ flex: 1, minWidth: 160, display: 'grid', gap: 1.25 }}>
        {slices.map((s) => (
          <Box key={s.key}>
            <LegendItem color={s.color} label={s.label} value={format(s.value)} />
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5, pl: 2.25 }}>
              <Box sx={{ flex: 1, height: 4, bgcolor: c.subtle, borderRadius: '2px', overflow: 'hidden' }}>
                <Box sx={{ width: `${total ? (s.value / total) * 100 : 0}%`, height: '100%', bgcolor: s.color }} />
              </Box>
              <Typography variant="caption" sx={{ minWidth: 42, textAlign: 'right', color: c.muted }}>
                {total ? plain((s.value / total) * 100) : '0'}&nbsp;%
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const p = (a: number) => [cx + r * Math.cos(Math.PI - a), cy - r * Math.sin(Math.PI - a)] as const;
  const [x1, y1] = p(from);
  const [x2, y2] = p(to);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > Math.PI ? 1 : 0} 1 ${x2} ${y2}`;
}

/** Jauge semi-circulaire : valeur, plage [min, max] et repère d'objectif. */
export function Gauge({ value, min, max, target, format, caption }: { value: number; min: number; max: number; target: number; format: Fmt; caption?: ReactNode }) {
  const w = 240;
  const cx = w / 2;
  const cy = 120;
  const r = 96;
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const angle = (v: number) => (Math.PI * (clamp(v) - min)) / (max - min);
  const color = value >= target ? c.ok : value >= target - (max - min) * 0.25 ? c.warn : c.crit;
  const t = angle(target);
  const tick = (rr: number) => [cx + rr * Math.cos(Math.PI - t), cy - rr * Math.sin(Math.PI - t)] as const;
  const [tx1, ty1] = tick(r - 16);
  const [tx2, ty2] = tick(r + 10);
  const [lx, ly] = tick(r + 22);
  return (
    <Box sx={{ textAlign: 'center' }}>
      <Box component="svg" viewBox={`0 0 ${w} ${cy + 18}`} sx={{ width: '100%', maxWidth: 280, display: 'block', mx: 'auto' }} role="img" aria-label={`${format(value)}, objectif ${format(target)}`}>
        <path d={arc(cx, cy, r, 0, Math.PI)} stroke={c.subtle} strokeWidth={18} fill="none" />
        <path d={arc(cx, cy, r, 0, Math.max(0.001, angle(value)))} stroke={color} strokeWidth={18} fill="none" />
        <line x1={tx1} y1={ty1} x2={tx2} y2={ty2} stroke={c.graphite} strokeWidth={2} />
        <text x={lx} y={ly} textAnchor="middle" fontSize="10.5" fill={c.ink} fontWeight={600}>
          {format(target)}
        </text>
        <text x={cx - r} y={cy + 16} textAnchor="middle" fontSize="10.5" fill={c.muted}>
          {format(min)}
        </text>
        <text x={cx + r} y={cy + 16} textAnchor="middle" fontSize="10.5" fill={c.muted}>
          {format(max)}
        </text>
        <text x={cx} y={cy - 14} textAnchor="middle" fontSize="30" fontWeight={600} fill={c.ink} style={{ fontStretch: '88%' }}>
          {format(value)}
        </text>
      </Box>
      {caption && (
        <Typography variant="caption" color="text.secondary" component="div" sx={{ mt: 0.5 }}>
          {caption}
        </Typography>
      )}
    </Box>
  );
}

/** Pareto : barres triées par fréquence et courbe du pourcentage cumulé, repère à 80 %. */
export function Pareto({
  rows,
  color = c.graphite,
  lineColor = c.warn,
  height = 300,
  total: grandTotal,
}: {
  rows: { key: string; label: string; value: number }[];
  color?: string;
  lineColor?: string;
  height?: number;
  /** Total réel quand `rows` n'est qu'un extrait (top N) : la part cumulée s'y rapporte. */
  total?: number;
}) {
  const sorted = [...rows].sort((a, b) => b.value - a.value);
  const total = Math.max(grandTotal ?? 0, sorted.reduce((s, r) => s + r.value, 0));
  const data = sorted.reduce<{ key: string; label: string; value: number; cum: number }[]>((acc, r) => {
    const prev = acc.length ? acc[acc.length - 1].cum : 0;
    acc.push({ ...r, cum: total ? prev + (r.value / total) * 100 : 0 });
    return acc;
  }, []);
  const byKey = new Map(data.map((d) => [d.key, d]));
  return (
    <Box>
      <Box sx={{ mb: 1, display: 'flex', gap: 2.5, flexWrap: 'wrap' }}>
        <LegendItem color={color} label="Nombre de pannes" />
        <LegendItem color={lineColor} label="Part cumulée (axe de droite)" outline />
      </Box>
      <ResponsiveContainer width="100%" height={height}>
        <ComposedChart data={data} margin={{ top: 22, right: 4, left: 0, bottom: 0 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke={c.lineSoft} />
          <XAxis dataKey="key" tick={{ fontSize: 10.5, fill: c.muted }} tickLine={false} axisLine={{ stroke: c.line }} interval={0} angle={-30} textAnchor="end" height={56} />
          <YAxis yAxisId="left" tick={AXIS} tickLine={false} axisLine={false} width={32} allowDecimals={false} />
          <YAxis yAxisId="right" orientation="right" domain={[0, 100]} ticks={[0, 25, 50, 80, 100]} tick={AXIS} tickLine={false} axisLine={false} width={50} tickFormatter={(v: number) => `${v}\u00a0%`} />
          <ReferenceLine yAxisId="right" y={80} stroke={lineColor} strokeDasharray="4 4" label={{ value: '80 % des pannes', position: 'insideBottomRight', fontSize: 10.5, fill: lineColor }} />
          <Tooltip
            cursor={{ fill: c.hover }}
            content={(p) => {
              const d = byKey.get(String(p.label));
              if (!p.active || !d) return null;
              return (
                <Box sx={{ bgcolor: c.graphite, color: '#fff', px: 1.5, py: 1, borderRadius: 1, fontSize: '0.78rem', maxWidth: 260 }}>
                  <Box sx={{ fontWeight: 600 }}>{d.label}</Box>
                  <Box sx={{ color: c.onDark }}>{d.key}</Box>
                  <Box sx={{ mt: 0.5 }}>
                    {d.value} panne(s), {plain(total ? (d.value / total) * 100 : 0)} % du total
                  </Box>
                  <Box>Cumul : {plain(d.cum)} %</Box>
                </Box>
              );
            }}
          />
          <Bar yAxisId="left" dataKey="value" name="Pannes" fill={color} radius={[2, 2, 0, 0]} isAnimationActive={false}>
            <LabelList dataKey="value" position="top" style={LABEL} />
          </Bar>
          <Line yAxisId="right" type="monotone" dataKey="cum" name="Cumul" stroke={lineColor} strokeWidth={2} dot={{ r: 3, fill: '#fff', stroke: lineColor, strokeWidth: 2 }} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </Box>
  );
}

import { Box, Tooltip, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Mono } from './ui';

export type Series = { key: string; label: string; color: string };
export type Column = { label: string; values: Record<string, number>; tooltip?: ReactNode };

/** Graduation « ronde » (1, 2, 5 × 10ⁿ) couvrant `max` en au plus 5 intervalles. */
function niceScale(max: number, ticks = 4) {
  if (max <= 0) return { top: 1, step: 1 };
  const raw = max / ticks;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? 10 * pow;
  return { top: Math.ceil(max / step) * step, step };
}

export function EmptyChart({ children = 'Aucune donnée sur la période.' }: { children?: ReactNode }) {
  return (
    <Box sx={{ py: 4, textAlign: 'center' }}>
      <Typography variant="body2" color="text.secondary">
        {children}
      </Typography>
    </Box>
  );
}

export function Legend({ series }: { series: Series[] }) {
  return (
    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 1.5 }}>
      {series.map((s) => (
        <Box key={s.key} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
          <Box sx={{ width: 10, height: 10, bgcolor: s.color, borderRadius: '2px' }} />
          <Typography variant="caption" color="text.secondary">
            {s.label}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

/** Colonnes empilées avec axe gradué, total au-dessus de chaque colonne et info-bulle détaillée. */
export function StackedColumns({
  columns,
  series,
  format = (v) => String(v),
  axisFormat = format,
  height = 240,
  unit,
}: {
  columns: Column[];
  series: Series[];
  format?: (v: number) => string;
  axisFormat?: (v: number) => string;
  height?: number;
  unit?: string;
}) {
  const totals = columns.map((c) => series.reduce((sum, s) => sum + (c.values[s.key] ?? 0), 0));
  if (totals.every((t) => t === 0)) return <EmptyChart />;
  const { top, step } = niceScale(Math.max(...totals));
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);

  return (
    <Box>
      {unit && (
        <Typography variant="caption" color="text.secondary">
          {unit}
        </Typography>
      )}
      <Box sx={{ display: 'flex', gap: 1, mt: 2.5 }}>
        <Box sx={{ position: 'relative', width: 44, height, flexShrink: 0 }}>
          {ticks.map((t) => (
            <Typography
              key={t}
              className="mono"
              sx={{ position: 'absolute', right: 0, bottom: `${(t / top) * 100}%`, transform: 'translateY(50%)', fontSize: '0.68rem', color: 'text.secondary' }}
            >
              {axisFormat(t)}
            </Typography>
          ))}
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ position: 'relative', height, borderBottom: '1px solid #B8C6D4' }}>
            {ticks.slice(1).map((t) => (
              <Box key={t} sx={{ position: 'absolute', left: 0, right: 0, bottom: `${(t / top) * 100}%`, borderTop: '1px dashed #E3E9F0' }} />
            ))}
            <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'flex-end', gap: { xs: 0.5, md: 1.25 }, px: 0.5 }}>
              {columns.map((c, i) => (
                <Tooltip
                  key={c.label}
                  title={
                    c.tooltip ?? (
                      <Box>
                        <strong>{c.label}</strong>
                        {series.map((s) => (
                          <div key={s.key}>
                            {s.label} : {format(c.values[s.key] ?? 0)}
                          </div>
                        ))}
                      </Box>
                    )
                  }
                >
                  <Box sx={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', cursor: 'default' }}>
                    {totals[i] > 0 && (
                      <Typography className="mono" sx={{ fontSize: '0.68rem', textAlign: 'center', color: 'text.secondary', lineHeight: 1.6 }}>
                        {format(totals[i])}
                      </Typography>
                    )}
                    <Box sx={{ display: 'flex', flexDirection: 'column-reverse', maxWidth: 56, width: '100%', mx: 'auto' }}>
                      {series.map((s, si) => {
                        const v = c.values[s.key] ?? 0;
                        return (
                          <Box
                            key={s.key}
                            sx={{
                              height: (v / top) * height,
                              bgcolor: s.color,
                              borderRadius: si === series.length - 1 || series.slice(si + 1).every((n) => !c.values[n.key]) ? '3px 3px 0 0' : 0,
                            }}
                          />
                        );
                      })}
                    </Box>
                  </Box>
                </Tooltip>
              ))}
            </Box>
          </Box>
          <Box sx={{ display: 'flex', gap: { xs: 0.5, md: 1.25 }, px: 0.5, mt: 0.5 }}>
            {columns.map((c) => (
              <Typography key={c.label} className="mono" sx={{ flex: 1, textAlign: 'center', fontSize: '0.7rem', color: 'text.secondary' }} noWrap>
                {c.label}
              </Typography>
            ))}
          </Box>
        </Box>
      </Box>
      {totals.some((t) => t > 0) && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
          Plus haut : {columns[totals.indexOf(Math.max(...totals))].label} ({format(Math.max(...totals))})
        </Typography>
      )}
      {series.length > 1 && <Legend series={series} />}
    </Box>
  );
}

export type BarRow = { key: string; label: ReactNode; sub?: ReactNode; segments: { value: number; color: string; label: string }[] };

/** Barres horizontales (éventuellement segmentées), toutes à la même échelle. */
export function HorizontalBars({ rows, format = (v) => String(v), empty }: { rows: BarRow[]; format?: (v: number) => string; empty?: ReactNode }) {
  const totals = rows.map((r) => r.segments.reduce((s, x) => s + x.value, 0));
  if (rows.length === 0 || totals.every((t) => t === 0)) return <EmptyChart>{empty}</EmptyChart>;
  const max = Math.max(...totals);
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
      {rows.map((r, i) => (
        <Tooltip
          key={r.key}
          placement="top-start"
          title={r.segments.length > 1 ? r.segments.map((s) => `${s.label} : ${format(s.value)}`).join(' · ') : ''}
        >
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 1 }}>
              <Typography variant="body2" noWrap component="div" sx={{ minWidth: 0 }}>
                {r.label}
                {r.sub && (
                  <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                    {r.sub}
                  </Typography>
                )}
              </Typography>
              <Mono strong>{format(totals[i])}</Mono>
            </Box>
            <Box sx={{ display: 'flex', height: 8, bgcolor: '#E6EDF4', borderRadius: 1, mt: 0.5, overflow: 'hidden' }}>
              {r.segments.map((s) => (
                <Box key={s.label} sx={{ width: `${(s.value / max) * 100}%`, bgcolor: s.color }} />
              ))}
            </Box>
          </Box>
        </Tooltip>
      ))}
    </Box>
  );
}

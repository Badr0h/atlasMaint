import { Box, Paper, Tooltip, Typography } from '@mui/material';
import { ArrowDownRight, ArrowUpRight, Info, Minus } from 'lucide-react';
import type { ReactNode } from 'react';
import { c } from '../../tokens';

/** Grille de rapport : 12 colonnes, visuels alignés. */
export function ReportGrid({ children }: { children: ReactNode }) {
  return <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', alignItems: 'stretch' }}>{children}</Box>;
}

/** Cadre d'un visuel : titre, aide (formule ou définition), contenu. `cols` = largeur sur 12 en grand écran. */
export function Visual({
  title,
  subtitle,
  info,
  actions,
  cols = 12,
  mdCols,
  children,
  flush = false,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  info?: string;
  actions?: ReactNode;
  cols?: number;
  mdCols?: number;
  children: ReactNode;
  flush?: boolean;
}) {
  return (
    <Paper
      component="section"
      sx={{
        gridColumn: { xs: 'span 12', md: `span ${mdCols ?? 12}`, lg: `span ${cols}` },
        display: 'flex',
        flexDirection: 'column',
        minWidth: 0,
        overflow: 'hidden',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1, px: 2.5, pt: 2, pb: flush ? 1.5 : 0.5 }}>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography component="h3" sx={{ fontWeight: 600, fontSize: '0.9375rem', lineHeight: 1.35 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary" component="p" sx={{ m: 0, mt: 0.25 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
        {actions}
        {info && (
          <Tooltip title={info} placement="top-end">
            <Box component="span" tabIndex={0} aria-label={info} sx={{ color: c.faint, display: 'inline-flex', mt: 0.25, cursor: 'help' }}>
              <Info size={15} strokeWidth={1.75} />
            </Box>
          </Tooltip>
        )}
      </Box>
      <Box sx={flush ? { flex: 1, minWidth: 0, borderTop: `1px solid ${c.lineSoft}`, overflowX: 'auto' } : { flex: 1, minWidth: 0, px: 2.5, pb: 2, pt: 1 }}>
        {children}
      </Box>
    </Paper>
  );
}

export type Delta = { text: string; dir: 'up' | 'down' | 'flat'; good: boolean | null };

export function DeltaBadge({ delta, suffix }: { delta: Delta; suffix?: string }) {
  const color = delta.good == null ? c.muted : delta.good ? c.ok : c.crit;
  const Icon = delta.dir === 'up' ? ArrowUpRight : delta.dir === 'down' ? ArrowDownRight : Minus;
  return (
    <Box
      component="span"
      title="Évolution par rapport à la période précédente"
      sx={{ display: 'inline-flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 0.25, fontSize: '0.78rem', fontWeight: 600, color }}
    >
      <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.25, whiteSpace: 'nowrap' }}>
        <Icon size={14} strokeWidth={2} aria-hidden />
        {delta.text}
      </Box>
      {suffix && (
        <Box component="span" sx={{ color: c.faint, fontWeight: 400, ml: 0.5, whiteSpace: 'nowrap' }}>
          {suffix}
        </Box>
      )}
    </Box>
  );
}

export function Sparkline({ values, color = c.petrol, width = 96 }: { values: number[]; color?: string; width?: number }) {
  if (values.length < 2) return null;
  const max = Math.max(...values, 1);
  const h = 26;
  const step = width / (values.length - 1);
  const pts = values.map((v, i) => [i * step, h - (v / max) * (h - 4) - 2] as const);
  const line = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const area = `${line} L ${width} ${h} L 0 ${h} Z`;
  const [lx, ly] = pts[pts.length - 1];
  return (
    <Box component="svg" viewBox={`0 0 ${width} ${h}`} sx={{ width, height: h, display: 'block', overflow: 'visible', flexShrink: 0 }} aria-hidden>
      <path d={area} fill={color} opacity={0.08} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="2.25" fill={color} />
    </Box>
  );
}

/** Carte d'indicateur : intitulé, valeur, évolution, repère, tendance. */
export function KpiCard({
  label,
  value,
  delta,
  hint,
  target,
  help,
  spark,
  tone,
}: {
  label: string;
  value: string;
  delta?: Delta | null;
  hint?: ReactNode;
  target?: string;
  help?: string;
  spark?: number[];
  tone?: string;
}) {
  return (
    <Paper sx={{ p: 2, display: 'flex', flexDirection: 'column', minWidth: 0, boxShadow: tone ? `inset 0 3px 0 ${tone}` : 'none' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Typography sx={{ fontSize: '0.8125rem', color: c.muted, fontWeight: 500, flex: 1, minWidth: 0 }} noWrap title={label}>
          {label}
        </Typography>
        {help && (
          <Tooltip title={help} placement="top-end">
            <Box component="span" tabIndex={0} aria-label={help} sx={{ color: c.faint, display: 'inline-flex', cursor: 'help' }}>
              <Info size={14} strokeWidth={1.75} />
            </Box>
          </Tooltip>
        )}
      </Box>
      <Box sx={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 1, mt: 0.75 }}>
        <Typography
          sx={{ fontSize: '1.625rem', fontWeight: 600, fontStretch: '88%', letterSpacing: '-0.01em', lineHeight: 1.1, color: tone ?? c.ink, whiteSpace: 'nowrap' }}
        >
          {value}
        </Typography>
        {spark && <Sparkline values={spark} color={tone ?? c.petrol} width={72} />}
      </Box>
      <Box sx={{ mt: 0.75, minHeight: 20 }}>{delta ? <DeltaBadge delta={delta} suffix="vs période préc." /> : null}</Box>
      {(hint || target) && (
        <Box sx={{ mt: 'auto', pt: 1, borderTop: `1px solid ${c.lineSoft}` }}>
          {hint && (
            <Typography variant="caption" color="text.secondary" component="div">
              {hint}
            </Typography>
          )}
          {target && (
            <Typography variant="caption" component="div" sx={{ color: c.petrol, fontWeight: 500 }}>
              {target}
            </Typography>
          )}
        </Box>
      )}
    </Paper>
  );
}

/** Bandeau de cartes KPI sur toute la largeur de la grille. */
export function KpiRow({ children, count }: { children: ReactNode; count: number }) {
  return (
    <Box
      sx={{
        gridColumn: 'span 12',
        display: 'grid',
        gap: 2,
        gridTemplateColumns: {
          xs: 'repeat(2, minmax(0, 1fr))',
          md: `repeat(${Math.min(count, 3)}, minmax(0, 1fr))`,
          lg: `repeat(${count > 5 ? 3 : count}, minmax(0, 1fr))`,
          xl: `repeat(${count}, minmax(0, 1fr))`,
        },
      }}
    >
      {children}
    </Box>
  );
}

export function LegendItem({ color, label, value, outline = false }: { color: string; label: ReactNode; value?: ReactNode; outline?: boolean }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, minWidth: 0 }}>
      <Box sx={{ width: 10, height: 10, borderRadius: '2px', flexShrink: 0, bgcolor: outline ? 'transparent' : color, border: outline ? `2px solid ${color}` : 'none' }} />
      <Typography variant="caption" sx={{ color: c.muted, flex: 1, minWidth: 0 }} noWrap>
        {label}
      </Typography>
      {value != null && (
        <Typography variant="caption" sx={{ fontWeight: 600, color: c.ink, whiteSpace: 'nowrap' }}>
          {value}
        </Typography>
      )}
    </Box>
  );
}

export function EmptyVisual({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ height: '100%', minHeight: 160, display: 'grid', placeItems: 'center', textAlign: 'center', px: 2 }}>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: '44ch' }}>
        {children}
      </Typography>
    </Box>
  );
}

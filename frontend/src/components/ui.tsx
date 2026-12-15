import { Alert, Box, CircularProgress, Paper, Tooltip, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import type { EquipmentStatus, Priority, WorkOrderStatus, WorkOrderType } from '../api/types';
import { c } from '../tokens';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 2, flexWrap: 'wrap', pb: 0.5 }}>
      <Box sx={{ flex: 1, minWidth: 260 }}>
        <Typography variant="h4" component="h1">
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ maxWidth: '72ch', mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>{actions}</Box>}
    </Box>
  );
}

export function Section({
  title,
  actions,
  children,
  padded = false,
}: {
  title: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  padded?: boolean;
}) {
  return (
    <Paper sx={{ p: 0, overflow: 'hidden' }}>
      <Box
        sx={{
          px: 2.5,
          py: 1,
          borderBottom: `1px solid ${c.lineSoft}`,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          minHeight: 48,
        }}
      >
        <Typography component="h3" sx={{ fontWeight: 600, fontSize: '0.9375rem', flex: 1 }}>
          {title}
        </Typography>
        {actions}
      </Box>
      <Box sx={padded ? { p: 2.5 } : { overflowX: 'auto' }}>{children}</Box>
    </Paper>
  );
}

/** Groupe de contenu de page : titre sobre, description courte, puis le contenu. */
export function Panel({ title, caption, children }: { title: string; caption?: string; children: ReactNode }) {
  return (
    <Box component="section">
      <Box sx={{ mb: 1.5, display: 'flex', alignItems: 'baseline', gap: 1.5, flexWrap: 'wrap' }}>
        <Typography variant="h6" component="h2" sx={{ fontSize: '1.0625rem' }}>
          {title}
        </Typography>
        {caption && (
          <Typography variant="caption" color="text.secondary">
            {caption}
          </Typography>
        )}
      </Box>
      {children}
    </Box>
  );
}

export type StripItem = {
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  help?: string;
  tone?: string;
  aside?: ReactNode;
  foot?: ReactNode;
  to?: string;
};

/** Bandeau d'indicateurs : une seule surface découpée par des séparateurs, pas une grille de cartes. */
export function KpiStrip({ items, size = 'lg' }: { items: StripItem[]; size?: 'lg' | 'md' }) {
  const big = size === 'lg';
  return (
    <Paper
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: '1fr 1fr', lg: `repeat(${items.length}, minmax(0, 1fr))` },
        overflow: 'hidden',
      }}
    >
      {items.map((it, i) => {
        const body = (
          <>
            <Tooltip title={it.help ?? ''} placement="top-start">
              <Typography
                sx={{ fontSize: '0.8125rem', color: c.muted, fontWeight: 500, cursor: it.help ? 'help' : 'inherit', width: 'fit-content' }}
              >
                {it.label}
              </Typography>
            </Tooltip>
            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1, flexWrap: 'wrap', mt: 0.5 }}>
              <Typography
                sx={{
                  fontSize: big ? '1.75rem' : '1.375rem',
                  fontWeight: 600,
                  fontStretch: '88%',
                  letterSpacing: '-0.01em',
                  lineHeight: 1.15,
                  color: it.tone ?? c.ink,
                }}
              >
                {it.value}
              </Typography>
              {it.aside}
            </Box>
            {it.foot}
            {it.hint && (
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                {it.hint}
              </Typography>
            )}
          </>
        );
        const cellSx = {
          display: 'block',
          px: 2.5,
          py: big ? 2.25 : 1.75,
          minWidth: 0,
          color: 'inherit',
          textDecoration: 'none',
          borderLeft: { lg: i === 0 ? 'none' : `1px solid ${c.lineSoft}` },
          borderTop: { xs: i > 1 ? `1px solid ${c.lineSoft}` : 'none', lg: 'none' },
          borderRight: { xs: i % 2 === 0 ? `1px solid ${c.lineSoft}` : 'none', lg: 'none' },
          boxShadow: it.tone ? `inset 0 3px 0 ${it.tone}` : 'none',
        } as const;
        return it.to ? (
          <Box key={it.label} component={RouterLink} to={it.to} sx={{ ...cellSx, '&:hover': { bgcolor: c.hover } }}>
            {body}
          </Box>
        ) : (
          <Box key={it.label} sx={cellSx}>
            {body}
          </Box>
        );
      })}
    </Paper>
  );
}

export function LoadState({ loading, error }: { loading: boolean; error: string | null }) {
  if (error) return <Alert severity="error">{error}</Alert>;
  if (loading)
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 3, px: 2.5, color: 'text.secondary' }}>
        <CircularProgress size={18} />
        <Typography variant="body2">Chargement…</Typography>
      </Box>
    );
  return null;
}

/** Code, référence ou nombre : chiffres tabulaires, sans police mono. */
export function Mono({ children, strong = false }: { children: ReactNode; strong?: boolean }) {
  return (
    <Typography
      component="span"
      sx={{ fontSize: '0.875rem', fontWeight: strong ? 600 : 400, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}
    >
      {children}
    </Typography>
  );
}

function Tag({ color, label }: { color: string; label: string }) {
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.6,
        px: 0.85,
        height: 22,
        borderRadius: 1,
        fontSize: '0.75rem',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        color,
        bgcolor: `${color}12`,
        border: `1px solid ${color}38`,
      }}
    >
      {label}
    </Box>
  );
}

const EQUIPMENT_STATUS: Record<EquipmentStatus, { label: string; color: string }> = {
  OPERATIONAL: { label: 'Opérationnel', color: c.ok },
  DEGRADED: { label: 'Dégradé', color: c.warn },
  IN_MAINTENANCE: { label: 'En maintenance', color: c.maint },
  OUT_OF_SERVICE: { label: 'Hors service', color: c.crit },
};

export function EquipmentStatusTag({ status }: { status: EquipmentStatus }) {
  const m = EQUIPMENT_STATUS[status];
  return <Tag color={m.color} label={m.label} />;
}

export const EQUIPMENT_STATUS_LABELS = Object.fromEntries(
  Object.entries(EQUIPMENT_STATUS).map(([k, v]) => [k, v.label]),
) as Record<EquipmentStatus, string>;

const WO_STATUS: Record<WorkOrderStatus, { label: string; color: string }> = {
  CREATED: { label: 'Créé', color: c.neutral },
  ASSIGNED: { label: 'Assigné', color: c.maint },
  IN_PROGRESS: { label: 'En cours', color: c.petrol },
  DONE: { label: 'Clôturé', color: c.ok },
  CANCELLED: { label: 'Annulé', color: c.off },
};

export function WorkOrderStatusTag({ status }: { status: WorkOrderStatus }) {
  const m = WO_STATUS[status];
  return <Tag color={m.color} label={m.label} />;
}

export const WO_STATUS_COLORS = Object.fromEntries(Object.entries(WO_STATUS).map(([k, v]) => [k, v.color])) as Record<
  WorkOrderStatus,
  string
>;

export const WO_STATUS_LABELS = Object.fromEntries(
  Object.entries(WO_STATUS).map(([k, v]) => [k, v.label]),
) as Record<WorkOrderStatus, string>;

export const TYPE_LABELS: Record<WorkOrderType, string> = {
  CORRECTIVE: 'Correctif',
  PREVENTIVE: 'Préventif',
};

const PRIORITY: Record<Priority, { label: string; color: string }> = {
  LOW: { label: 'Basse', color: c.neutral },
  MEDIUM: { label: 'Moyenne', color: c.maint },
  HIGH: { label: 'Haute', color: c.warn },
  CRITICAL: { label: 'Critique', color: c.crit },
};

export function PriorityTag({ priority }: { priority: Priority }) {
  const m = PRIORITY[priority];
  return <Tag color={m.color} label={m.label} />;
}

export const PRIORITY_LABELS = Object.fromEntries(
  Object.entries(PRIORITY).map(([k, v]) => [k, v.label]),
) as Record<Priority, string>;

export function SimpleTag({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'warn' | 'bad' | 'good' | 'info' }) {
  const color = { neutral: c.neutral, warn: c.warn, bad: c.crit, good: c.ok, info: c.petrol }[tone];
  return <Tag color={color} label={label} />;
}

export const MODE_LABELS: Record<string, string> = { N: 'N', N_PLUS_1: 'N+1', N_PLUS_2: 'N+2', TWO_N: '2N' };

export const CRITICALITY_LABELS: Record<string, string> = PRIORITY_LABELS;

export const CATEGORY_LABELS: Record<string, string> = {
  CRAH: 'Climatisation (CRAH)',
  CHILLER: "Groupe d'eau glacée",
  GENSET: 'Groupe électrogène',
  UPS: 'Onduleur',
};

export const DOC_TYPE_LABELS: Record<string, string> = {
  MANUAL: 'Manuel',
  PROCEDURE: 'Procédure',
  SAFETY: 'Sécurité',
  POLICY: 'Politique',
  PLAN: 'Plan',
  REPORT: 'RETEX',
};

export const NOTIFICATION_LABELS: Record<string, string> = {
  REDUNDANCY_VERT: 'Redondance rétablie',
  REDUNDANCY_ORANGE: 'Redondance sans marge',
  REDUNDANCY_ROUGE: 'Redondance insuffisante',
  GUARD_ORANGE: 'Démarrage confirmé (orange)',
  GUARD_ROUGE: 'Dérogation garde-fou',
  PLANNING_CONFLICT: 'Conflit de planning',
  WO_ASSIGNED: 'OT assigné',
  WO_STARTED: 'OT démarré',
  WO_CLOSED: 'OT clôturé',
  WO_CANCELLED: 'OT annulé',
  STOCK_LOW: 'Stock bas',
  PREVENTIVE_DUE: 'Préventif échu',
};

export const ENTITY_LABELS: Record<string, string> = {
  WorkOrder: 'OT',
  Equipment: 'Équipement',
  SparePart: 'Pièce',
  User: 'Utilisateur',
  KnowledgeDocument: 'Document',
  RedundancyGroup: 'Groupe',
  MaintenancePlan: 'Plan préventif',
};

export const label = (map: Record<string, string>, code?: string | null) => (code ? (map[code] ?? code) : '—');

// U+202F (narrow no-break space, fr-FR grouping) is missing from some fonts.
const nbsp = (s: string) => s.replace(/\u202f/g, '\u00a0');

const dateFmt = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
const dayFmt = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });
const relFmt = new Intl.RelativeTimeFormat('fr-FR', { numeric: 'auto' });

function relative(v?: string | null) {
  if (!v) return '—';
  const seconds = (new Date(v).getTime() - Date.now()) / 1000;
  const abs = Math.abs(seconds);
  if (abs < 45) return "à l'instant";
  if (abs < 3600) return relFmt.format(Math.round(seconds / 60), 'minute');
  if (abs < 86400) return relFmt.format(Math.round(seconds / 3600), 'hour');
  if (abs < 7 * 86400) return relFmt.format(Math.round(seconds / 86400), 'day');
  return dayFmt.format(new Date(v));
}

const madFmt = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const numFmt = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

export const fmt = {
  dateTime: (v?: string | null) => (v ? dateFmt.format(new Date(v)) : '—'),
  day: (v?: string | null) => (v ? dayFmt.format(new Date(v)) : '—'),
  relative,
  mad: (v?: number | null) => (v == null ? '—' : `${nbsp(madFmt.format(v))}\u00a0MAD`),
  num: (v?: number | null, unit = '') => (v == null ? '—' : `${nbsp(numFmt.format(v))}${unit.replace(' ', '\u00a0')}`),
};

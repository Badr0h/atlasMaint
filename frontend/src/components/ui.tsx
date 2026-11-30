import { Alert, Box, CircularProgress, Paper, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import type { EquipmentStatus, Priority, WorkOrderStatus, WorkOrderType } from '../api/types';

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: ReactNode; actions?: ReactNode }) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 2, flexWrap: 'wrap' }}>
      <Box sx={{ flex: 1, minWidth: 260 }}>
        <Typography variant="h4" gutterBottom>
          {title}
        </Typography>
        {subtitle && (
          <Typography color="text.secondary" sx={{ maxWidth: 680 }}>
            {subtitle}
          </Typography>
        )}
      </Box>
      {actions && <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{actions}</Box>}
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
          py: 1.25,
          borderBottom: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          minHeight: 48,
        }}
      >
        <Typography sx={{ fontWeight: 600, flex: 1 }}>{title}</Typography>
        {actions}
      </Box>
      <Box sx={padded ? { p: 2.5 } : { overflowX: 'auto' }}>{children}</Box>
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

export function Mono({ children, strong = false }: { children: ReactNode; strong?: boolean }) {
  return (
    <Typography component="span" className="mono" sx={{ fontSize: '0.84rem', fontWeight: strong ? 600 : 400 }}>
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
        px: 0.9,
        py: 0.25,
        borderRadius: 1,
        fontSize: '0.74rem',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        color,
        bgcolor: `${color}12`,
        border: `1px solid ${color}40`,
      }}
    >
      {label}
    </Box>
  );
}

const EQUIPMENT_STATUS: Record<EquipmentStatus, { label: string; color: string }> = {
  OPERATIONAL: { label: 'Opérationnel', color: '#1F7A4C' },
  DEGRADED: { label: 'Dégradé', color: '#B86E00' },
  IN_MAINTENANCE: { label: 'En maintenance', color: '#1565A8' },
  OUT_OF_SERVICE: { label: 'Hors service', color: '#B42318' },
};

export function EquipmentStatusTag({ status }: { status: EquipmentStatus }) {
  const m = EQUIPMENT_STATUS[status];
  return <Tag color={m.color} label={m.label} />;
}

export const EQUIPMENT_STATUS_LABELS = Object.fromEntries(
  Object.entries(EQUIPMENT_STATUS).map(([k, v]) => [k, v.label]),
) as Record<EquipmentStatus, string>;

const WO_STATUS: Record<WorkOrderStatus, { label: string; color: string }> = {
  CREATED: { label: 'Créé', color: '#4A6075' },
  ASSIGNED: { label: 'Assigné', color: '#1565A8' },
  IN_PROGRESS: { label: 'En cours', color: '#B86E00' },
  DONE: { label: 'Clôturé', color: '#1F7A4C' },
  CANCELLED: { label: 'Annulé', color: '#8FA3B6' },
};

export function WorkOrderStatusTag({ status }: { status: WorkOrderStatus }) {
  const m = WO_STATUS[status];
  return <Tag color={m.color} label={m.label} />;
}

export const WO_STATUS_LABELS = Object.fromEntries(
  Object.entries(WO_STATUS).map(([k, v]) => [k, v.label]),
) as Record<WorkOrderStatus, string>;

export const TYPE_LABELS: Record<WorkOrderType, string> = {
  CORRECTIVE: 'Correctif',
  PREVENTIVE: 'Préventif',
};

const PRIORITY: Record<Priority, { label: string; color: string }> = {
  LOW: { label: 'Basse', color: '#4A6075' },
  MEDIUM: { label: 'Moyenne', color: '#1565A8' },
  HIGH: { label: 'Haute', color: '#B86E00' },
  CRITICAL: { label: 'Critique', color: '#B42318' },
};

export function PriorityTag({ priority }: { priority: Priority }) {
  const m = PRIORITY[priority];
  return <Tag color={m.color} label={m.label} />;
}

export const PRIORITY_LABELS = Object.fromEntries(
  Object.entries(PRIORITY).map(([k, v]) => [k, v.label]),
) as Record<Priority, string>;

export function SimpleTag({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'warn' | 'bad' | 'good' | 'info' }) {
  const color = { neutral: '#4A6075', warn: '#B86E00', bad: '#B42318', good: '#1F7A4C', info: '#1565A8' }[tone];
  return <Tag color={color} label={label} />;
}

const dateFmt = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
const dayFmt = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' });
const madFmt = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
const numFmt = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

export const fmt = {
  dateTime: (v?: string | null) => (v ? dateFmt.format(new Date(v)) : '—'),
  day: (v?: string | null) => (v ? dayFmt.format(new Date(v)) : '—'),
  mad: (v?: number | null) => (v == null ? '—' : `${madFmt.format(v)} MAD`),
  num: (v?: number | null, unit = '') => (v == null ? '—' : `${numFmt.format(v)}${unit}`),
};

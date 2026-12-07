import type { KpiReport, KpiSummary } from '../../api/types';
import type { Delta } from '../../components/bi/Visual';
import { fmt } from '../../components/ui';
import { c } from '../../tokens';

export const COLORS = {
  preventive: c.petrol,
  corrective: c.warn,
  orange: c.warn,
  rouge: c.crit,
  downtime: c.crit,
  labor: c.petrol,
  parts: c.maint,
  cost: c.graphite,
  failures: c.graphite,
};

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** `months` mois civils se terminant par le mois en cours (aujourd'hui inclus). */
export function calendarPeriod(months: number) {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth() - (months - 1), 1);
  return { from: isoDay(start), to: isoDay(today) };
}

export const dayLabel = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(y, m - 1, d));
};

export function monthRows(k: KpiReport) {
  const multiYear = new Set(k.monthly.map((m) => m.month.slice(0, 4))).size > 1;
  return k.monthly.map((m) => {
    const name = MONTHS[Number(m.month.slice(5, 7)) - 1] ?? m.month;
    return { ...m, label: multiYear ? `${name} ${m.month.slice(2, 4)}` : name };
  });
}

export const comparable = (k: KpiReport) =>
  k.previous.failures + k.previous.preventiveCount + k.previous.correctiveCount > 0 || k.previous.totalCost > 0;

/** Écart en points pour les pourcentages. */
export function points(s: KpiSummary, p: KpiSummary, key: 'availabilityPct' | 'preventiveRatioPct', better: 'up' | 'down'): Delta {
  const d = s[key] - p[key];
  if (Math.abs(d) < 0.05) return { text: 'stable', dir: 'flat', good: null };
  return { text: `${fmt.num(Math.abs(d))} pt`, dir: d > 0 ? 'up' : 'down', good: better === 'up' ? d > 0 : d < 0 };
}

/** Écart relatif ; sans base de comparaison, on ne calcule pas de pourcentage. */
export function relative(current: number | null, previous: number | null, better: 'up' | 'down'): Delta | null {
  if (current == null || previous == null) return null;
  if (previous === 0)
    return current === 0 ? { text: 'stable', dir: 'flat', good: null } : { text: `${fmt.num(current)} (0 avant)`, dir: 'up', good: better === 'up' };
  const pct = ((current - previous) / previous) * 100;
  if (Math.abs(pct) < 0.5) return { text: 'stable', dir: 'flat', good: null };
  return { text: `${fmt.num(Math.abs(pct))} %`, dir: pct > 0 ? 'up' : 'down', good: better === 'up' ? pct > 0 : pct < 0 };
}

export function quickRead(k: KpiReport) {
  const s = k.summary;
  const gap = s.availabilityPct - k.previous.availabilityPct;
  const trend = Math.abs(gap) < 0.05 ? 'stable par rapport à la période précédente' : `${gap > 0 ? 'en hausse' : 'en baisse'} de ${fmt.num(Math.abs(gap))} point`;
  const worst = [...k.reliability].filter((r) => r.failures > 0).sort((a, b) => b.failures - a.failures || b.downtimeHours - a.downtimeHours)[0];
  return [
    `Disponibilité ${fmt.num(s.availabilityPct, ' %')}, ${trend}.`,
    worst
      ? `Équipement le plus touché : ${worst.code}, ${worst.failures} panne(s), ${fmt.num(worst.downtimeHours, ' h')} d'arrêt.`
      : 'Aucune panne enregistrée sur la période.',
    s.degradedHours > 0
      ? `Redondance dégradée ${fmt.num(s.degradedHours, ' h')}, ${s.overrideCount} dérogation(s).`
      : 'Aucun temps de redondance dégradée sur la période.',
    `Coût ${fmt.mad(s.totalCost)}. ${fmt.num(s.preventiveRatioPct, ' %')} des interventions sont préventives.`,
  ];
}

/** Montant compact pour les axes et étiquettes : 12,5 k. */
export const kMad = (v: number) => (v === 0 ? '0' : `${fmt.num(v / 1000)} k`);

/** Disponibilité : vert à l'objectif, ocre sous 99,5 %, rouge sous 99 %. */
export const availabilityTone = (v: number) => (v >= 99.9 ? c.ok : v >= 99.5 ? undefined : v >= 99 ? c.warn : c.crit);

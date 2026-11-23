export type Verdict = 'VERT' | 'ORANGE' | 'ROUGE';

export const EQUIPMENTS = [
  {
    code: 'CRAH-11',
    name: 'CRAH salle info 2 #11',
    zone: 'Salle info 2',
    model: 'Liebert CRV',
    status: 'OPERATIONAL',
    group: 'CRAH-SI2',
  },
  {
    code: 'CRAH-12',
    name: 'CRAH salle info 2 #12',
    zone: 'Salle info 2',
    model: 'Liebert CRV',
    status: 'OPERATIONAL',
    group: 'CRAH-SI2',
  },
  {
    code: 'CRAH-13',
    name: 'CRAH salle info 2 #13',
    zone: 'Salle info 2',
    model: 'Liebert CRV',
    status: 'OUT_OF_SERVICE',
    group: 'CRAH-SI2',
  },
  {
    code: 'UPS-A1',
    name: 'Onduleur chaîne A',
    zone: 'Électrique',
    model: 'APC Symmetra',
    status: 'OPERATIONAL',
    group: 'UPS-2N',
  },
];

export const REDUNDANCY_GROUPS = [
  {
    name: 'CRAH-SI2',
    type: 'N+1',
    required: 5,
    available: 5,
    total: 6,
    verdict: 'ORANGE' as Verdict,
    note: 'Exactement N disponibles — plus de secours',
  },
  {
    name: 'UPS-2N',
    type: '2N',
    required: 1,
    available: 2,
    total: 2,
    verdict: 'VERT' as Verdict,
    note: 'Redondance conservée',
  },
];

export const WORK_ORDERS = [
  {
    ref: 'OT-2026-0142',
    equipment: 'CRAH-12',
    type: 'CORRECTIF',
    priority: 'HAUTE',
    status: 'ASSIGNÉ',
    assignee: 'Karim Technicien',
    outage: true,
    verdict: 'ORANGE' as Verdict,
    description: 'Alarme température / débit d’air insuffisant',
  },
  {
    ref: 'OT-2026-0138',
    equipment: 'UPS-A1',
    type: 'PRÉVENTIF',
    priority: 'MOYENNE',
    status: 'TERMINÉ',
    assignee: 'Karim Technicien',
    outage: false,
    verdict: 'VERT' as Verdict,
    description: 'Contrôle batteries trimestriel',
  },
  {
    ref: 'OT-2026-0140',
    equipment: 'CRAH-11',
    type: 'CORRECTIF',
    priority: 'CRITIQUE',
    status: 'BLOQUÉ',
    assignee: 'Karim Technicien',
    outage: true,
    verdict: 'ROUGE' as Verdict,
    description: 'Remplacement filtre — bloqué (CRAH-13 déjà HS)',
  },
];

export const CHAT_DEMO = [
  {
    role: 'user' as const,
    content: 'Quelles sont les causes probables d’alarme température sur CRAH-12 ?',
  },
  {
    role: 'assistant' as const,
    content:
      'D’après le manuel Liebert CRV, les causes fréquentes sont un filtre encrassé, un débit d’air insuffisant ou une sonde dérivée.',
    sources: ['Liebert_CRV_Manual.pdf — p. 42', 'Rapport_CRAH-12_2025-11.pdf — p. 2'],
  },
  {
    role: 'user' as const,
    content: 'Quel est le couple de serrage des vis du panneau latéral ?',
  },
  {
    role: 'assistant' as const,
    content: 'Information introuvable dans le corpus documentaire.',
    refused: true,
  },
];

export const DASHBOARD_KPIS = [
  { label: 'MTBF', value: '1 842 h', hint: 'Moyenne flotte CRAH' },
  { label: 'MTTR', value: '3,6 h', hint: 'Interventions correctives' },
  { label: 'Disponibilité', value: '99,72 %', hint: '30 derniers jours' },
  { label: 'Heures redondance dégradée', value: '14,5 h', hint: '★ KPI continuité' },
  { label: 'Dérogations', value: '2', hint: 'Motif tracé + audit' },
  { label: 'Coût pièces', value: '12 450 MAD', hint: 'Mois en cours' },
];

export const USERS_DEMO = [
  { email: 'admin@atlasmaint.local', name: 'Admin Système', roles: 'ADMIN' },
  { email: 'responsable@atlasmaint.local', name: 'Sara Responsable', roles: 'MAINTENANCE_MANAGER' },
  { email: 'technicien@atlasmaint.local', name: 'Karim Technicien', roles: 'TECHNICIAN' },
  { email: 'direction@atlasmaint.local', name: 'Nadia Direction', roles: 'DIRECTION' },
];

export function verdictColor(v: Verdict): 'success' | 'warning' | 'error' {
  if (v === 'VERT') return 'success';
  if (v === 'ORANGE') return 'warning';
  return 'error';
}

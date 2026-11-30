import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  TextField,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import { useApi } from '../api/hooks';
import type { GuardEvaluation, Verdict, WorkOrder } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { label, LoadState, MODE_LABELS } from './ui';
import { VerdictChip } from './VerdictChip';

const BANNER: Record<Verdict, { bg: string; border: string; title: string }> = {
  VERT: { bg: '#F1F8F4', border: '#1F7A4C', title: 'Redondance conservée' },
  ORANGE: { bg: '#FFF7EB', border: '#B86E00', title: 'Plus aucune marge pendant l’intervention' },
  ROUGE: { bg: '#FDF1F0', border: '#B42318', title: 'Capacité insuffisante : démarrage bloqué' },
};

const MIN_JUSTIFICATION = 15;

type Props = {
  workOrder: WorkOrder | null;
  onClose: () => void;
  onStarted: (wo: WorkOrder, message: string) => void;
};

export function GuardDialog({ workOrder, onClose, onStarted }: Props) {
  const api = useApi();
  const { hasAnyRole } = useAuth();
  const isManager = hasAnyRole('MAINTENANCE_MANAGER');
  const [evaluation, setEvaluation] = useState<GuardEvaluation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [justification, setJustification] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!workOrder) return;
    setEvaluation(null);
    setError(null);
    setConfirmed(false);
    setJustification('');
    setLoading(true);
    api.workOrders
      .guard(workOrder.id)
      .then(setEvaluation)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [api, workOrder]);

  async function start() {
    if (!workOrder) return;
    setSubmitting(true);
    setError(null);
    try {
      const wo = await api.workOrders.start(workOrder.id, confirmed);
      onStarted(wo, `${wo.reference} démarré (verdict ${wo.guardVerdict ?? 'VERT'}).`);
    } catch (e) {
      if (e instanceof ApiError && e.details?.evaluation) {
        setEvaluation(e.details.evaluation as GuardEvaluation);
      }
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  async function override() {
    if (!workOrder) return;
    setSubmitting(true);
    setError(null);
    try {
      const wo = await api.workOrders.override(workOrder.id, justification.trim());
      onStarted(wo, `${wo.reference} démarré sous dérogation, tracée dans le journal d'audit.`);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  const verdict = evaluation?.verdict;
  const banner = verdict ? BANNER[verdict] : null;
  const justificationOk = justification.trim().length >= MIN_JUSTIFICATION;

  return (
    <Dialog open={workOrder !== null} onClose={submitting ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        Démarrer {workOrder?.reference}
        <Typography variant="body2" color="text.secondary">
          {workOrder?.equipmentCode} · {workOrder?.title}
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        <LoadState loading={loading} error={null} />
        {evaluation && banner && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ p: 2, bgcolor: banner.bg, borderLeft: `4px solid ${banner.border}`, borderRadius: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.75 }}>
                <VerdictChip verdict={evaluation.verdict} />
                <Typography sx={{ fontWeight: 600 }}>{banner.title}</Typography>
              </Box>
              <Typography variant="body2">{evaluation.message}</Typography>
            </Box>

            {evaluation.groupCode ? (
              <Box>
                <Typography variant="caption" color="text.secondary">
                  Groupe {evaluation.groupCode} · {evaluation.groupName} · mode {label(MODE_LABELS, evaluation.mode)}
                </Typography>
                <Box sx={{ display: 'flex', gap: 3, my: 1.25 }}>
                  <Figure label="Besoin N" value={evaluation.requiredCount} />
                  <Figure label="Disponibles" value={evaluation.availableNow} />
                  <Figure
                    label="Après arrêt"
                    value={evaluation.availableAfter}
                    color={banner.border}
                  />
                  <Figure label="Installés" value={evaluation.totalCount} />
                </Box>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                  {evaluation.members.map((m) => {
                    const target = m.code === evaluation.equipmentCode;
                    return (
                      <Box
                        key={m.code}
                        className="mono"
                        title={m.status}
                        sx={{
                          px: 1,
                          py: 0.4,
                          fontSize: '0.75rem',
                          fontWeight: 600,
                          borderRadius: 1,
                          border: '1px solid',
                          borderColor: target ? banner.border : m.available ? '#1F7A4C55' : '#B4231855',
                          bgcolor: target ? `${banner.border}18` : m.available ? '#F1F8F4' : '#FDF1F0',
                          color: m.available ? '#0D2137' : '#B42318',
                          textDecoration: m.available ? 'none' : 'line-through',
                        }}
                      >
                        {m.code}
                        {target ? ' ← arrêt' : ''}
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary">
                Équipement hors groupe de redondance.
              </Typography>
            )}

            {verdict === 'ORANGE' && (
              <FormControlLabel
                control={<Checkbox checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />}
                label="Je confirme intervenir sans secours disponible pendant l'arrêt."
              />
            )}

            {verdict === 'ROUGE' && isManager && (
              <TextField
                label="Justification de la dérogation"
                multiline
                minRows={3}
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
                helperText={`${justification.trim().length}/${MIN_JUSTIFICATION} caractères minimum · enregistrée dans l'audit`}
                error={justification.length > 0 && !justificationOk}
              />
            )}

            {verdict === 'ROUGE' && !isManager && (
              <Alert severity="info">
                Seul le responsable maintenance peut accorder une dérogation. Une tentative de démarrage sera
                refusée par le serveur et tracée.
              </Alert>
            )}
          </Box>
        )}
        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={submitting}>
          Annuler
        </Button>
        {verdict === 'ROUGE' && isManager ? (
          <Button variant="contained" color="error" disabled={!justificationOk || submitting} onClick={override}>
            Accorder la dérogation et démarrer
          </Button>
        ) : (
          <Button
            variant="contained"
            color={verdict === 'ROUGE' ? 'error' : verdict === 'ORANGE' ? 'warning' : 'primary'}
            disabled={!evaluation || submitting || (verdict === 'ORANGE' && !confirmed)}
            onClick={start}
          >
            {verdict === 'ROUGE' ? 'Tenter le démarrage' : 'Démarrer'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}

function Figure({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <Box>
      <Typography className="mono" sx={{ fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.1, color }}>
        {value}
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
    </Box>
  );
}

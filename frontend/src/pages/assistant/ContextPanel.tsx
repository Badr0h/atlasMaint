import {
  Box,
  Chip,
  MenuItem,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { Cpu, Database, Radio } from 'lucide-react';
import type { ReactNode } from 'react';
import type { AssistantStatus, CauseSuggestion, Equipment } from '../../api/types';
import { Mono } from '../../components/ui';
import { c } from '../../tokens';

type Props = {
  status: AssistantStatus | undefined;
  equipments: Equipment[] | undefined;
  equipmentId: number | null;
  lockedEquipmentCode: string | null;
  lockedWorkOrderId: number | null;
  canChangeEquipment: boolean;
  causes: CauseSuggestion[];
  onEquipmentChange: (id: number | '') => void;
};

export function ContextPanel({
  status,
  equipments,
  equipmentId,
  lockedEquipmentCode,
  lockedWorkOrderId,
  canChangeEquipment,
  causes,
  onEquipmentChange,
}: Props) {
  const selected = equipments?.find((e) => e.id === equipmentId);

  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 0,
        bgcolor: c.subtle,
        borderLeft: `1px solid ${c.line}`,
        overflowY: 'auto',
      }}
    >
      <PanelBlock title="Contexte équipement">
        {canChangeEquipment ? (
          <TextField
            select
            size="small"
            fullWidth
            label="Équipement"
            value={equipmentId ?? ''}
            onChange={(e) => onEquipmentChange(e.target.value === '' ? '' : Number(e.target.value))}
            helperText="Oriente la recherche vers la documentation du modèle."
          >
            <MenuItem value="">Aucun (question générale)</MenuItem>
            {(equipments ?? []).map((e) => (
              <MenuItem key={e.id} value={e.id}>
                {e.code} · {e.modelLabel}
              </MenuItem>
            ))}
          </TextField>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            <MetaRow label="Équipement" value={lockedEquipmentCode ?? 'Conversation générale'} />
            {lockedWorkOrderId != null && (
              <MetaRow label="Ordre de travail" value={`#${lockedWorkOrderId}`} />
            )}
            <Typography variant="caption" color="text.secondary">
              Le contexte est fixé pour cette conversation.
            </Typography>
          </Box>
        )}
        {selected && canChangeEquipment && (
          <Box sx={{ mt: 1.5, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
            <MetaRow label="Code" value={selected.code} />
            <MetaRow label="Modèle" value={selected.modelLabel} />
            <MetaRow label="Zone" value={selected.zoneName} />
          </Box>
        )}
      </PanelBlock>

      {causes.length > 0 && (
        <PanelBlock
          title={`Causes fréquentes${selected ? ` · ${selected.modelLabel}` : ''}`}
        >
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.75 }}>
            {causes.slice(0, 6).map((cause) => (
              <Tooltip
                key={cause.failureCode}
                title={`${cause.failureCode} · ${cause.occurrences} occurrence(s) sur les interventions clôturées`}
              >
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                    px: 1.25,
                    py: 1,
                    borderRadius: 1.5,
                    border: `1px solid ${c.line}`,
                    bgcolor: c.surface,
                  }}
                >
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="body2" sx={{ fontWeight: 550 }} noWrap>
                      {cause.label}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {cause.failureCode}
                    </Typography>
                  </Box>
                  <Chip
                    size="small"
                    label={`${Math.round(cause.share)} %`}
                    sx={{ height: 22, fontWeight: 600 }}
                  />
                </Box>
              </Tooltip>
            ))}
          </Box>
        </PanelBlock>
      )}

      {status && (
        <PanelBlock title="Moteur">
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
            <EngineRow
              icon={<Radio size={15} strokeWidth={1.75} />}
              label="État"
              value={status.ollamaReachable ? 'Opérationnel' : 'Injoignable'}
              ok={status.ollamaReachable}
            />
            <EngineRow
              icon={<Cpu size={15} strokeWidth={1.75} />}
              label="Modèle"
              value={status.chatModel}
            />
            <EngineRow
              icon={<Database size={15} strokeWidth={1.75} />}
              label="Embeddings"
              value={status.embeddingModel}
            />
            <EngineRow
              icon={<Database size={15} strokeWidth={1.75} />}
              label="Corpus"
              value={`${status.documents} docs · ${status.chunks} segments`}
            />
          </Box>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 1.5, display: 'block' }}>
            Documentation AtlasDC citée en [n]. Données live en [Dn]. Sans source, la réponse
            est marquée générale.
          </Typography>
        </PanelBlock>
      )}
    </Box>
  );
}

function PanelBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Box sx={{ px: 1.75, py: 1.5, borderBottom: `1px solid ${c.line}` }}>
      <Typography
        sx={{
          mb: 1,
          fontSize: '0.68rem',
          fontWeight: 600,
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
          color: c.faint,
        }}
      >
        {title}
      </Typography>
      {children}
    </Box>
  );
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Mono>{value}</Mono>
    </Box>
  );
}

function EngineRow({
  icon,
  label,
  value,
  ok,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  ok?: boolean;
}) {
  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
      <Box sx={{ color: c.muted, mt: '2px' }}>{icon}</Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" component="div">
          {label}
        </Typography>
        <Typography
          variant="body2"
          sx={{
            fontWeight: 550,
            color: ok === false ? c.crit : ok === true ? c.ok : c.ink,
            wordBreak: 'break-word',
          }}
        >
          {value}
        </Typography>
      </Box>
    </Box>
  );
}

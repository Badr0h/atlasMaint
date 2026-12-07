import { MessageSquarePlus, Trash2 } from 'lucide-react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Tooltip,
  Typography,
} from '@mui/material';
import { useMemo, useState } from 'react';
import type { Conversation } from '../../api/types';
import { fmt } from '../../components/ui';
import { c } from '../../tokens';

type Props = {
  conversations: Conversation[] | undefined;
  selected: number | null;
  onSelect: (id: number) => void;
  onNew: () => void;
  onDelete: (id: number) => void;
};

type Group = { label: string; items: Conversation[] };

function startOfDay(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

function groupConversations(list: Conversation[]): Group[] {
  const today = startOfDay(new Date());
  const yesterday = today - 86_400_000;
  const week = today - 7 * 86_400_000;
  const buckets: Record<string, Conversation[]> = {
    "Aujourd'hui": [],
    Hier: [],
    '7 derniers jours': [],
    'Plus ancien': [],
  };
  for (const conv of list) {
    const t = startOfDay(new Date(conv.updatedAt));
    if (t >= today) buckets["Aujourd'hui"].push(conv);
    else if (t >= yesterday) buckets.Hier.push(conv);
    else if (t >= week) buckets['7 derniers jours'].push(conv);
    else buckets['Plus ancien'].push(conv);
  }
  return Object.entries(buckets)
    .filter(([, items]) => items.length > 0)
    .map(([label, items]) => ({ label, items }));
}

export function ConversationList({ conversations, selected, onSelect, onNew, onDelete }: Props) {
  const [toDelete, setToDelete] = useState<Conversation | null>(null);
  const groups = useMemo(() => groupConversations(conversations ?? []), [conversations]);

  return (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: c.subtle,
        borderRight: `1px solid ${c.line}`,
      }}
    >
      <Box sx={{ p: 1.5, borderBottom: `1px solid ${c.line}` }}>
        <Button
          fullWidth
          variant="contained"
          startIcon={<MessageSquarePlus size={16} strokeWidth={2} />}
          onClick={onNew}
          sx={{ justifyContent: 'flex-start', px: 1.5 }}
        >
          Nouvelle conversation
        </Button>
      </Box>

      <Box sx={{ flex: 1, overflowY: 'auto', py: 1 }}>
        {(conversations?.length ?? 0) === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 1.5 }}>
            Aucune conversation pour l&apos;instant. Posez une première question.
          </Typography>
        )}
        {groups.map((group) => (
          <Box key={group.label} sx={{ mb: 1.25 }}>
            <Typography
              sx={{
                px: 2,
                py: 0.75,
                fontSize: '0.68rem',
                fontWeight: 600,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                color: c.faint,
              }}
            >
              {group.label}
            </Typography>
            {group.items.map((conv) => {
              const active = conv.id === selected;
              return (
                <Box
                  key={conv.id}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    mx: 1,
                    borderRadius: 1.5,
                    bgcolor: active ? c.petrolTint : 'transparent',
                    '&:hover': { bgcolor: active ? c.petrolTint : c.hover },
                    '&:hover .conv-delete, &:focus-within .conv-delete': { opacity: 1 },
                  }}
                >
                  <Box
                    component="button"
                    type="button"
                    onClick={() => onSelect(conv.id)}
                    aria-current={active ? 'page' : undefined}
                    sx={{ all: 'unset', cursor: 'pointer', flex: 1, minWidth: 0, px: 1.25, py: 1 }}
                  >
                    <Typography
                      variant="body2"
                      sx={{ fontWeight: active ? 600 : 500, color: c.ink }}
                      noWrap
                      title={conv.title}
                    >
                      {conv.title}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" noWrap component="div">
                      {[conv.equipmentCode, fmt.relative(conv.updatedAt)].filter(Boolean).join(' · ')}
                    </Typography>
                  </Box>
                  <Tooltip title="Supprimer">
                    <IconButton
                      className="conv-delete"
                      size="small"
                      aria-label={`Supprimer la conversation ${conv.title}`}
                      onClick={() => setToDelete(conv)}
                      sx={{ opacity: active ? 0.7 : 0, mr: 0.5, color: c.muted }}
                    >
                      <Trash2 size={15} strokeWidth={1.75} />
                    </IconButton>
                  </Tooltip>
                </Box>
              );
            })}
          </Box>
        ))}
      </Box>

      <Dialog open={toDelete !== null} onClose={() => setToDelete(null)}>
        <DialogTitle>Supprimer la conversation ?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            « {toDelete?.title} » et ses {toDelete?.messages} échange(s) seront définitivement
            supprimés.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setToDelete(null)}>Annuler</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              if (toDelete) onDelete(toDelete.id);
              setToDelete(null);
            }}
          >
            Supprimer
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

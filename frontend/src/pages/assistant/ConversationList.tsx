import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import type { Conversation } from '../../api/types';
import { fmt } from '../../components/ui';

type Props = {
  conversations: Conversation[] | undefined;
  selected: number | null;
  onSelect: (id: number) => void;
  onNew: () => void;
  onDelete: (id: number) => void;
};

export function ConversationList({ conversations, selected, onSelect, onNew, onDelete }: Props) {
  const [toDelete, setToDelete] = useState<Conversation | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const ask = (c: Conversation) => {
    setToDelete(c);
    setConfirmOpen(true);
  };

  return (
    <Paper sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, maxHeight: { md: 'calc(100vh - 230px)' } }}>
      <Box sx={{ p: 1.5, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Button fullWidth variant="contained" startIcon={<AddIcon />} onClick={onNew}>
          Nouvelle conversation
        </Button>
      </Box>
      <Typography variant="overline" color="text.secondary" sx={{ px: 2, pt: 1 }}>
        Historique
      </Typography>
      <Box sx={{ overflowY: 'auto', flex: 1, pb: 1 }}>
        {conversations?.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 1 }}>
            Aucune conversation pour l'instant.
          </Typography>
        )}
        {conversations?.map((c) => {
          const active = c.id === selected;
          return (
            <Box
              key={c.id}
              sx={{
                display: 'flex',
                alignItems: 'flex-start',
                mx: 1,
                borderRadius: 1,
                bgcolor: active ? '#EAF2F9' : 'transparent',
                '&:hover': { bgcolor: active ? '#EAF2F9' : '#F4F7FA' },
                '&:hover .conv-delete, &:focus-within .conv-delete': { opacity: 1 },
              }}
            >
              <Box
                component="button"
                type="button"
                onClick={() => onSelect(c.id)}
                aria-current={active ? 'page' : undefined}
                sx={{ all: 'unset', cursor: 'pointer', flex: 1, minWidth: 0, px: 1.25, py: 1 }}
              >
                <Typography variant="body2" sx={{ fontWeight: active ? 600 : 500 }} noWrap title={c.title}>
                  {c.title}
                </Typography>
                <Typography variant="caption" color="text.secondary" noWrap component="div">
                  {[c.equipmentCode, `${c.messages} échange(s)`, fmt.relative(c.updatedAt)].filter(Boolean).join(' · ')}
                </Typography>
              </Box>
              <Tooltip title="Supprimer">
                <IconButton
                  className="conv-delete"
                  size="small"
                  aria-label={`Supprimer la conversation ${c.title}`}
                  onClick={() => ask(c)}
                  sx={{ opacity: active ? 1 : 0, mt: 0.75, mr: 0.5 }}
                >
                  <DeleteOutlineIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          );
        })}
      </Box>

      <Dialog open={confirmOpen} onClose={() => setConfirmOpen(false)}>
        <DialogTitle>Supprimer la conversation ?</DialogTitle>
        <DialogContent>
          <Typography variant="body2">
            « {toDelete?.title} » et ses {toDelete?.messages} échange(s) seront définitivement supprimés.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmOpen(false)}>Annuler</Button>
          <Button
            color="error"
            variant="contained"
            onClick={() => {
              if (toDelete) onDelete(toDelete.id);
              setConfirmOpen(false);
            }}
          >
            Supprimer
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}

import {
  Alert,
  Box,
  Chip,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { CHAT_DEMO } from '../maquettes/mockData';

export function AssistantPage() {
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h5" color="primary" gutterBottom>
        Assistant IA (RAG local)
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        Maquette S2 — conversation contextuelle OT CRAH-12 : réponse citée puis refus motivé.
      </Typography>
      <Alert severity="info" sx={{ mb: 2 }}>
        Exécution locale prévue via Ollama (Ministral + bge-m3) — aucun appel cloud.
      </Alert>
      <Stack spacing={1.5} sx={{ mb: 2 }}>
        {CHAT_DEMO.map((msg, idx) => (
          <Box
            key={idx}
            sx={{
              ml: msg.role === 'user' ? 'auto' : 0,
              mr: msg.role === 'user' ? 0 : 'auto',
              maxWidth: '85%',
              p: 1.5,
              borderRadius: 2,
              bgcolor: msg.role === 'user' ? '#E8EDF5' : msg.refused ? '#FFF4E5' : '#F7FAF4',
              border: '1px solid',
              borderColor: msg.refused ? '#C55A11' : '#C3CCDA',
            }}
          >
            <Typography variant="caption" color="text.secondary">
              {msg.role === 'user' ? 'Technicien' : 'Assistant'}
            </Typography>
            <Typography variant="body2">{msg.content}</Typography>
            {msg.sources && (
              <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {msg.sources.map((s) => (
                  <Chip key={s} size="small" label={s} color="primary" variant="outlined" />
                ))}
              </Box>
            )}
            {msg.refused && (
              <Chip size="small" color="warning" label="Refus motivé" sx={{ mt: 1 }} />
            )}
          </Box>
        ))}
      </Stack>
      <TextField
        fullWidth
        disabled
        placeholder="Saisie désactivée — maquette S2 (pipeline RAG en S5-S6)"
        size="small"
      />
    </Paper>
  );
}

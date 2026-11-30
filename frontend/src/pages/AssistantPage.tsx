import { Box, Paper, Stack, TextField, Typography } from '@mui/material';
import { CHAT_DEMO } from '../maquettes/mockData';

export function AssistantPage() {
  return (
    <Stack spacing={2.5}>
      <Box>
        <Typography variant="h4" gutterBottom>
          Assistant IA
        </Typography>
        <Typography color="text.secondary" sx={{ maxWidth: 60 * 8 }}>
          RAG local sur le corpus CRAH-12. Si le score est trop bas, refus explicite — pas
          d’hallucination.
        </Typography>
      </Box>

      <Paper sx={{ p: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5, minHeight: 420 }}>
        <Typography className="mono" variant="caption" color="text.secondary">
          Contexte · OT-2026-0142 · CRAH-12 · redondance ORANGE
        </Typography>
        {CHAT_DEMO.map((msg, idx) => (
          <Box
            key={idx}
            sx={{
              ml: msg.role === 'user' ? '18%' : 0,
              mr: msg.role === 'user' ? 0 : '18%',
              p: 1.5,
              bgcolor: msg.role === 'user' ? '#EAF2F9' : msg.refused ? '#FFF7EB' : '#F4FBF7',
              borderLeft: `3px solid ${msg.role === 'user' ? '#1565A8' : msg.refused ? '#B86E00' : '#1F7A4C'}`,
            }}
          >
            <Typography variant="caption" color="text.secondary">
              {msg.role === 'user' ? 'Technicien' : 'Assistant'}
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.35 }}>
              {msg.content}
            </Typography>
            {msg.sources && (
              <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
                {msg.sources.map((s) => (
                  <Typography
                    key={s}
                    className="mono"
                    sx={{
                      fontSize: '0.7rem',
                      px: 0.75,
                      py: 0.25,
                      bgcolor: '#fff',
                      border: '1px solid #D7E0EA',
                    }}
                  >
                    {s}
                  </Typography>
                ))}
              </Box>
            )}
          </Box>
        ))}
        <TextField
          fullWidth
          disabled
          size="small"
          placeholder="Saisie désactivée — pipeline RAG prévu en S5-S6"
          sx={{ mt: 'auto' }}
        />
      </Paper>
    </Stack>
  );
}

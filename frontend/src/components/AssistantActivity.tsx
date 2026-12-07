import { Alert, Button, Chip, CircularProgress, Snackbar } from '@mui/material';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { AssistantEvent } from '../api/types';
import { useRealtimeEvent } from '../realtime/realtime';
import { c } from '../tokens';

/**
 * Suit les réponses de l'assistant hors de sa page : indicateur « en cours »
 * puis toast quand la réponse est prête.
 */
export function AssistantActivity() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const onAssistant = pathname.startsWith('/assistant');
  const [pending, setPending] = useState<Map<number, number>>(new Map());
  const [ready, setReady] = useState<AssistantEvent | null>(null);
  const [readyOpen, setReadyOpen] = useState(false);

  useRealtimeEvent<AssistantEvent>('assistant', (e) => {
    setPending((current) => {
      const done = e.type === 'done';
      if (done !== current.has(e.messageId)) return current;
      const next = new Map(current);
      if (done) next.delete(e.messageId);
      else next.set(e.messageId, e.conversationId);
      return next;
    });
    if (e.type === 'done' && !onAssistant) {
      setReady(e);
      setReadyOpen(true);
    }
  });

  const open = (conversationId: number) => {
    setReadyOpen(false);
    navigate(`/assistant?c=${conversationId}`);
  };

  const first = pending.values().next();

  return (
    <>
      {!onAssistant && !first.done && (
        <Chip
          icon={<CircularProgress size={14} thickness={5} />}
          label={pending.size > 1 ? `Assistant : ${pending.size} réponses en cours` : 'Assistant : réponse en cours'}
          variant="outlined"
          onClick={() => open(first.value)}
          sx={{ bgcolor: c.surface, borderColor: c.line, flexShrink: 0 }}
        />
      )}
      <Snackbar
        open={readyOpen}
        autoHideDuration={8000}
        onClose={(_, reason) => reason !== 'clickaway' && setReadyOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          severity={ready?.message?.status === 'FAILED' ? 'warning' : 'success'}
          variant="filled"
          onClose={() => setReadyOpen(false)}
          action={
            ready ? (
              <Button color="inherit" size="small" onClick={() => open(ready.conversationId)}>
                Voir
              </Button>
            ) : undefined
          }
          sx={{ maxWidth: 420 }}
        >
          {ready?.message?.status === 'FAILED'
            ? "L'assistant n'a pas pu répondre"
            : "Réponse de l'assistant prête"}
          {ready?.message?.question ? ` — « ${ready.message.question.slice(0, 80)} »` : ''}
        </Alert>
      </Snackbar>
    </>
  );
}

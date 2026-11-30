import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import ThumbDownOutlinedIcon from '@mui/icons-material/ThumbDownOutlined';
import ThumbUpOutlinedIcon from '@mui/icons-material/ThumbUpOutlined';
import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useApi, useLoad } from '../api/hooks';
import type { AssistAnswer, AssistSource } from '../api/types';
import { Mono, PageHeader } from '../components/ui';

type Message =
  | { role: 'user'; content: string }
  | { role: 'assistant'; answer: AssistAnswer; feedback?: 'UP' | 'DOWN' }
  | { role: 'error'; content: string };

const SUGGESTIONS = [
  'Le CRAH est en alarme température de reprise haute, que dois-je vérifier ?',
  'Comment remplacer les filtres G4 et à quelle perte de charge ?',
  'Quelles vérifications avant de passer l’onduleur en bypass de maintenance ?',
  'Le groupe électrogène affiche Overcrank, quelles causes possibles ?',
];

export function AssistantPage() {
  const api = useApi();
  const [params, setParams] = useSearchParams();
  const equipmentId = params.get('equipmentId') ? Number(params.get('equipmentId')) : null;
  const workOrderId = params.get('workOrderId') ? Number(params.get('workOrderId')) : null;
  const status = useLoad((a) => a.assistant.status());
  const equipments = useLoad((a) => a.assets.equipments());
  const causes = useLoad(
    (a) => (equipmentId ? a.assistant.suggestCauses(equipmentId) : Promise.resolve([])),
    [equipmentId],
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState('');
  const [pending, setPending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, pending]);

  const equipment = equipments.data?.find((e) => e.id === equipmentId);

  async function ask(text: string) {
    const q = text.trim();
    if (!q || pending) return;
    setQuestion('');
    setMessages((m) => [...m, { role: 'user', content: q }]);
    setPending(true);
    try {
      const answer = await api.assistant.ask(q, equipmentId, workOrderId);
      setMessages((m) => [...m, { role: 'assistant', answer }]);
    } catch (e) {
      setMessages((m) => [...m, { role: 'error', content: (e as Error).message }]);
    } finally {
      setPending(false);
    }
  }

  async function feedback(index: number, value: 'UP' | 'DOWN') {
    const msg = messages[index];
    if (msg.role !== 'assistant' || !msg.answer.historyId) return;
    await api.assistant.feedback(msg.answer.historyId, value);
    setMessages((all) => all.map((m, i) => (i === index && m.role === 'assistant' ? { ...m, feedback: value } : m)));
  }

  function setEquipment(id: number | '') {
    const next = new URLSearchParams();
    if (id !== '') next.set('equipmentId', String(id));
    setParams(next);
  }

  const s = status.data;

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Assistant IA"
        subtitle="RAG local (Ollama) sur la documentation AtlasDC. Chaque réponse cite ses sources ; sous le seuil de similarité, l'assistant refuse au lieu d'inventer."
      />

      {s && !s.ollamaReachable && (
        <Alert severity="warning">
          Ollama est injoignable : l'assistant est indisponible. Lancer <Mono>ollama serve</Mono> sur l'hôte.
        </Alert>
      )}

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '1fr 300px' }, alignItems: 'start' }}>
        <Paper sx={{ p: 0, display: 'flex', flexDirection: 'column', height: { md: 'calc(100vh - 220px)' }, minHeight: 480 }}>
          <Box sx={{ px: 2.5, py: 1.25, borderBottom: '1px solid', borderColor: 'divider', display: 'flex', gap: 1, alignItems: 'center' }}>
            <Typography className="mono" variant="caption" color="text.secondary" sx={{ flex: 1 }}>
              {equipment
                ? `Contexte · ${equipment.code} · ${equipment.modelLabel}${workOrderId ? ` · OT #${workOrderId}` : ''}`
                : 'Sans contexte équipement'}
            </Typography>
            <TextField
              select
              size="small"
              value={equipmentId ?? ''}
              onChange={(e) => setEquipment(e.target.value === '' ? '' : Number(e.target.value))}
              sx={{ width: 220 }}
            >
              <MenuItem value="">Aucun équipement</MenuItem>
              {(equipments.data ?? []).map((e) => (
                <MenuItem key={e.id} value={e.id}>
                  {e.code} · {e.modelLabel}
                </MenuItem>
              ))}
            </TextField>
          </Box>

          <Box sx={{ flex: 1, overflowY: 'auto', p: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {messages.length === 0 && (
              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                  Exemples de questions :
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, alignItems: 'flex-start' }}>
                  {SUGGESTIONS.map((sug) => (
                    <Button key={sug} size="small" variant="outlined" onClick={() => ask(sug)} sx={{ textAlign: 'left' }}>
                      {sug}
                    </Button>
                  ))}
                </Box>
              </Box>
            )}
            {messages.map((m, i) => (
              <Fragment key={i}>
                {m.role === 'user' && (
                  <Bubble tone="user" label="Vous">
                    <Typography variant="body2">{m.content}</Typography>
                  </Bubble>
                )}
                {m.role === 'error' && <Alert severity="error">{m.content}</Alert>}
                {m.role === 'assistant' && (
                  <AnswerBubble message={m} onFeedback={(v) => feedback(i, v)} />
                )}
              </Fragment>
            ))}
            {pending && (
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, color: 'text.secondary' }}>
                <CircularProgress size={16} />
                <Typography variant="body2">Recherche dans le corpus puis génération (≈10-60 s)…</Typography>
              </Box>
            )}
            <div ref={bottomRef} />
          </Box>

          <Box
            component="form"
            onSubmit={(e) => {
              e.preventDefault();
              ask(question);
            }}
            sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider', display: 'flex', gap: 1 }}
          >
            <TextField
              fullWidth
              size="small"
              placeholder="Posez une question technique…"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={pending || (s ? !s.ollamaReachable : false)}
            />
            <Button type="submit" variant="contained" disabled={pending || !question.trim()}>
              Envoyer
            </Button>
          </Box>
        </Paper>

        <Stack spacing={2}>
          <Paper sx={{ p: 2 }}>
            <Typography sx={{ fontWeight: 600, mb: 1 }}>Moteur</Typography>
            {s ? (
              <Box sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 1.5, rowGap: 0.4 }}>
                <Small label="Ollama" value={s.ollamaReachable ? 'joignable' : 'injoignable'} />
                <Small label="LLM" value={s.chatModel} />
                <Small label="Embeddings" value={s.embeddingModel} />
                <Small label="Seuil" value={`${Math.round(s.similarityThreshold * 100)} %`} />
                <Small label="Corpus" value={`${s.documents} docs · ${s.chunks} segments`} />
              </Box>
            ) : (
              <Typography variant="body2" color="text.secondary">
                {status.error ?? 'Chargement…'}
              </Typography>
            )}
          </Paper>
          {equipmentId && (
            <Paper sx={{ p: 2 }}>
              <Typography sx={{ fontWeight: 600, mb: 0.5 }}>Causes fréquentes sur ce modèle</Typography>
              <Typography variant="caption" color="text.secondary">
                D'après l'historique des interventions clôturées
              </Typography>
              {(causes.data ?? []).length === 0 && (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  Pas encore d'historique.
                </Typography>
              )}
              {(causes.data ?? []).map((c) => (
                <Box key={c.failureCode} sx={{ mt: 1.25 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {c.label}
                    </Typography>
                    <Mono>{Math.round(c.share)} %</Mono>
                  </Box>
                  <Box sx={{ height: 5, bgcolor: '#E6EDF4', borderRadius: 1, mt: 0.5 }}>
                    <Box sx={{ height: 5, width: `${Math.min(100, c.share)}%`, bgcolor: '#1565A8', borderRadius: 1 }} />
                  </Box>
                  <Typography variant="caption" color="text.secondary">
                    {c.failureCode} · {c.occurrences} occurrence(s)
                  </Typography>
                </Box>
              ))}
            </Paper>
          )}
        </Stack>
      </Box>
    </Stack>
  );
}

function Bubble({ tone, label, children, extra }: { tone: 'user' | 'ok' | 'refused'; label: string; children: ReactNode; extra?: ReactNode }) {
  const style = {
    user: { bg: '#EAF2F9', border: '#1565A8' },
    ok: { bg: '#F4FBF7', border: '#1F7A4C' },
    refused: { bg: '#FFF7EB', border: '#B86E00' },
  }[tone];
  return (
    <Box
      sx={{
        ml: tone === 'user' ? '14%' : 0,
        mr: tone === 'user' ? 0 : '6%',
        p: 1.5,
        bgcolor: style.bg,
        borderLeft: `3px solid ${style.border}`,
        borderRadius: 1,
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
        <Typography variant="caption" color="text.secondary" sx={{ flex: 1 }}>
          {label}
        </Typography>
        {extra}
      </Box>
      {children}
    </Box>
  );
}

function AnswerBubble({
  message,
  onFeedback,
}: {
  message: { answer: AssistAnswer; feedback?: 'UP' | 'DOWN' };
  onFeedback: (v: 'UP' | 'DOWN') => void;
}) {
  const a = message.answer;
  const refused = a.refused || a.unavailable;
  const level = { HIGH: 'élevée', MEDIUM: 'moyenne', LOW: 'faible' }[a.confidenceLevel] ?? a.confidenceLevel;
  return (
    <Bubble
      tone={refused ? 'refused' : 'ok'}
      label={refused ? 'Assistant · refus motivé' : `Assistant · confiance ${level} (${Math.round(a.confidence)} %)`}
      extra={
        <>
          <Typography variant="caption" className="mono" color="text.secondary">
            {(a.latencyMs / 1000).toFixed(1)} s · sim. max {Math.round(a.bestSimilarity * 100)} %
          </Typography>
          {a.historyId && (
            <>
              <Tooltip title="Réponse utile">
                <IconButton size="small" color={message.feedback === 'UP' ? 'success' : 'default'} onClick={() => onFeedback('UP')}>
                  <ThumbUpOutlinedIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
              <Tooltip title="Réponse incorrecte">
                <IconButton size="small" color={message.feedback === 'DOWN' ? 'error' : 'default'} onClick={() => onFeedback('DOWN')}>
                  <ThumbDownOutlinedIcon sx={{ fontSize: 16 }} />
                </IconButton>
              </Tooltip>
            </>
          )}
        </>
      }
    >
      {refused ? (
        <Typography variant="body2">{a.refusalReason ?? a.answer}</Typography>
      ) : (
        <Typography variant="body2" component="div" sx={{ whiteSpace: 'pre-wrap' }}>
          {withCitations(a.answer, a.sources)}
        </Typography>
      )}
      {a.sources.length > 0 && (
        <Box sx={{ mt: 1.25, display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {a.sources.map((src) => (
            <Tooltip key={src.index} title={src.excerpt} placement="left">
              <Box
                sx={{
                  display: 'flex',
                  gap: 1,
                  alignItems: 'baseline',
                  px: 1,
                  py: 0.5,
                  bgcolor: '#fff',
                  border: '1px solid #D7E0EA',
                  borderRadius: 1,
                  opacity: refused ? 0.7 : 1,
                }}
              >
                <Mono strong>[{src.index}]</Mono>
                <Typography variant="caption" sx={{ flex: 1 }}>
                  {src.title}
                  <Typography component="span" variant="caption" color="text.secondary">
                    {' · '}
                    {src.fileName}
                    {src.page ? ` · p. ${src.page}` : ''}
                  </Typography>
                </Typography>
                <Mono>{Math.round(src.similarity * 100)} %</Mono>
              </Box>
            </Tooltip>
          ))}
        </Box>
      )}
    </Bubble>
  );
}

/** Met en évidence les marqueurs [n] et les relie à la source citée. */
function withCitations(text: string, sources: AssistSource[]) {
  const parts = text.split(/(\[\d+\])/g);
  return parts.map((part, i) => {
    const m = /^\[(\d+)\]$/.exec(part);
    if (!m) return <Fragment key={i}>{part}</Fragment>;
    const src = sources.find((s) => s.index === Number(m[1]));
    return (
      <Tooltip key={i} title={src ? `${src.fileName}${src.page ? ` p. ${src.page}` : ''}` : 'Source'}>
        <Box component="span" className="mono" sx={{ color: '#1565A8', fontWeight: 600, fontSize: '0.8em', cursor: 'help' }}>
          {part}
        </Box>
      </Tooltip>
    );
  });
}

function Small({ label, value }: { label: string; value: string }) {
  return (
    <>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="caption" className="mono">
        {value}
      </Typography>
    </>
  );
}

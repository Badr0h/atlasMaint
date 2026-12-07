import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Drawer,
  IconButton,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { ArrowUp, PanelRight, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useApi, useLoad } from '../api/hooks';
import type { AssistantEvent, ChatMessage, Conversation } from '../api/types';
import { Mark } from '../layout/AppShell';
import { useRealtime, useRealtimeEvent } from '../realtime/realtime';
import { c } from '../tokens';
import { ContextPanel } from './assistant/ContextPanel';
import { ConversationList } from './assistant/ConversationList';
import { applyEvent, inFlight, mergeAll, mergeSnapshot } from './assistant/messages';
import { MessageView } from './assistant/MessageView';

const POLL_MS = 3000;
const HISTORY_W = 280;
const CONTEXT_W = 300;

const toId = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : null);

function friendly(e: unknown) {
  if (e instanceof ApiError && (e.code === 'ASSISTANT_BUSY' || e.status === 400)) return e.message;
  return "La question n'a pas pu être envoyée. Vérifiez la connexion puis réessayez.";
}

export function AssistantPage() {
  const api = useApi();
  const theme = useTheme();
  const wide = useMediaQuery(theme.breakpoints.up('lg'));
  const mid = useMediaQuery(theme.breakpoints.up('md'));
  const { connected } = useRealtime();
  const [params, setParams] = useSearchParams();
  const conversationId = toId(params.get('c'));
  const ctxEquipmentId = toId(params.get('equipmentId'));
  const ctxWorkOrderId = toId(params.get('workOrderId'));

  const status = useLoad((a) => a.assistant.status());
  const equipments = useLoad((a) => a.assets.equipments());
  const suggestions = useLoad((a) => a.assistant.suggestions());
  const conversations = useLoad((a) => a.assistant.conversations());

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingConversation, setLoadingConversation] = useState(false);
  const [question, setQuestion] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);

  const messagesRef = useRef<ChatMessage[]>([]);
  const activeIdRef = useRef<number | null>(conversationId);
  const update = useCallback((fn: (current: ChatMessage[]) => ChatMessage[]) => {
    const next = fn(messagesRef.current);
    messagesRef.current = next;
    setMessages(next);
  }, []);

  const equipmentId = conversation?.equipmentId ?? (conversationId ? null : ctxEquipmentId);
  const causes = useLoad(
    (a) => (equipmentId ? a.assistant.suggestCauses(equipmentId) : Promise.resolve([])),
    [equipmentId],
  );

  useEffect(() => {
    activeIdRef.current = conversationId;
    if (conversationId === null) {
      setConversation(null);
      update(() => []);
      return;
    }
    let cancelled = false;
    setLoadingConversation(true);
    api.assistant
      .conversation(conversationId)
      .then((detail) => {
        if (cancelled) return;
        setConversation(detail.conversation);
        update((current) => mergeAll(current, detail.messages));
      })
      .catch(() => {
        if (cancelled) return;
        setNotice("Cette conversation n'est plus disponible.");
        setParams(new URLSearchParams(), { replace: true });
      })
      .finally(() => !cancelled && setLoadingConversation(false));
    return () => {
      cancelled = true;
    };
  }, [api, conversationId, setParams, update]);

  const resync = useCallback(
    (id: number) => {
      api.assistant
        .message(id)
        .then((m) => update((current) => mergeSnapshot(current, m)))
        .catch(() => {
          /* nouvel essai au prochain cycle */
        });
    },
    [api, update],
  );

  useRealtimeEvent<AssistantEvent>('assistant', (e) => {
    if (e.type === 'done') conversations.reload();
    if (e.conversationId !== activeIdRef.current) return;
    const result = applyEvent(messagesRef.current, e);
    if (result.messages !== messagesRef.current) update(() => result.messages);
    if (result.resync !== null) resync(result.resync);
  });

  const pendingIds = messages
    .filter(inFlight)
    .map((m) => m.id)
    .join(',');

  useEffect(() => {
    if (!pendingIds) return;
    const ids = pendingIds.split(',').map(Number);
    if (connected) {
      ids.forEach(resync);
      return;
    }
    const timer = setInterval(() => ids.forEach(resync), POLL_MS);
    return () => clearInterval(timer);
  }, [connected, pendingIds, resync]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const busy = sending || pendingIds !== '';

  async function ask(text: string) {
    const q = text.trim();
    if (!q || busy) return;
    setNotice(null);
    setSending(true);
    setQuestion('');
    stickToBottom.current = true;
    try {
      const m = await api.assistant.ask({
        question: q,
        conversationId,
        equipmentId: conversationId ? null : ctxEquipmentId,
        workOrderId: conversationId ? null : ctxWorkOrderId,
      });
      activeIdRef.current = m.conversationId;
      update((current) => (conversationId ? [...current, m] : [m]));
      if (!conversationId) setParams({ c: String(m.conversationId) }, { replace: true });
      conversations.reload();
    } catch (e) {
      setQuestion(q);
      setNotice(friendly(e));
    } finally {
      setSending(false);
    }
  }

  function feedback(id: number, value: 'UP' | 'DOWN') {
    api.assistant
      .feedback(id, value)
      .then((m) => update((current) => mergeSnapshot(current, m)))
      .catch(() => setNotice("L'avis n'a pas pu être enregistré."));
  }

  function select(id: number) {
    if (id === conversationId) return;
    update(() => []);
    setConversation(null);
    setNotice(null);
    setHistoryOpen(false);
    setParams({ c: String(id) });
  }

  function startNew() {
    setNotice(null);
    setHistoryOpen(false);
    setParams(new URLSearchParams());
  }

  function remove(id: number) {
    api.assistant
      .deleteConversation(id)
      .then(() => {
        conversations.reload();
        if (id === conversationId) startNew();
      })
      .catch(() => setNotice("La conversation n'a pas pu être supprimée."));
  }

  function setEquipment(id: number | '') {
    setParams(id === '' ? new URLSearchParams() : { equipmentId: String(id) });
  }

  const s = status.data;
  const title = conversation?.title ?? 'Nouvelle conversation';
  const canChangeEquipment = !conversationId;
  const contextPanel = (
    <ContextPanel
      status={s}
      equipments={equipments.data}
      equipmentId={equipmentId}
      lockedEquipmentCode={conversation?.equipmentCode ?? null}
      lockedWorkOrderId={conversation?.workOrderId ?? null}
      canChangeEquipment={canChangeEquipment}
      causes={causes.data ?? []}
      onEquipmentChange={setEquipment}
    />
  );
  const historyPanel = (
    <ConversationList
      conversations={conversations.data}
      selected={conversationId}
      onSelect={select}
      onNew={startNew}
      onDelete={remove}
    />
  );

  const isEmptyHome = !conversationId && messages.length === 0 && !loadingConversation;

  return (
    <Box sx={{ flex: 1, minHeight: 0, height: '100%', display: 'flex', bgcolor: c.canvas, overflow: 'hidden' }}>
      {mid ? (
        <Box sx={{ width: HISTORY_W, flexShrink: 0, minHeight: 0, height: '100%', overflow: 'hidden' }}>{historyPanel}</Box>
      ) : (
        <Drawer
          open={historyOpen}
          onClose={() => setHistoryOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ [`& .MuiDrawer-paper`]: { width: HISTORY_W, border: 0 } }}
        >
          {historyPanel}
        </Drawer>
      )}

      <Box sx={{ flex: 1, minWidth: 0, minHeight: 0, height: '100%', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Box
          sx={{
            height: 48,
            px: { xs: 1.5, md: 2.5 },
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            borderBottom: `1px solid ${c.line}`,
            bgcolor: c.surface,
            flexShrink: 0,
          }}
        >
          {!mid && (
            <Button size="small" onClick={() => setHistoryOpen(true)}>
              Historique
            </Button>
          )}
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="body2" sx={{ fontWeight: 650 }} noWrap>
              {title}
            </Typography>
            <Typography variant="caption" color="text.secondary" noWrap component="div">
              {conversation?.equipmentCode
                ? `Contexte ${conversation.equipmentCode}${conversation.workOrderId ? ` · OT #${conversation.workOrderId}` : ''}`
                : conversation
                  ? `Conversation générale${s?.chatModel ? ` · ${s.chatModel}` : ''}`
                  : s?.ollamaReachable
                    ? `${s.chatModel} · corpus AtlasDC`
                    : 'Assistant AtlasMaint'}
            </Typography>
          </Box>
          {!wide && (
            <Tooltip title="Contexte et moteur">
              <IconButton aria-label="Ouvrir le panneau contexte" onClick={() => setContextOpen(true)}>
                <PanelRight size={18} strokeWidth={1.75} />
              </IconButton>
            </Tooltip>
          )}
        </Box>

        {s && !s.ollamaReachable && (
          <Alert severity="info" sx={{ mx: 2, mt: 1.5, flexShrink: 0 }}>
            Le moteur IA est momentanément injoignable : seules les réponses déjà connues peuvent être
            servies.
          </Alert>
        )}

        <Box
          ref={scrollRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
          }}
          sx={{
            flex: 1,
            minHeight: 0,
            overflowY: isEmptyHome ? 'hidden' : 'auto',
            px: { xs: 1.5, md: 2.5 },
            py: isEmptyHome ? 1.5 : 2,
            display: isEmptyHome ? 'flex' : 'block',
          }}
        >
          <Box
            sx={{
              maxWidth: 860,
              mx: 'auto',
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 2.5,
              ...(isEmptyHome ? { flex: 1, minHeight: 0 } : {}),
            }}
          >
            {loadingConversation && messages.length === 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                <CircularProgress size={22} />
              </Box>
            )}

            {isEmptyHome && (
              <EmptyState
                suggestions={suggestions.data ?? []}
                busy={busy}
                onAsk={ask}
                engine={s?.chatModel}
              />
            )}

            {messages.map((m) => (
              <MessageView
                key={m.id}
                message={m}
                retryDisabled={busy}
                onRetry={ask}
                onFeedback={(v) => feedback(m.id, v)}
              />
            ))}
          </Box>
        </Box>

        <Box
          sx={{
            flexShrink: 0,
            borderTop: `1px solid ${c.line}`,
            bgcolor: c.surface,
            px: { xs: 1.5, md: 2.5 },
            py: 1.25,
          }}
        >
          <Box sx={{ maxWidth: 860, mx: 'auto' }}>
            {notice && (
              <Alert severity="info" onClose={() => setNotice(null)} sx={{ mb: 1 }}>
                {notice}
              </Alert>
            )}
            <Box
              component="form"
              onSubmit={(e) => {
                e.preventDefault();
                ask(question);
              }}
              sx={{
                display: 'flex',
                alignItems: 'flex-end',
                gap: 1,
                p: 0.6,
                pl: 1.25,
                border: `1px solid ${c.line}`,
                borderRadius: 3,
                bgcolor: c.canvas,
                '&:focus-within': { borderColor: c.petrol },
              }}
            >
              <TextField
                fullWidth
                multiline
                maxRows={4}
                variant="standard"
                placeholder={
                  busy
                    ? 'Réponse en cours… vous pouvez changer de page.'
                    : 'Posez une question technique AtlasDC…'
                }
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    ask(question);
                  }
                }}
                slotProps={{
                  input: { disableUnderline: true },
                  htmlInput: { maxLength: 2000, 'aria-label': 'Question' },
                }}
                sx={{ py: 0.5 }}
              />
              <IconButton
                type="submit"
                aria-label="Envoyer"
                disabled={busy || !question.trim()}
                sx={{
                  bgcolor: c.petrol,
                  color: '#fff',
                  width: 34,
                  height: 34,
                  borderRadius: 2,
                  '&:hover': { bgcolor: c.petrolDeep },
                  '&.Mui-disabled': { bgcolor: c.line, color: c.faint },
                }}
              >
                <ArrowUp size={17} strokeWidth={2.25} />
              </IconButton>
            </Box>
          </Box>
        </Box>
      </Box>

      {wide ? (
        <Box sx={{ width: CONTEXT_W, flexShrink: 0, minHeight: 0, height: '100%', overflow: 'hidden' }}>{contextPanel}</Box>
      ) : (
        <Drawer
          anchor="right"
          open={contextOpen}
          onClose={() => setContextOpen(false)}
          ModalProps={{ keepMounted: true }}
          sx={{ [`& .MuiDrawer-paper`]: { width: Math.min(CONTEXT_W, 360), border: 0 } }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 1.5, py: 1, borderBottom: `1px solid ${c.line}` }}>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Contexte
            </Typography>
            <IconButton aria-label="Fermer" onClick={() => setContextOpen(false)}>
              <X size={18} strokeWidth={1.75} />
            </IconButton>
          </Box>
          {contextPanel}
        </Drawer>
      )}
    </Box>
  );
}

function EmptyState({
  suggestions,
  busy,
  onAsk,
  engine,
}: {
  suggestions: string[];
  busy: boolean;
  onAsk: (q: string) => void;
  engine?: string;
}) {
  return (
    <Box
      sx={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        gap: 1.5,
      }}
    >
      <Box
        sx={{
          width: 48,
          height: 48,
          borderRadius: '50%',
          bgcolor: c.graphite,
          display: 'grid',
          placeItems: 'center',
          boxShadow: `0 0 0 6px ${c.petrolTint}`,
          flexShrink: 0,
        }}
      >
        <Mark size={22} />
      </Box>
      <Box sx={{ flexShrink: 0 }}>
        <Typography sx={{ fontSize: '1.25rem', fontWeight: 650, fontStretch: '90%', letterSpacing: '-0.02em' }}>
          Assistant AtlasMaint
        </Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 400, lineHeight: 1.45, mx: 'auto' }}>
          Procédures, patrimoine ou état du site. Les réponses documentées citent leurs sources
          {engine ? ` · ${engine}` : ''}.
        </Typography>
      </Box>

      {suggestions.length > 0 && (
        <Box
          sx={{
            mt: 0.5,
            width: '100%',
            minHeight: 0,
            display: 'grid',
            gap: 1,
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            gridTemplateRows: 'auto',
            alignContent: 'start',
          }}
        >
          {suggestions.slice(0, 4).map((sug) => (
            <Box
              key={sug}
              component="button"
              type="button"
              disabled={busy}
              onClick={() => onAsk(sug)}
              sx={{
                all: 'unset',
                boxSizing: 'border-box',
                cursor: busy ? 'default' : 'pointer',
                textAlign: 'left',
                px: 1.5,
                py: 1.1,
                borderRadius: 1.5,
                border: `1px solid ${c.line}`,
                bgcolor: c.surface,
                color: c.ink,
                transition: 'border-color 120ms, background-color 120ms',
                '&:hover:not(:disabled)': { borderColor: c.petrol, bgcolor: c.hover },
                '&:disabled': { opacity: 0.6 },
              }}
            >
              <Typography
                variant="body2"
                sx={{
                  fontWeight: 500,
                  lineHeight: 1.35,
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {sug}
              </Typography>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}

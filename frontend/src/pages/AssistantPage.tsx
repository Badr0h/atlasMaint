import { Alert, Box, Button, Chip, CircularProgress, MenuItem, Paper, Stack, TextField, Tooltip, Typography } from '@mui/material';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useApi, useLoad } from '../api/hooks';
import type { AssistantEvent, ChatMessage, Conversation } from '../api/types';
import { Mono, PageHeader } from '../components/ui';
import { useRealtime, useRealtimeEvent } from '../realtime/realtime';
import { ConversationList } from './assistant/ConversationList';
import { applyEvent, inFlight, mergeAll, mergeSnapshot } from './assistant/messages';
import { MessageView } from './assistant/MessageView';

const POLL_MS = 3000;

const toId = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : null);

function friendly(e: unknown) {
  if (e instanceof ApiError && (e.code === 'ASSISTANT_BUSY' || e.status === 400)) return e.message;
  return "La question n'a pas pu être envoyée. Vérifiez la connexion puis réessayez.";
}

export function AssistantPage() {
  const api = useApi();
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

  const pendingIds = messages.filter(inFlight).map((m) => m.id).join(',');

  // À la (re)connexion SSE, des deltas ont pu être manqués : on resynchronise ; sans SSE, on interroge.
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
    setParams({ c: String(id) });
  }

  function startNew() {
    setNotice(null);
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
  const ctxEquipment = equipments.data?.find((e) => e.id === ctxEquipmentId);
  const contextLabel = conversation
    ? conversation.equipmentCode
      ? `Contexte · ${conversation.equipmentCode}${conversation.workOrderId ? ` · OT #${conversation.workOrderId}` : ''}`
      : 'Conversation générale'
    : null;

  return (
    <Stack spacing={2.5}>
      <PageHeader
        title="Assistant IA"
        subtitle="Réponses tirées de la documentation AtlasDC, avec citation des sources. Si l'information n'y figure pas, l'assistant le dit au lieu d'inventer."
      />

      {s && !s.ollamaReachable && (
        <Alert severity="info">
          Le moteur IA est momentanément injoignable : seules les réponses déjà connues peuvent être servies.
        </Alert>
      )}

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '260px 1fr' }, alignItems: 'start' }}>
        <Stack spacing={2}>
          <ConversationList
            conversations={conversations.data}
            selected={conversationId}
            onSelect={select}
            onNew={startNew}
            onDelete={remove}
          />
          {s && (
            <Paper sx={{ p: 1.5 }}>
              <Typography variant="overline" color="text.secondary">
                Moteur
              </Typography>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'auto 1fr', columnGap: 1.5, rowGap: 0.25 }}>
                <Small label="État" value={s.ollamaReachable ? 'opérationnel' : 'injoignable'} />
                <Small label="LLM" value={s.chatModel} />
                <Small label="Embeddings" value={s.embeddingModel} />
                <Small label="Corpus" value={`${s.documents} docs · ${s.chunks} segments`} />
              </Box>
            </Paper>
          )}
        </Stack>

        <Paper sx={{ display: 'flex', flexDirection: 'column', height: { md: 'calc(100vh - 230px)' }, minHeight: 480 }}>
          <Box sx={{ px: 2.5, py: 1.25, borderBottom: '1px solid', borderColor: 'divider' }}>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', minHeight: 40 }}>
              <Typography variant="body2" sx={{ fontWeight: 600, flex: 1 }} noWrap>
                {conversation?.title ?? 'Nouvelle conversation'}
              </Typography>
              {contextLabel ? (
                <Typography className="mono" variant="caption" color="text.secondary">
                  {contextLabel}
                </Typography>
              ) : (
                <Tooltip title="L'équipement oriente la recherche vers sa documentation constructeur">
                  <TextField
                    select
                    size="small"
                    label="Équipement"
                    value={ctxEquipmentId ?? ''}
                    onChange={(e) => setEquipment(e.target.value === '' ? '' : Number(e.target.value))}
                    sx={{ width: 240 }}
                  >
                    <MenuItem value="">Aucun (question générale)</MenuItem>
                    {(equipments.data ?? []).map((e) => (
                      <MenuItem key={e.id} value={e.id}>
                        {e.code} · {e.modelLabel}
                      </MenuItem>
                    ))}
                  </TextField>
                </Tooltip>
              )}
            </Box>
            {(causes.data ?? []).length > 0 && (
              <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', alignItems: 'center', mt: 1 }}>
                <Typography variant="caption" color="text.secondary">
                  Causes fréquentes{ctxEquipment ? ` (${ctxEquipment.modelLabel})` : ''} :
                </Typography>
                {causes.data?.slice(0, 4).map((c) => (
                  <Tooltip key={c.failureCode} title={`${c.failureCode} · ${c.occurrences} occurrence(s) sur les interventions clôturées`}>
                    <Chip size="small" variant="outlined" label={`${c.label} · ${Math.round(c.share)} %`} />
                  </Tooltip>
                ))}
              </Box>
            )}
          </Box>

          <Box
            ref={scrollRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
            }}
            sx={{ flex: 1, overflowY: 'auto', p: 2.5, display: 'flex', flexDirection: 'column', gap: 1.5 }}
          >
            {loadingConversation && messages.length === 0 && (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress size={22} />
              </Box>
            )}
            {!conversationId && messages.length === 0 && (
              <Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                  Questions fréquentes (réponse immédiate) :
                </Typography>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, alignItems: 'flex-start' }}>
                  {(suggestions.data ?? []).map((sug) => (
                    <Button key={sug} size="small" variant="outlined" onClick={() => ask(sug)} disabled={busy} sx={{ textAlign: 'left' }}>
                      {sug}
                    </Button>
                  ))}
                </Box>
              </Box>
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

          <Box
            component="form"
            onSubmit={(e) => {
              e.preventDefault();
              ask(question);
            }}
            sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider' }}
          >
            {notice && (
              <Alert severity="info" onClose={() => setNotice(null)} sx={{ mb: 1.5 }}>
                {notice}
              </Alert>
            )}
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
              <TextField
                fullWidth
                multiline
                maxRows={6}
                size="small"
                placeholder={busy ? 'Réponse en cours… vous pouvez changer de page, elle continuera.' : 'Posez une question technique… (Entrée pour envoyer)'}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    ask(question);
                  }
                }}
                slotProps={{ htmlInput: { maxLength: 2000, 'aria-label': 'Question' } }}
              />
              <Button type="submit" variant="contained" disabled={busy || !question.trim()}>
                Envoyer
              </Button>
            </Box>
          </Box>
        </Paper>
      </Box>
    </Stack>
  );
}

function Small({ label, value }: { label: string; value: string }) {
  return (
    <>
      <Typography variant="caption" color="text.secondary">
        {label}
      </Typography>
      <Mono>{value}</Mono>
    </>
  );
}

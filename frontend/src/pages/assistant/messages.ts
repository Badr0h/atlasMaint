import type { AssistantEvent, ChatMessage } from '../../api/types';

export const inFlight = (m: ChatMessage) => m.status === 'PENDING' || m.status === 'RUNNING';

export type Applied = { messages: ChatMessage[]; resync: number | null };

/**
 * Applique un événement temps réel à la liste. Les deltas portent leur position :
 * un recouvrement (déjà reçu via l'instantané) est ignoré, un trou demande une resynchronisation.
 */
export function applyEvent(messages: ChatMessage[], e: AssistantEvent): Applied {
  const index = messages.findIndex((m) => m.id === e.messageId);
  if (index < 0) return { messages, resync: null };
  const current = messages[index];
  let next: ChatMessage = current;
  let resync: number | null = null;

  if (e.type === 'done' && e.message) {
    next = e.message;
  } else if (e.type === 'stage' && inFlight(current)) {
    next = { ...current, status: 'RUNNING', stage: e.stage };
  } else if (e.type === 'delta' && inFlight(current) && e.text) {
    const partial = current.partial ?? '';
    const offset = e.offset ?? partial.length;
    if (offset > partial.length) resync = current.id;
    else if (offset + e.text.length > partial.length) {
      next = { ...current, status: 'RUNNING', stage: 'GENERATING', partial: partial.slice(0, offset) + e.text };
    }
  }
  if (next === current) return { messages, resync };
  const copy = messages.slice();
  copy[index] = next;
  return { messages: copy, resync };
}

/** Garde la version la plus avancée d'un message : un instantané HTTP peut être plus ancien que le flux SSE. */
function freshest(local: ChatMessage, snapshot: ChatMessage): ChatMessage {
  if (!inFlight(snapshot)) return snapshot;
  if (!inFlight(local)) return local;
  return (local.partial ?? '').length > (snapshot.partial ?? '').length ? { ...snapshot, partial: local.partial, stage: local.stage } : snapshot;
}

export function mergeSnapshot(messages: ChatMessage[], snapshot: ChatMessage) {
  return messages.map((m) => (m.id === snapshot.id ? freshest(m, snapshot) : m));
}

export function mergeAll(local: ChatMessage[], snapshots: ChatMessage[]) {
  const byId = new Map(local.map((m) => [m.id, m]));
  return snapshots.map((s) => {
    const m = byId.get(s.id);
    return m ? freshest(m, s) : s;
  });
}

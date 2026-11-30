import { createContext, useContext, useEffect, useRef } from 'react';
import { API_BASE, UNAUTHORIZED_EVENT } from '../api/client';

export type RealtimeEvent = 'notification' | 'assistant';
type Handler = (data: unknown) => void;

export type Realtime = {
  connected: boolean;
  subscribe: (event: RealtimeEvent, handler: Handler) => () => void;
};

export const RealtimeContext = createContext<Realtime | null>(null);

export function useRealtime(): Realtime {
  const ctx = useContext(RealtimeContext);
  if (!ctx) throw new Error('useRealtime doit être utilisé dans RealtimeProvider');
  return ctx;
}

/** Abonnement à un type d'événement ; le gestionnaire le plus récent est toujours appelé. */
export function useRealtimeEvent<T>(event: RealtimeEvent, handler: (data: T) => void) {
  const { subscribe } = useRealtime();
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => subscribe(event, (data) => ref.current(data as T)), [event, subscribe]);
}

/**
 * Lit le flux SSE avec fetch (le jeton part dans l'en-tête Authorization, jamais dans l'URL)
 * et se reconnecte avec un délai croissant tant que `signal` n'est pas annulé.
 */
export async function runEventStream(
  token: string,
  signal: AbortSignal,
  onEvent: (event: string, data: unknown) => void,
  onStatus: (connected: boolean) => void,
) {
  let delay = 1000;
  while (!signal.aborted) {
    try {
      const response = await fetch(`${API_BASE}/api/stream`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
        signal,
      });
      if (response.status === 401) {
        window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
        return;
      }
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);
      onStatus(true);
      delay = 1000;
      await readFrames(response.body, onEvent);
    } catch {
      if (signal.aborted) return;
    }
    onStatus(false);
    await sleep(delay, signal);
    delay = Math.min(delay * 2, 15000);
  }
}

async function readFrames(body: ReadableStream<Uint8Array>, onEvent: (event: string, data: unknown) => void) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');
    let end: number;
    while ((end = buffer.indexOf('\n\n')) >= 0) {
      const frame = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      let event = 'message';
      const data: string[] = [];
      for (const line of frame.split('\n')) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
      }
      if (data.length === 0) continue;
      try {
        onEvent(event, JSON.parse(data.join('\n')));
      } catch {
        /* trame non JSON : ignorée */
      }
    }
  }
}

function sleep(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const id = setTimeout(resolve, ms);
    signal.addEventListener('abort', () => {
      clearTimeout(id);
      resolve();
    });
  });
}

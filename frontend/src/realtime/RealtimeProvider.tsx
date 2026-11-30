import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '../auth/AuthContext';
import { RealtimeContext, runEventStream, type RealtimeEvent } from './realtime';

type Handler = (data: unknown) => void;

/** Une seule connexion SSE par onglet, partagée par tous les composants abonnés. */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const token = user?.token ?? null;
  const [connected, setConnected] = useState(false);
  const handlers = useRef(new Map<RealtimeEvent, Set<Handler>>());

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    runEventStream(
      token,
      controller.signal,
      (event, data) => handlers.current.get(event as RealtimeEvent)?.forEach((h) => h(data)),
      setConnected,
    );
    return () => {
      controller.abort();
      setConnected(false);
    };
  }, [token]);

  const subscribe = useCallback((event: RealtimeEvent, handler: Handler) => {
    const set = handlers.current.get(event) ?? new Set<Handler>();
    set.add(handler);
    handlers.current.set(event, set);
    return () => {
      set.delete(handler);
    };
  }, []);

  const value = useMemo(() => ({ connected, subscribe }), [connected, subscribe]);
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

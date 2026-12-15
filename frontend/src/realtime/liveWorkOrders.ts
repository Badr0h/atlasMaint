import type { Notification } from '../api/types';
import { useRealtimeEvent } from './realtime';

const LIVE = new Set(['WO_ASSIGNED', 'WO_STARTED', 'WO_CLOSED', 'WO_CANCELLED']);

/** Recharge les listes dès qu'un autre poste affecte, démarre, clôture ou annule un OT. */
export function useWorkOrderEvents(onChange: (notification: Notification) => void) {
  useRealtimeEvent<Notification>('notification', (n) => {
    if (LIVE.has(n.kind)) onChange(n);
  });
}

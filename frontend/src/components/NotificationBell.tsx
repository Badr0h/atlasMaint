import { Bell } from 'lucide-react';
import {
  Alert,
  Badge,
  Box,
  Button,
  IconButton,
  Popover,
  Snackbar,
  Tooltip,
  Typography,
} from '@mui/material';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApi } from '../api/hooks';
import type { Notification } from '../api/types';
import { useRealtimeEvent } from '../realtime/realtime';
import { c } from '../tokens';
import { fmt, label, NOTIFICATION_LABELS } from './ui';

const TONE: Record<string, 'error' | 'warning' | 'info' | 'success'> = {
  REDUNDANCY_ROUGE: 'error',
  GUARD_ROUGE: 'error',
  REDUNDANCY_ORANGE: 'warning',
  GUARD_ORANGE: 'warning',
  STOCK_LOW: 'warning',
  PLANNING_CONFLICT: 'warning',
  REDUNDANCY_VERT: 'success',
};

const DOT: Record<string, string> = { error: c.crit, warning: c.warn, info: c.petrol, success: c.ok };

export function NotificationBell() {
  const api = useApi();
  const navigate = useNavigate();
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [toast, setToast] = useState<Notification | null>(null);
  const [toastOpen, setToastOpen] = useState(false);

  const refresh = useCallback(() => {
    api.notifications
      .inbox()
      .then((inbox) => {
        setItems(inbox.items);
        setUnread(inbox.unread);
      })
      .catch(() => {
        /* la cloche reste sur son dernier état ; le flux SSE la remettra à jour */
      });
  }, [api]);

  useEffect(refresh, [refresh]);

  useRealtimeEvent<Notification>('notification', (n) => {
    setItems((list) => [n, ...list.filter((x) => x.id !== n.id)].slice(0, 50));
    setUnread((u) => u + 1);
    setToast(n);
    setToastOpen(true);
  });

  async function open(n: Notification) {
    setAnchor(null);
    setToastOpen(false);
    if (!n.read) {
      setItems((list) => list.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
      api.notifications.read(n.id).catch(refresh);
    }
    if (n.link) navigate(n.link);
  }

  async function readAll() {
    setItems((list) => list.map((x) => ({ ...x, read: true })));
    setUnread(0);
    api.notifications.readAll().catch(refresh);
  }

  return (
    <>
      <Tooltip title="Notifications">
        <IconButton
          aria-label={unread ? `${unread} notification(s) non lue(s)` : 'Notifications'}
          onClick={(e) => setAnchor(e.currentTarget)}
          sx={{ color: c.ink }}
        >
          <Badge badgeContent={unread} color="error" max={99} sx={{ '& .MuiBadge-badge': { fontSize: '0.68rem', height: 17, minWidth: 17 } }}>
            <Bell size={19} strokeWidth={1.75} />
          </Badge>
        </IconButton>
      </Tooltip>

      <Popover
        open={Boolean(anchor)}
        anchorEl={anchor}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 400, maxWidth: 'calc(100vw - 24px)' } } }}
      >
        <Box sx={{ px: 2, py: 1.25, display: 'flex', alignItems: 'center', borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography sx={{ fontWeight: 600, flex: 1 }}>
            Notifications
            {unread > 0 && (
              <Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>
                {unread} non lue(s)
              </Typography>
            )}
          </Typography>
          <Button size="small" onClick={readAll} disabled={unread === 0}>
            Tout marquer comme lu
          </Button>
        </Box>
        <Box sx={{ maxHeight: 440, overflowY: 'auto' }}>
          {items.length === 0 && (
            <Typography variant="body2" color="text.secondary" sx={{ p: 2.5 }}>
              Aucune notification.
            </Typography>
          )}
          {items.map((n, i) => (
            <Box
              key={n.id}
              component="button"
              type="button"
              onClick={() => open(n)}
              sx={{
                all: 'unset',
                boxSizing: 'border-box',
                width: '100%',
                display: 'flex',
                gap: 1.25,
                px: 2,
                py: 1.25,
                cursor: 'pointer',
                borderTop: i ? '1px solid' : 'none',
                borderColor: 'divider',
                bgcolor: n.read ? 'transparent' : c.subtle,
                '&:hover, &:focus-visible': { bgcolor: c.petrolTint },
              }}
            >
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  mt: 0.8,
                  flexShrink: 0,
                  borderRadius: '50%',
                  bgcolor: n.read ? 'transparent' : DOT[TONE[n.kind] ?? 'info'],
                }}
              />
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ display: 'flex', gap: 1, alignItems: 'baseline' }}>
                  <Typography variant="caption" sx={{ fontWeight: 600, flex: 1 }} noWrap>
                    {label(NOTIFICATION_LABELS, n.kind)}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" title={fmt.dateTime(n.createdAt)} sx={{ flexShrink: 0 }}>
                    {fmt.relative(n.createdAt)}
                  </Typography>
                </Box>
                <Typography variant="body2" sx={{ color: n.read ? 'text.secondary' : 'text.primary' }}>
                  {n.message}
                </Typography>
                {n.link && (
                  <Typography variant="caption" color="primary">
                    Voir le détail
                  </Typography>
                )}
              </Box>
            </Box>
          ))}
        </Box>
      </Popover>

      <Snackbar
        open={toastOpen}
        autoHideDuration={6000}
        onClose={(_, reason) => reason !== 'clickaway' && setToastOpen(false)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        {toast ? (
          <Alert
            severity={TONE[toast.kind] ?? 'info'}
            variant="filled"
            onClose={() => setToastOpen(false)}
            action={
              toast.link ? (
                <Button color="inherit" size="small" onClick={() => open(toast)}>
                  Ouvrir
                </Button>
              ) : undefined
            }
            sx={{ maxWidth: 420 }}
          >
            <strong>{label(NOTIFICATION_LABELS, toast.kind)}</strong>
            <Box component="span" sx={{ display: 'block' }}>
              {toast.message}
            </Box>
          </Alert>
        ) : (
          <span />
        )}
      </Snackbar>
    </>
  );
}

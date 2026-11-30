import {
  Box,
  Button,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  Tooltip,
  Typography,
} from '@mui/material';
import { Suspense } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { DASHBOARD_ROLES, FIELD_ROLES, MANAGE_ROLES } from '../auth/ProtectedRoute';
import { AssistantActivity } from '../components/AssistantActivity';
import { NotificationBell } from '../components/NotificationBell';
import { LoadState } from '../components/ui';
import { useRealtime } from '../realtime/realtime';
import { RealtimeProvider } from '../realtime/RealtimeProvider';

const DRAWER_WIDTH = 232;

type NavItem = {
  label: string;
  to: string;
  roles?: string[];
};

const NAV_ITEMS: NavItem[] = [
  { label: 'Accueil', to: '/' },
  { label: 'Patrimoine', to: '/patrimoine', roles: FIELD_ROLES },
  { label: 'Ordres de travail', to: '/ordres', roles: FIELD_ROLES },
  { label: 'Préventif', to: '/preventif', roles: FIELD_ROLES },
  { label: 'Pièces de rechange', to: '/stock', roles: FIELD_ROLES },
  { label: 'Assistant IA', to: '/assistant', roles: FIELD_ROLES },
  { label: 'Tableaux de bord', to: '/dashboards', roles: DASHBOARD_ROLES },
  { label: "Journal d'audit", to: '/audit', roles: MANAGE_ROLES },
  { label: 'Administration', to: '/admin', roles: ['ADMIN'] },
];

const ROLE_LABELS: Record<string, string> = {
  TECHNICIAN: 'Technicien',
  MAINTENANCE_MANAGER: 'Responsable maintenance',
  ADMIN: 'Administrateur',
  DIRECTION: 'Direction',
};

export function AppShell() {
  return (
    <RealtimeProvider>
      <Shell />
    </RealtimeProvider>
  );
}

function ConnectionDot() {
  const { connected } = useRealtime();
  return (
    <Tooltip title={connected ? 'Temps réel connecté' : 'Connexion temps réel en cours…'}>
      <Box
        role="status"
        aria-label={connected ? 'Temps réel connecté' : 'Temps réel déconnecté'}
        sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: connected ? '#1F7A4C' : '#B86E00', mx: 1 }}
      />
    </Tooltip>
  );
}

function Shell() {
  const { user, logout, hasAnyRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || hasAnyRole(...item.roles),
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Drawer
        variant="permanent"
        sx={{
          width: DRAWER_WIDTH,
          [`& .MuiDrawer-paper`]: {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
            borderRight: '1px solid #D7E0EA',
            background: 'linear-gradient(180deg, #102A43 0%, #0D2137 100%)',
            color: '#E8EEF4',
          },
        }}
      >
        <Box sx={{ px: 2.5, pt: 3, pb: 2 }}>
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: '1.35rem',
              letterSpacing: '-0.03em',
              color: '#fff',
              lineHeight: 1.1,
            }}
          >
            AtlasMaint
          </Typography>
          <Typography sx={{ mt: 0.75, fontSize: '0.78rem', color: '#9BB0C4' }}>
            GMAO data center · AtlasDC
          </Typography>
        </Box>
        <List sx={{ px: 1 }}>
          {visibleItems.map((item) => {
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <ListItemButton
                key={item.to}
                component={NavLink}
                to={item.to}
                selected={active}
                sx={{
                  borderRadius: 1,
                  mb: 0.4,
                  color: active ? '#fff' : '#B7C7D6',
                  bgcolor: active ? 'rgba(21,101,168,0.45)' : 'transparent',
                  borderLeft: active ? '3px solid #5BA3D9' : '3px solid transparent',
                  '&.Mui-selected:hover': { bgcolor: 'rgba(21,101,168,0.55)' },
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.06)' },
                }}
              >
                <ListItemText
                  primary={
                    <Typography sx={{ fontSize: '0.92rem', fontWeight: active ? 600 : 500 }}>
                      {item.label}
                    </Typography>
                  }
                />
              </ListItemButton>
            );
          })}
        </List>
        <Box sx={{ mt: 'auto', p: 2, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <Typography className="mono" sx={{ fontSize: '0.72rem', color: '#8FA3B6' }}>
            {user?.roles.map((r) => ROLE_LABELS[r] ?? r).join(' · ')}
          </Typography>
          <Typography sx={{ fontSize: '0.85rem', color: '#E8EEF4', mt: 0.5 }}>
            {user?.fullName}
          </Typography>
          <Button
            fullWidth
            size="small"
            sx={{ mt: 1.5, color: '#D7E0EA', borderColor: 'rgba(255,255,255,0.2)' }}
            variant="outlined"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            Déconnexion
          </Button>
        </Box>
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, minWidth: 0 }}>
        <Box
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 1,
            px: { xs: 2, md: 3.5 },
            py: 0.75,
            bgcolor: 'rgba(244,247,250,0.92)',
            backdropFilter: 'blur(6px)',
            borderBottom: '1px solid #E3E9F0',
          }}
        >
          <AssistantActivity />
          <ConnectionDot />
          <NotificationBell />
        </Box>
        <Box sx={{ maxWidth: 1180, mx: 'auto', p: { xs: 2, md: 3.5 } }}>
          <Suspense fallback={<LoadState loading error={null} />}>
            <Outlet />
          </Suspense>
        </Box>
      </Box>
    </Box>
  );
}

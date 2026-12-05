import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import EventRepeatOutlinedIcon from '@mui/icons-material/EventRepeatOutlined';
import HistoryOutlinedIcon from '@mui/icons-material/HistoryOutlined';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import MemoryOutlinedIcon from '@mui/icons-material/MemoryOutlined';
import SupportAgentOutlinedIcon from '@mui/icons-material/SupportAgentOutlined';
import {
  Box,
  Button,
  Drawer,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Tooltip,
  Typography,
} from '@mui/material';
import { Suspense, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { DASHBOARD_ROLES, FIELD_ROLES, MANAGE_ROLES } from '../auth/ProtectedRoute';
import { AssistantActivity } from '../components/AssistantActivity';
import { NotificationBell } from '../components/NotificationBell';
import { RedundancyRail } from '../components/RedundancyRail';
import { LoadState } from '../components/ui';
import { useRealtime } from '../realtime/realtime';
import { RealtimeProvider } from '../realtime/RealtimeProvider';

const DRAWER_WIDTH = 248;

type NavItem = {
  label: string;
  to: string;
  icon: ReactNode;
  roles?: string[];
};

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Exploitation',
    items: [
      { label: 'Accueil', to: '/', icon: <HomeOutlinedIcon fontSize="small" /> },
      { label: 'Patrimoine', to: '/patrimoine', icon: <MemoryOutlinedIcon fontSize="small" />, roles: FIELD_ROLES },
      { label: 'Ordres de travail', to: '/ordres', icon: <AssignmentOutlinedIcon fontSize="small" />, roles: FIELD_ROLES },
      { label: 'Préventif', to: '/preventif', icon: <EventRepeatOutlinedIcon fontSize="small" />, roles: FIELD_ROLES },
      { label: 'Pièces', to: '/stock', icon: <Inventory2OutlinedIcon fontSize="small" />, roles: FIELD_ROLES },
    ],
  },
  {
    label: 'Savoir',
    items: [{ label: 'Assistant', to: '/assistant', icon: <SupportAgentOutlinedIcon fontSize="small" />, roles: FIELD_ROLES }],
  },
  {
    label: 'Pilotage',
    items: [
      { label: 'Tableaux de bord', to: '/dashboards', icon: <InsightsOutlinedIcon fontSize="small" />, roles: DASHBOARD_ROLES },
      { label: "Journal d'audit", to: '/audit', icon: <HistoryOutlinedIcon fontSize="small" />, roles: MANAGE_ROLES },
    ],
  },
  {
    label: 'Administration',
    items: [{ label: 'Administration', to: '/admin', icon: <AdminPanelSettingsOutlinedIcon fontSize="small" />, roles: ['ADMIN'] }],
  },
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
        sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: connected ? '#1E8E5A' : '#C77700', mx: 1 }}
      />
    </Tooltip>
  );
}

function Shell() {
  const { user, logout, hasAnyRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.roles || hasAnyRole(...item.roles)),
  })).filter((group) => group.items.length > 0);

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
            background: 'linear-gradient(180deg, #27348B 0%, #1B245F 100%)',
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
          <Typography sx={{ mt: 0.75, fontSize: '0.78rem', color: '#C5D0EA' }}>
            AtlasDC, Casablanca
          </Typography>
        </Box>
        <Box sx={{ px: 1, overflowY: 'auto' }}>
          {groups.map((group) => (
            <Box key={group.label} sx={{ mb: 1.25 }}>
              <Typography sx={{ px: 1.5, pt: 1, pb: 0.25, fontSize: '0.72rem', color: '#A9B6D6' }}>
                {group.label}
              </Typography>
              <List disablePadding>
                {group.items.map((item) => {
                  const active = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
                  return (
                    <ListItemButton
                      key={item.to}
                      component={NavLink}
                      to={item.to}
                      selected={active}
                      sx={{
                        borderRadius: 1,
                        mb: 0.25,
                        py: 0.6,
                        color: active ? '#fff' : '#D5DCF0',
                        bgcolor: active ? 'rgba(22,155,196,0.28)' : 'transparent',
                        '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' },
                        '&.Mui-selected:hover': { bgcolor: 'rgba(22,155,196,0.36)' },
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 32, color: 'inherit' }}>{item.icon}</ListItemIcon>
                      <ListItemText
                        primary={
                          <Typography sx={{ fontSize: '0.9rem', fontWeight: active ? 600 : 500 }}>{item.label}</Typography>
                        }
                      />
                    </ListItemButton>
                  );
                })}
              </List>
            </Box>
          ))}
        </Box>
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
          <RedundancyRail />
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

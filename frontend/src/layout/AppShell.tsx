import {
  Box,
  ButtonBase,
  Drawer,
  IconButton,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import {
  BookOpenText,
  CalendarClock,
  ClipboardList,
  Gauge,
  History,
  House,
  LogOut,
  Menu,
  Moon,
  Package,
  Server,
  ShieldCheck,
  Sun,
  type LucideIcon,
} from 'lucide-react';
import { Suspense, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { DASHBOARD_ROLES, FIELD_ROLES, MANAGE_ROLES } from '../auth/ProtectedRoute';
import { AssistantActivity } from '../components/AssistantActivity';
import { NotificationBell } from '../components/NotificationBell';
import { RedundancyRail } from '../components/RedundancyRail';
import { LoadState } from '../components/ui';
import { useRealtime } from '../realtime/realtime';
import { RealtimeProvider } from '../realtime/RealtimeProvider';
import { useThemeMode } from '../theme/ThemeModeContext';
import { c } from '../tokens';

const DRAWER_WIDTH = 232;

type NavItem = {
  label: string;
  to: string;
  icon: LucideIcon;
  roles?: string[];
};

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Exploitation',
    items: [
      { label: 'Accueil', to: '/', icon: House },
      { label: 'Patrimoine', to: '/patrimoine', icon: Server, roles: FIELD_ROLES },
      { label: 'Ordres de travail', to: '/ordres', icon: ClipboardList, roles: FIELD_ROLES },
      { label: 'Préventif', to: '/preventif', icon: CalendarClock, roles: FIELD_ROLES },
      { label: 'Pièces', to: '/stock', icon: Package, roles: FIELD_ROLES },
    ],
  },
  {
    label: 'Savoir',
    items: [{ label: 'Assistant', to: '/assistant', icon: BookOpenText, roles: FIELD_ROLES }],
  },
  {
    label: 'Pilotage',
    items: [
      { label: 'Tableaux de bord', to: '/dashboards', icon: Gauge, roles: DASHBOARD_ROLES },
      { label: "Journal d'audit", to: '/audit', icon: History, roles: MANAGE_ROLES },
    ],
  },
  {
    label: 'Administration',
    items: [{ label: 'Administration', to: '/admin', icon: ShieldCheck, roles: ['ADMIN'] }],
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
        sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: connected ? c.ok : c.warn, mx: 1, flexShrink: 0 }}
      />
    </Tooltip>
  );
}

function ThemeToggle() {
  const { mode, toggleMode } = useThemeMode();
  const dark = mode === 'dark';
  return (
    <Tooltip title={dark ? 'Passer en mode clair' : 'Passer en mode sombre'}>
      <IconButton
        aria-label={dark ? 'Passer en mode clair' : 'Passer en mode sombre'}
        size="small"
        onClick={() => void toggleMode()}
        sx={{ color: c.muted }}
      >
        {dark ? <Sun size={17} strokeWidth={1.75} /> : <Moon size={17} strokeWidth={1.75} />}
      </IconButton>
    </Tooltip>
  );
}

function Shell() {
  const theme = useTheme();
  const desktop = useMediaQuery(theme.breakpoints.up('md'));
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const fullBleed = location.pathname.startsWith('/assistant');

  const nav = <SideNav onNavigate={() => setMobileOpen(false)} />;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Drawer
        variant={desktop ? 'permanent' : 'temporary'}
        open={desktop || mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          width: { md: DRAWER_WIDTH },
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
            border: 0,
            borderRadius: 0,
            bgcolor: c.graphite,
            color: c.onDark,
          },
        }}
      >
        {nav}
      </Drawer>

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          minWidth: 0,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
          ...(fullBleed ? { height: '100vh', maxHeight: '100vh', overflow: 'hidden' } : {}),
        }}
      >
        <Box
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            display: 'flex',
            alignItems: 'center',
            gap: 1,
            height: 56,
            px: { xs: 1.5, md: 3 },
            bgcolor: c.surface,
            borderBottom: `1px solid ${c.line}`,
            flexShrink: 0,
          }}
        >
          {!desktop && (
            <IconButton aria-label="Ouvrir le menu" onClick={() => setMobileOpen(true)} edge="start">
              <Menu size={20} strokeWidth={1.75} />
            </IconButton>
          )}
          <RedundancyRail />
          <AssistantActivity />
          <ConnectionDot />
          <ThemeToggle />
          <NotificationBell />
        </Box>
        <Box
          sx={
            fullBleed
              ? { flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }
              : { maxWidth: 1320, mx: 'auto', width: '100%', px: { xs: 2, md: 4 }, py: { xs: 2.5, md: 4 } }
          }
        >
          <Suspense fallback={<LoadState loading error={null} />}>
            <Outlet />
          </Suspense>
        </Box>
      </Box>
    </Box>
  );
}

function SideNav({ onNavigate }: { onNavigate: () => void }) {
  const { user, logout, hasAnyRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !item.roles || hasAnyRole(...item.roles)),
  })).filter((group) => group.items.length > 0);

  return (
    <>
      <Box sx={{ px: 2.5, height: 56, display: 'flex', alignItems: 'center', gap: 1.25, borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
        <Mark />
        <Box sx={{ lineHeight: 1 }}>
          <Typography sx={{ fontWeight: 700, fontSize: '1rem', color: '#fff', fontStretch: '92%', lineHeight: 1.1 }}>AtlasMaint</Typography>
          <Typography sx={{ fontSize: '0.72rem', color: c.onDarkMuted, lineHeight: 1.3 }}>AtlasDC, Casablanca</Typography>
        </Box>
      </Box>

      <Box component="nav" aria-label="Navigation principale" sx={{ px: 1.25, py: 2, overflowY: 'auto', flex: 1 }}>
        {groups.map((group) => (
          <Box key={group.label} sx={{ mb: 2 }}>
            <Typography sx={{ px: 1.5, pb: 0.5, fontSize: '0.72rem', fontWeight: 500, color: c.onDarkFaint }}>{group.label}</Typography>
            {group.items.map((item) => {
              const active = item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
              const Icon = item.icon;
              return (
                <ButtonBase
                  key={item.to}
                  component={NavLink}
                  to={item.to}
                  onClick={onNavigate}
                  aria-current={active ? 'page' : undefined}
                  sx={{
                    position: 'relative',
                    width: '100%',
                    justifyContent: 'flex-start',
                    gap: 1.5,
                    px: 1.5,
                    py: 0.9,
                    borderRadius: 1,
                    fontSize: '0.875rem',
                    fontWeight: active ? 600 : 450,
                    color: active ? '#fff' : c.onDark,
                    bgcolor: active ? 'rgba(255,255,255,0.06)' : 'transparent',
                    '&::before': {
                      content: '""',
                      position: 'absolute',
                      left: -10,
                      top: 6,
                      bottom: 6,
                      width: 3,
                      borderRadius: 2,
                      bgcolor: active ? c.petrolBright : 'transparent',
                    },
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.05)', color: '#fff' },
                    '&:focus-visible': { outline: `2px solid ${c.petrolBright}`, outlineOffset: -2 },
                  }}
                >
                  <Icon size={18} strokeWidth={1.75} aria-hidden />
                  {item.label}
                </ButtonBase>
              );
            })}
          </Box>
        ))}
      </Box>

      <Box sx={{ p: 2, borderTop: '1px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', gap: 1.25 }}>
        <ButtonBase
          onClick={() => {
            onNavigate();
            navigate('/profil');
          }}
          aria-label="Ouvrir mon profil"
          sx={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 1.25,
            borderRadius: 1,
            px: 0.5,
            py: 0.25,
            textAlign: 'left',
            '&:hover': { bgcolor: 'rgba(255,255,255,0.05)' },
          }}
        >
          <Box
            aria-hidden
            sx={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              bgcolor: c.petrol,
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              fontSize: '0.78rem',
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            {initials(user?.fullName)}
          </Box>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography noWrap sx={{ fontSize: '0.85rem', color: '#fff', fontWeight: 500 }}>
              {user?.fullName}
            </Typography>
            <Typography noWrap sx={{ fontSize: '0.72rem', color: c.onDarkMuted }}>
              {user?.roles.map((r) => ROLE_LABELS[r] ?? r).join(', ')}
            </Typography>
          </Box>
        </ButtonBase>
        <Tooltip title="Se déconnecter">
          <IconButton
            aria-label="Se déconnecter"
            size="small"
            sx={{ color: c.onDarkMuted, '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.06)' } }}
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            <LogOut size={17} strokeWidth={1.75} />
          </IconButton>
        </Tooltip>
      </Box>
    </>
  );
}

function initials(name?: string) {
  if (!name) return '';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
}

/** Trois unités dont une de secours : le principe N+1 qui fonde l'outil. */
export function Mark({ size = 22 }: { size?: number }) {
  return (
    <Box component="svg" viewBox="0 0 22 22" sx={{ width: size, height: size, flexShrink: 0 }} aria-hidden>
      <rect x="1" y="3" width="5" height="16" rx="1" fill={c.petrolBright} />
      <rect x="8.5" y="3" width="5" height="16" rx="1" fill={c.petrolBright} />
      <rect x="16" y="3" width="5" height="16" rx="1" fill="none" stroke={c.petrolBright} strokeWidth="1.5" />
    </Box>
  );
}

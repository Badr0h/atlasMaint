import {
  AppBar,
  Box,
  Button,
  Chip,
  Container,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  Toolbar,
  Typography,
} from '@mui/material';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const DRAWER_WIDTH = 240;

type NavItem = {
  label: string;
  to: string;
  roles?: string[];
};

const NAV_ITEMS: NavItem[] = [
  { label: 'Accueil', to: '/' },
  { label: 'Patrimoine', to: '/patrimoine', roles: ['ADMIN', 'MAINTENANCE_MANAGER', 'TECHNICIAN'] },
  { label: 'Ordres de travail', to: '/ordres', roles: ['ADMIN', 'MAINTENANCE_MANAGER', 'TECHNICIAN'] },
  { label: 'Assistant IA', to: '/assistant', roles: ['ADMIN', 'MAINTENANCE_MANAGER', 'TECHNICIAN'] },
  { label: 'Dashboards', to: '/dashboards', roles: ['ADMIN', 'MAINTENANCE_MANAGER', 'DIRECTION'] },
  { label: 'Administration', to: '/admin', roles: ['ADMIN'] },
];

export function AppShell() {
  const { user, logout, hasAnyRole } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || hasAnyRole(...item.roles),
  );

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700 }}>
            AtlasMaint
          </Typography>
          <Chip
            size="small"
            color="secondary"
            label={user?.roles.join(', ')}
            sx={{ mr: 2, color: '#fff' }}
          />
          <Typography variant="body2" sx={{ mr: 2 }}>
            {user?.fullName}
          </Typography>
          <Button
            color="inherit"
            onClick={() => {
              logout();
              navigate('/login');
            }}
          >
            Déconnexion
          </Button>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          width: DRAWER_WIDTH,
          [`& .MuiDrawer-paper`]: { width: DRAWER_WIDTH, boxSizing: 'border-box' },
        }}
      >
        <Toolbar />
        <List>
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
              >
                <ListItemText primary={item.label} />
              </ListItemButton>
            );
          })}
        </List>
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: 3 }}>
        <Toolbar />
        <Container maxWidth="lg">
          <Outlet />
        </Container>
      </Box>
    </Box>
  );
}
